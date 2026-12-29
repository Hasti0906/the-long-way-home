import {
  CardDefinition,
  GameState,
  PlayerState,
  StackCategory,
  SymbolMap,
  SymbolType,
} from '../types/game';
import {
  BASIC_SYMBOLS,
  getEffectiveCardCost,
  getPlayerActiveSymbols,
} from '../engine/rules';
import { getActiveTopCards, scorePlayer, STACK_CATEGORIES, triangularScore } from '../engine/scoring';
import { AIWeightVector } from './weights';

export interface PurchasePlan {
  actions: {
    slotIndex: number;
    card: CardDefinition;
    placement: 'TOP' | 'TUCK';
    useGoodLuckFree: boolean;
  }[];
  score: number;
}

/**
 * Estimates fractional progress value toward a specific Life Goal so the AI
 * proactively drafts synergistic pairs/sets instead of waiting for completed sets.
 */
function goalSynergyPotential(goalId: string, player: PlayerState): number {
  const h = player.stacks.HEALTH.length;
  const k = player.stacks.KNOWLEDGE.length;
  const r = player.stacks.RELATIONSHIP.length;
  const w = player.stacks.WORK.length;
  const p = player.stacks.POSSESSION.length;

  switch (goalId) {
    case 'goal_collector':
      return p * 0.45;
    case 'goal_jack': {
      const sym = getPlayerActiveSymbols(player);
      let count = 0;
      for (const [s, v] of Object.entries(sym)) {
        if (s !== 'BAD_LUCK' && typeof v === 'number') count += v;
      }
      return count * 0.4;
    }
    case 'goal_renaissance': {
      const minSet = Math.min(h, k, r, w, p);
      // Reward raising categories that are currently at minSet!
      const nextStepProgress =
        (h > minSet ? 1 : 0) +
        (k > minSet ? 1 : 0) +
        (r > minSet ? 1 : 0) +
        (w > minSet ? 1 : 0) +
        (p > minSet ? 1 : 0);
      return nextStepProgress * 1.15;
    }
    case 'goal_workaholic':
      return w * 0.85;
    case 'goal_mind_body':
      return Math.min(k, h) * 0.35 + (k + h) * 0.42 - Math.abs(k - h) * 0.25;
    case 'goal_activist':
      return Math.min(r, h) * 0.35 + (r + h) * 0.42 - Math.abs(r - h) * 0.25;
    case 'goal_mogul':
      return Math.min(p / 2, w) * 0.7 + (p * 0.35 + w * 0.55) - Math.abs(p - w * 2) * 0.15;
    case 'goal_socialite':
      return Math.min(r, k) * 0.35 + (r + k) * 0.42 - Math.abs(r - k) * 0.25;
    default:
      return 0;
  }
}

export function getEnginePhaseMultiplier(state: GameState, weights: AIWeightVector): number {
  const totalAgeCards = 26 + 20 + 17;
  const remaining =
    state.decks.EARLY_ADULTHOOD.length +
    state.decks.MIDDLE_AGE.length +
    state.decks.OLD_AGE.length;
  const fracRemaining = Math.max(0, Math.min(1, remaining / totalAgeCards));
  return weights.lateEngineMult + (weights.earlyEngineMult - weights.lateEngineMult) * fracRemaining;
}

/**
 * Evaluates the full strategic value of a PlayerState within the current GameState.
 */
export function evaluatePlayerState(
  state: GameState,
  player: PlayerState,
  weights: AIWeightVector
): number {
  const engineMult = getEnginePhaseMultiplier(state, weights);
  const breakdown = scorePlayer(player, state);

  let value = breakdown.totalVP * weights.immediateVP;

  // Triangular growth momentum (rewards building deeper focused stacks early/mid)
  for (const cat of ['HEALTH', 'KNOWLEDGE', 'RELATIONSHIP'] as const) {
    const n = player.stacks[cat].length;
    if (n > 0) {
      value += (triangularScore(n + 1) - triangularScore(n)) * weights.triangularMomentum * engineMult;
    }
  }

  // Active passive symbols on top cards
  const passive = getPlayerActiveSymbols(player);
  value += (passive.HEALTH ?? 0) * weights.passiveHealth * engineMult;
  value += (passive.KNOWLEDGE ?? 0) * weights.passiveKnowledge * engineMult;
  value += (passive.RELATIONSHIP ?? 0) * weights.passiveRelationship * engineMult;
  value += (passive.MONEY ?? 0) * weights.passiveMoney * engineMult;
  value += (passive.GOOD_LUCK ?? 0) * weights.passiveGoodLuck * engineMult;
  value -= (passive.BAD_LUCK ?? 0) * weights.passiveBadLuckPenalty * engineMult;

  // Active top-card special abilities
  for (const top of getActiveTopCards(player)) {
    if (!top.abilities) continue;
    for (const ab of top.abilities) {
      switch (ab.type) {
        case 'EXTRA_DICE':
          value += ab.amount * weights.extraDieVal * engineMult;
          break;
        case 'EXTRA_REROLL':
          value += ab.amount * weights.extraRerollVal * engineMult;
          break;
        case 'CHANGE_DIE_FACE':
          value += weights.changeDieVal * engineMult;
          break;
        case 'CONVERT_BAD_LUCK':
          value += weights.convertBadLuckVal * engineMult;
          break;
        case 'IGNORE_BAD_LUCK':
          value += ab.amount * weights.ignoreBadLuckVal * engineMult;
          break;
        case 'BORROW_NEIGHBOR_WORK':
          value += weights.borrowWorkVal * engineMult;
          break;
        case 'CATEGORY_DISCOUNT':
          value += ab.amount * weights.discountVal * engineMult;
          break;
        case 'STACK_MULTIPLIER':
          value += (player.stacks[ab.category].length + 1.5) * weights.stackMultVal;
          break;
        case 'WORK_LOCKOUT':
          if (state.currentAge === 'OLD_AGE') value += weights.workLockoutLateBonus;
          break;
      }
    }
  }

  // Unplayed Events in hand have real tactical value
  value += player.eventHand.length * weights.eventCardVal * (0.45 + 0.55 * engineMult);

  // Life Goal progress (Secret + Public)
  value += goalSynergyPotential(player.secretGoal.id, player) * weights.personalGoalProgress;
  for (const pub of state.publicGoals) {
    value += goalSynergyPotential(pub.id, player) * weights.publicGoalProgress;
  }

  return value;
}

export function simulateAddCard(
  player: PlayerState,
  card: CardDefinition,
  placement: 'TOP' | 'TUCK'
): PlayerState {
  if (card.category === 'EVENT') {
    return {
      ...player,
      eventHand: [...player.eventHand, card],
    };
  }
  const cat = card.category as StackCategory;
  const oldStack = player.stacks[cat];
  const allowTuck = card.stackRule === 'TOP_OR_TUCK' && oldStack.length > 0 && placement === 'TUCK';
  const nextStack = allowTuck ? [card, ...oldStack] : [...oldStack, card];
  return {
    ...player,
    stacks: {
      ...player.stacks,
      [cat]: nextStack,
    },
    workLocked:
      player.workLocked || (card.abilities?.some((ab) => ab.type === 'WORK_LOCKOUT') ?? false),
  };
}

/**
 * Estimates how valuable removing `card` from the market is for denying opponents
 * (strictly using PUBLIC information — visible stacks & Public Life Goals, no cheating!).
 */
function estimateOpponentDenialBonus(
  state: GameState,
  playerIndex: number,
  card: CardDefinition,
  weights: AIWeightVector
): number {
  if (weights.opponentDenial <= 0.01) return 0;
  let maxOppGain = 0;

  for (let i = 0; i < state.players.length; i++) {
    if (i === playerIndex) continue;
    const opp = state.players[i];
    if (card.category === 'WORK' && opp.workLocked) continue;
    if (card.prerequisite === 'REQUIRES_WORK' && opp.stacks.WORK.length === 0) continue;

    // Quick public-only value estimate for this opponent
    let gain = 0;
    if (card.category === 'POSSESSION') {
      gain += (card.staticVP ?? 0) * 1.1;
    } else if (
      card.category === 'HEALTH' ||
      card.category === 'KNOWLEDGE' ||
      card.category === 'RELATIONSHIP'
    ) {
      const n = opp.stacks[card.category].length;
      gain += (triangularScore(n + 1) - triangularScore(n)) * 1.25;
    }
    for (const pub of state.publicGoals) {
      const before = goalSynergyPotential(pub.id, opp);
      const after = goalSynergyPotential(pub.id, simulateAddCard(opp, card, 'TOP'));
      gain += Math.max(0, after - before) * 1.5;
    }
    if (gain > maxOppGain) maxOppGain = gain;
  }

  return maxOppGain * weights.opponentDenial;
}

/**
 * Evaluates a single card's marginal value (+ best TOP/TUCK placement) for a player.
 */
export function evaluateSingleCardGain(
  state: GameState,
  playerIndex: number,
  player: PlayerState,
  card: CardDefinition,
  baseScore: number,
  weights: AIWeightVector
): { gain: number; placement: 'TOP' | 'TUCK'; nextPlayer: PlayerState } {
  const denial = estimateOpponentDenialBonus(state, playerIndex, card, weights);
  const topPlayer = simulateAddCard(player, card, 'TOP');
  const topGain = evaluatePlayerState(state, topPlayer, weights) - baseScore + denial;

  if (card.stackRule === 'TOP_OR_TUCK' && player.stacks[card.category as StackCategory].length > 0) {
    const tuckPlayer = simulateAddCard(player, card, 'TUCK');
    const tuckGain = evaluatePlayerState(state, tuckPlayer, weights) - baseScore + denial;
    if (tuckGain > topGain) {
      return { gain: tuckGain, placement: 'TUCK', nextPlayer: tuckPlayer };
    }
  }
  return { gain: topGain, placement: 'TOP', nextPlayer: topPlayer };
}

/**
 * Computes the expected cost of suffering Misfortune right now (0 if player holds a shield Event
 * or has no active CV cards, otherwise the smallest loss among discardable top cards).
 */
export function estimateMisfortunePenalty(
  state: GameState,
  player: PlayerState,
  weights: AIWeightVector
): { penalty: number; bestDiscardCat: StackCategory | null; shieldEventId: string | null } {
  const shield = player.eventHand.find((c) =>
    c.abilities?.some((ab) => ab.type === 'EVENT_PREVENT_MISFORTUNE')
  );
  if (shield) {
    // Spending a shield costs only the Event card's value, not a real CV card!
    return {
      penalty: weights.eventCardVal * 0.65 * weights.misfortuneAversion,
      bestDiscardCat: null,
      shieldEventId: shield.id,
    };
  }

  const baseScore = evaluatePlayerState(state, player, weights);
  let smallestLoss = Infinity;
  let bestCat: StackCategory | null = null;

  for (const cat of STACK_CATEGORIES) {
    const stack = player.stacks[cat];
    if (stack.length === 0) continue;
    const afterPlayer: PlayerState = {
      ...player,
      stacks: {
        ...player.stacks,
        [cat]: stack.slice(0, -1),
      },
    };
    const loss = baseScore - evaluatePlayerState(state, afterPlayer, weights);
    if (loss < smallestLoss) {
      smallestLoss = loss;
      bestCat = cat;
    }
  }

  if (bestCat === null) {
    return { penalty: 0, bestDiscardCat: null, shieldEventId: null };
  }

  return {
    penalty: Math.max(1, smallestLoss) * weights.misfortuneAversion,
    bestDiscardCat: bestCat,
    shieldEventId: null,
  };
}

function canPayCost(avail: Record<SymbolType, number>, cost: SymbolMap): boolean {
  for (const sym of BASIC_SYMBOLS) {
    if (avail[sym] < (cost[sym] ?? 0)) return false;
  }
  return true;
}

function subtractCost(
  avail: Record<SymbolType, number>,
  cost: SymbolMap
): Record<SymbolType, number> {
  return {
    ...avail,
    HEALTH: avail.HEALTH - (cost.HEALTH ?? 0),
    KNOWLEDGE: avail.KNOWLEDGE - (cost.KNOWLEDGE ?? 0),
    RELATIONSHIP: avail.RELATIONSHIP - (cost.RELATIONSHIP ?? 0),
    MONEY: avail.MONEY - (cost.MONEY ?? 0),
  };
}

function isCardEligible(player: PlayerState, card: CardDefinition): boolean {
  if (card.category === 'WORK' && player.workLocked) return false;
  if (card.prerequisite === 'REQUIRES_WORK' && player.stacks.WORK.length === 0) return false;
  return true;
}

/**
 * Finds the mathematically optimal 0-, 1-, or 2-card purchase plan given exact available symbols
 * (including Good Luck free acquisition & optimal TOP/TUCK placement!).
 */
export function findBestPurchasePlan(
  state: GameState,
  playerIndex: number,
  availableSymbols: Record<SymbolType, number>,
  goodLuckFreeAvailable: boolean,
  maxCardsToBuy: number,
  freeDiscount: number,
  weights: AIWeightVector
): PurchasePlan {
  const player = state.players[playerIndex];
  const baseScore = evaluatePlayerState(state, player, weights);

  let best: PurchasePlan = { actions: [], score: 0 };
  if (maxCardsToBuy <= 0) return best;

  const marketEntries: { slotIndex: number; card: CardDefinition }[] = [];
  state.market.forEach((c, idx) => {
    if (c && isCardEligible(player, c)) {
      marketEntries.push({ slotIndex: idx, card: c });
    }
  });

  // Pre-evaluate single cards
  const singleEvals = marketEntries.map((entry) => {
    const ev = evaluateSingleCardGain(state, playerIndex, player, entry.card, baseScore, weights);
    const costNormal = getEffectiveCardCost(player, entry.card, freeDiscount);
    const costNoDisc = getEffectiveCardCost(player, entry.card, 0);
    return {
      ...entry,
      ...ev,
      costNormal,
      costNoDisc,
      canPayNormal: canPayCost(availableSymbols, costNormal),
    };
  });

  // 1-card plans (normal or Good Luck free)
  for (const e of singleEvals) {
    if (e.canPayNormal && e.gain > best.score) {
      best = {
        actions: [{ slotIndex: e.slotIndex, card: e.card, placement: e.placement, useGoodLuckFree: false }],
        score: e.gain,
      };
    }
    if (goodLuckFreeAvailable && e.gain > best.score) {
      best = {
        actions: [{ slotIndex: e.slotIndex, card: e.card, placement: e.placement, useGoodLuckFree: true }],
        score: e.gain,
      };
    }
  }

  if (maxCardsToBuy < 2) return best;

  // 2-card plans (all unordered pairs — at most C(5,2) = 10 pairs, super fast!)
  for (let i = 0; i < singleEvals.length; i++) {
    const a = singleEvals[i];
    for (let j = i + 1; j < singleEvals.length; j++) {
      const b = singleEvals[j];

      // Option 1: Pay for A normally, then pay for B normally
      if (a.canPayNormal) {
        const remAfterA = subtractCost(availableSymbols, a.costNormal);
        const costB = getEffectiveCardCost(a.nextPlayer, b.card, 0);
        if (isCardEligible(a.nextPlayer, b.card) && canPayCost(remAfterA, costB)) {
          const evB = evaluateSingleCardGain(
            state,
            playerIndex,
            a.nextPlayer,
            b.card,
            baseScore + a.gain,
            weights
          );
          const totalGain = a.gain + evB.gain;
          if (totalGain > best.score) {
            best = {
              actions: [
                { slotIndex: a.slotIndex, card: a.card, placement: a.placement, useGoodLuckFree: false },
                { slotIndex: b.slotIndex, card: b.card, placement: evB.placement, useGoodLuckFree: false },
              ],
              score: totalGain,
            };
          }
        }
      }

      // Option 2: Take A FREE with Good Luck, pay for B normally
      if (goodLuckFreeAvailable && isCardEligible(a.nextPlayer, b.card)) {
        const costB = getEffectiveCardCost(a.nextPlayer, b.card, freeDiscount);
        if (canPayCost(availableSymbols, costB)) {
          const evB = evaluateSingleCardGain(
            state,
            playerIndex,
            a.nextPlayer,
            b.card,
            baseScore + a.gain,
            weights
          );
          const totalGain = a.gain + evB.gain;
          if (totalGain > best.score) {
            best = {
              actions: [
                { slotIndex: a.slotIndex, card: a.card, placement: a.placement, useGoodLuckFree: true },
                { slotIndex: b.slotIndex, card: b.card, placement: evB.placement, useGoodLuckFree: false },
              ],
              score: totalGain,
            };
          }
        }
      }

      // Option 3: Take B FREE with Good Luck, pay for A normally
      if (goodLuckFreeAvailable && isCardEligible(b.nextPlayer, a.card)) {
        const costA = getEffectiveCardCost(b.nextPlayer, a.card, freeDiscount);
        if (canPayCost(availableSymbols, costA)) {
          const evA = evaluateSingleCardGain(
            state,
            playerIndex,
            b.nextPlayer,
            a.card,
            baseScore + b.gain,
            weights
          );
          const totalGain = b.gain + evA.gain;
          if (totalGain > best.score) {
            best = {
              actions: [
                { slotIndex: b.slotIndex, card: b.card, placement: b.placement, useGoodLuckFree: true },
                { slotIndex: a.slotIndex, card: a.card, placement: evA.placement, useGoodLuckFree: false },
              ],
              score: totalGain,
            };
          }
        }
      }
    }
  }

  return best;
}
