import profilesJson from '../data/aiProfiles.json';
import {
  BasicSymbol,
  GameAction,
  GameState,
  SymbolType,
} from '../types/game';
import {
  BASIC_SYMBOLS,
  canPlayEventNow,
  getNeighborWorkSymbols,
  getRemainingTurnSymbols,
  getTurnTotalSymbols,
  hasActiveAbility,
} from '../engine/rules';
import { solveOptimalDiceHold } from './diceSolver';
import {
  estimateMisfortunePenalty,
  evaluatePlayerState,
  evaluateSingleCardGain,
  findBestPurchasePlan,
} from './evaluator';
import {
  AIDifficulty,
  AIWeightVector,
  applyPersonalityOffsets,
  TrainedProfilesFile,
} from './weights';

const PROFILES = profilesJson as TrainedProfilesFile;

export function getWeightsForPlayer(
  state: GameState,
  playerIndex: number,
  difficulty: AIDifficulty,
  overrideWeights?: AIWeightVector
): AIWeightVector {
  if (overrideWeights) return overrideWeights;
  const base = PROFILES.difficulties[difficulty];
  const personality = state.players[playerIndex].personality;
  return applyPersonalityOffsets(base, personality, PROFILES.personalityOffsets);
}

/**
 * Full Phase 3 Non-LLM Trained AI Agent:
 * - Exact Expectimax Dice Hold Solver (Yahtzee-style DP)
 * - Trained Strategic Evaluator (2-card purchase search, Top/Tuck optimization, Life Goal synergy, Opponent Denial)
 * - Optimal Active Die Manipulation & Event Timing
 */
export function chooseSmartBotAction(
  state: GameState,
  difficulty: AIDifficulty = 'MASTER',
  overrideWeights?: AIWeightVector
): GameAction {
  const actorIdx =
    state.phase === 'SOCIAL_ASSISTANCE' && state.socialAssistanceQueue.length > 0
      ? state.socialAssistanceQueue[0]
      : state.currentPlayerIndex;
  const player = state.players[actorIdx];
  const weights = getWeightsForPlayer(state, actorIdx, difficulty, overrideWeights);

  // 1. Childhood Draft
  if (state.phase === 'CHILDHOOD_DRAFT') {
    const hand = state.draftHands[actorIdx];
    const baseScore = evaluatePlayerState(state, player, weights);
    let bestCard = hand[0];
    let bestVal = -Infinity;

    for (const card of hand) {
      const ev = evaluateSingleCardGain(state, actorIdx, player, card, baseScore, weights);
      const startBonus = card.isStartPlayerCard ? 1.8 : 0;
      if (ev.gain + startBonus > bestVal) {
        bestVal = ev.gain + startBonus;
        bestCard = card;
      }
    }
    return { type: 'DRAFT_PICK', cardId: bestCard.id };
  }

  // 2. Social Assistance
  if (state.phase === 'SOCIAL_ASSISTANCE') {
    const baseScore = evaluatePlayerState(state, player, weights);
    let bestSlot = 0;
    let bestGain = -Infinity;
    state.market.forEach((card, idx) => {
      if (!card) return;
      const ev = evaluateSingleCardGain(state, actorIdx, player, card, baseScore, weights);
      if (ev.gain > bestGain) {
        bestGain = ev.gain;
        bestSlot = idx;
      }
    });
    return { type: 'SOCIAL_ASSISTANCE_PICK', slotIndex: bestSlot };
  }

  // 3. Rolling Phase
  if (state.phase === 'ROLLING') {
    if (!state.hasRolledOnce) {
      const diceEvent = player.eventHand.find(
        (c) => canPlayEventNow(state, c) && c.abilities?.some((a) => a.type === 'EVENT_EXTRA_DICE')
      );
      if (diceEvent) {
        return { type: 'PLAY_EVENT', cardId: diceEvent.id };
      }
      return { type: 'INITIAL_ROLL' };
    }

    // Use Convert Bad Luck before stopping if we have a frozen Bad Luck die
    if (
      !state.usedBadLuckConverterThisTurn &&
      hasActiveAbility(player, 'CONVERT_BAD_LUCK') &&
      state.dice.some((d) => d.face === 'BAD_LUCK')
    ) {
      const badDie = state.dice.find((d) => d.face === 'BAD_LUCK')!;
      const totals = getTurnTotalSymbols(state);
      let bestFace: BasicSymbol = 'MONEY';
      let bestPlanScore = -Infinity;
      for (const candidateFace of BASIC_SYMBOLS) {
        const simTotals = {
          ...totals,
          BAD_LUCK: Math.max(0, totals.BAD_LUCK - 1),
          [candidateFace]: totals[candidateFace] + 1,
        };
        const plan = findBestPurchasePlan(
          state,
          actorIdx,
          simTotals,
          simTotals.GOOD_LUCK >= 3,
          2,
          state.freeDiscountThisTurn,
          weights
        );
        if (plan.score > bestPlanScore) {
          bestPlanScore = plan.score;
          bestFace = candidateFace;
        }
      }
      return { type: 'USE_CONVERT_BAD_LUCK', dieId: badDie.id, newFace: bestFace };
    }

    // Run Exact Expectimax Dice Solver!
    const decision = solveOptimalDiceHold(state, weights, difficulty);
    if (decision.shouldStopRolling) {
      return { type: 'FINISH_ROLLING' };
    }

    // Toggle first lock mismatch toward optimal hold set
    for (const d of state.dice) {
      if (d.frozen) continue;
      const shouldLock = decision.desiredLockedIds.has(d.id);
      if (d.locked !== shouldLock) {
        return { type: 'TOGGLE_DIE_LOCK', dieId: d.id };
      }
    }

    if (!state.dice.some((d) => !d.locked && !d.frozen)) {
      return { type: 'FINISH_ROLLING' };
    }

    return { type: 'REROLL_DICE' };
  }

  // 4. Misfortune Phase
  if (state.phase === 'MISFORTUNE') {
    const misf = estimateMisfortunePenalty(state, player, weights);
    if (misf.shieldEventId) {
      return { type: 'RESOLVE_MISFORTUNE_SHIELD', cardId: misf.shieldEventId };
    }
    if (misf.bestDiscardCat) {
      return { type: 'RESOLVE_MISFORTUNE_DISCARD', category: misf.bestDiscardCat };
    }
    return { type: 'RESOLVE_MISFORTUNE_NONE' };
  }

  // 5. Buying Phase
  if (state.phase === 'BUYING') {
    const rem = getRemainingTurnSymbols(state);
    const glFree = state.goodLuckFreeAvailable && !state.goodLuckFreeUsed;
    const maxBuy = 2 - state.cardsBoughtThisTurn;

    const currentPlan = findBestPurchasePlan(
      state,
      actorIdx,
      rem,
      glFree,
      maxBuy,
      state.freeDiscountThisTurn,
      weights
    );

    // Check if borrowing a neighbor's Work symbol strictly improves our purchase plan!
    if (
      !state.usedNeighborBorrowThisTurn &&
      hasActiveAbility(player, 'BORROW_NEIGHBOR_WORK')
    ) {
      const syms = getNeighborWorkSymbols(state, actorIdx);
      let bestSym: BasicSymbol | null = null;
      let bestScore = currentPlan.score;
      for (const sym of syms) {
        const simRem = { ...rem, [sym]: rem[sym] + 1 };
        const plan = findBestPurchasePlan(
          state,
          actorIdx,
          simRem,
          glFree,
          maxBuy,
          state.freeDiscountThisTurn,
          weights
        );
        if (plan.score > bestScore + 0.05) {
          bestScore = plan.score;
          bestSym = sym;
        }
      }
      if (bestSym) {
        return { type: 'USE_BORROW_NEIGHBOR_WORK', symbol: bestSym };
      }
    }

    // Check if active Flip 1 Basic Die unlocks a strictly better purchase plan!
    if (
      !state.usedDieChangerThisTurn &&
      hasActiveAbility(player, 'CHANGE_DIE_FACE') &&
      state.cardsBoughtThisTurn === 0
    ) {
      let bestMove: { dieId: number; newFace: BasicSymbol } | null = null;
      let bestScore = currentPlan.score;

      const seenFaces = new Set<SymbolType>();
      for (const d of state.dice) {
        if (d.face === 'GOOD_LUCK' || d.face === 'BAD_LUCK' || seenFaces.has(d.face)) continue;
        seenFaces.add(d.face);
        for (const newFace of BASIC_SYMBOLS) {
          if (newFace === d.face) continue;
          const simRem = {
            ...rem,
            [d.face]: Math.max(0, rem[d.face] - 1),
            [newFace]: rem[newFace] + 1,
          };
          const plan = findBestPurchasePlan(
            state,
            actorIdx,
            simRem,
            glFree,
            maxBuy,
            state.freeDiscountThisTurn,
            weights
          );
          if (plan.score > bestScore + 0.05) {
            bestScore = plan.score;
            bestMove = { dieId: d.id, newFace };
          }
        }
      }
      if (bestMove) {
        return { type: 'USE_CHANGE_DIE', dieId: bestMove.dieId, newFace: bestMove.newFace };
      }
    }

    // Check if playing a Burst / Discount Event card strictly unlocks a better purchase!
    if (state.cardsBoughtThisTurn === 0) {
      const playableEvents = player.eventHand.filter((c) => canPlayEventNow(state, c));
      let bestEventAction: GameAction | null = null;
      let bestGainAfterCost = currentPlan.score + weights.eventCardVal * 0.45;

      for (const evCard of playableEvents) {
        const ab = evCard.abilities?.[0];
        if (!ab) continue;

        if (ab.type === 'EVENT_BURST_SYMBOL') {
          const simRem = { ...rem, [ab.symbol]: rem[ab.symbol] + ab.amount };
          const plan = findBestPurchasePlan(
            state,
            actorIdx,
            simRem,
            glFree,
            maxBuy,
            state.freeDiscountThisTurn,
            weights
          );
          if (plan.score > bestGainAfterCost) {
            bestGainAfterCost = plan.score;
            bestEventAction = { type: 'PLAY_EVENT', cardId: evCard.id };
          }
        } else if (ab.type === 'EVENT_BURST_ANY') {
          for (const sym of BASIC_SYMBOLS) {
            const simRem = { ...rem, [sym]: rem[sym] + ab.amount };
            const plan = findBestPurchasePlan(
              state,
              actorIdx,
              simRem,
              glFree,
              maxBuy,
              state.freeDiscountThisTurn,
              weights
            );
            if (plan.score > bestGainAfterCost) {
              bestGainAfterCost = plan.score;
              bestEventAction = { type: 'PLAY_EVENT', cardId: evCard.id, chosenSymbol: sym };
            }
          }
        } else if (ab.type === 'EVENT_FREE_DISCOUNT') {
          const plan = findBestPurchasePlan(
            state,
            actorIdx,
            rem,
            glFree,
            maxBuy,
            state.freeDiscountThisTurn + ab.amount,
            weights
          );
          if (plan.score > bestGainAfterCost) {
            bestGainAfterCost = plan.score;
            bestEventAction = { type: 'PLAY_EVENT', cardId: evCard.id };
          }
        }
      }

      if (bestEventAction) return bestEventAction;
    }

    // Execute the first purchase in our optimal 1- or 2-card plan!
    if (currentPlan.actions.length > 0) {
      const pick = currentPlan.actions[0];
      return {
        type: 'BUY_CARD',
        slotIndex: pick.slotIndex,
        placement: pick.placement,
        useGoodLuckFree: pick.useGoodLuckFree,
      };
    }

    return { type: 'END_TURN' };
  }

  return { type: 'END_TURN' };
}
