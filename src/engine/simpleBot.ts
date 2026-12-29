import {
  BasicSymbol,
  CardDefinition,
  GameAction,
  GameState,
  PlayerState,
  StackCategory,
  SymbolType,
} from '../types/game';
import {
  BASIC_SYMBOLS,
  canAcquireCardNormally,
  canAcquireCardViaGoodLuck,
  canPlayEventNow,
  getEffectiveBadLuck,
  getMisfortuneOptions,
  getNeighborWorkSymbols,
  getRemainingTurnSymbols,
  hasActiveAbility,
} from './rules';
import { scorePlayer, triangularScore } from './scoring';

/**
 * Clean Phase 2 heuristic AI bot (supports Leo, Maya, Victoria personalities).
 * In Phase 3, this will be upgraded to our Exact Expectimax Dice Solver + CMA-ES Self-Play Champion!
 */

function evaluateCardDesirability(
  state: GameState,
  player: PlayerState,
  card: CardDefinition
): number {
  const personality = player.personality ?? 'ZEN_SCHOLAR';
  const remainingCards =
    state.decks.EARLY_ADULTHOOD.length +
    state.decks.MIDDLE_AGE.length +
    state.decks.OLD_AGE.length;
  const engineWeight = Math.max(0.2, Math.min(1.5, remainingCards / 42));

  let score = 0;

  // Immediate VP impact via exact scoring delta
  const before = scorePlayer(player, state).totalVP;
  if (card.category !== 'EVENT') {
    const cat = card.category as StackCategory;
    const simulatedTop: PlayerState = {
      ...player,
      stacks: {
        ...player.stacks,
        [cat]: [...player.stacks[cat], card],
      },
    };
    const after = scorePlayer(simulatedTop, state).totalVP;
    score += (after - before) * 2.2;
  } else {
    score += 3.5;
  }

  // Passive symbol engine value
  if (card.passiveSymbols) {
    for (const [sym, val] of Object.entries(card.passiveSymbols) as [SymbolType, number][]) {
      if (sym === 'BAD_LUCK') {
        score -= val * (personality === 'DAREDEVIL' ? 1.5 : 4.2) * engineWeight;
      } else if (sym === 'GOOD_LUCK') {
        score += val * (personality === 'DAREDEVIL' ? 4.8 : 3.2) * engineWeight;
      } else {
        score += val * 3.0 * engineWeight;
      }
    }
  }

  // Special abilities value
  if (card.abilities) {
    for (const ab of card.abilities) {
      if (ab.type === 'EXTRA_DICE') score += 6.5 * engineWeight;
      if (ab.type === 'EXTRA_REROLL') score += 4.0 * engineWeight;
      if (ab.type === 'CHANGE_DIE_FACE') score += 4.8 * engineWeight;
      if (ab.type === 'CONVERT_BAD_LUCK') score += 5.5 * engineWeight;
      if (ab.type === 'IGNORE_BAD_LUCK') score += 3.5 * engineWeight;
      if (ab.type === 'BORROW_NEIGHBOR_WORK') score += 3.2 * engineWeight;
      if (ab.type === 'CATEGORY_DISCOUNT') score += 3.0 * engineWeight;
      if (ab.type === 'STACK_MULTIPLIER') score += (player.stacks[ab.category].length + 2) * 2.0;
    }
  }

  // Personality flavor nudges
  if (personality === 'TYCOON' && (card.category === 'WORK' || card.category === 'POSSESSION')) {
    score += 2.6;
  }
  if (personality === 'ZEN_SCHOLAR' && (card.category === 'HEALTH' || card.category === 'KNOWLEDGE')) {
    score += 2.4;
  }
  if (personality === 'DAREDEVIL' && (card.category === 'RELATIONSHIP' || card.category === 'EVENT')) {
    score += 2.2;
  }
  if (personality === 'SOCIAL_SHARK' && card.category === 'RELATIONSHIP') {
    score += 2.5;
  }

  // Triangular momentum bonus
  if (
    card.category === 'HEALTH' ||
    card.category === 'KNOWLEDGE' ||
    card.category === 'RELATIONSHIP'
  ) {
    const curLen = player.stacks[card.category].length;
    score += (triangularScore(curLen + 1) - triangularScore(curLen)) * 0.6;
  }

  return score;
}

function chooseBestPlacement(
  player: PlayerState,
  card: CardDefinition
): 'TOP' | 'TUCK' {
  if (card.stackRule !== 'TOP_OR_TUCK') return 'TOP';
  const cat = card.category as StackCategory;
  const stack = player.stacks[cat];
  if (stack.length === 0) return 'TOP';

  const currentTop = stack[stack.length - 1];
  const scoreCardUtility = (c: CardDefinition): number => {
    let u = 0;
    if (c.passiveSymbols) {
      for (const [s, v] of Object.entries(c.passiveSymbols) as [SymbolType, number][]) {
        u += s === 'BAD_LUCK' ? -v * 3 : v * 2;
      }
    }
    if (c.abilities) {
      for (const ab of c.abilities) {
        if (ab.type === 'EXTRA_DICE') u += 5;
        else if (ab.type === 'CONVERT_BAD_LUCK') u += 5;
        else if (ab.type === 'CHANGE_DIE_FACE') u += 4;
        else if (ab.type === 'STACK_MULTIPLIER') u += 6;
        else u += 2.5;
      }
    }
    return u;
  };

  return scoreCardUtility(card) >= scoreCardUtility(currentTop) ? 'TOP' : 'TUCK';
}

export function chooseBotAction(state: GameState): GameAction {
  const player = state.players[state.currentPlayerIndex];

  // 1. Childhood Draft
  if (state.phase === 'CHILDHOOD_DRAFT') {
    const hand = state.draftHands[state.currentPlayerIndex];
    let best = hand[0];
    let bestScore = -Infinity;
    for (const card of hand) {
      let s = evaluateCardDesirability(state, player, card);
      if (card.isStartPlayerCard) s += 2.0;
      if (s > bestScore) {
        bestScore = s;
        best = card;
      }
    }
    return { type: 'DRAFT_PICK', cardId: best.id };
  }

  // 2. Social Assistance
  if (state.phase === 'SOCIAL_ASSISTANCE') {
    const recipient = state.players[state.socialAssistanceQueue[0]];
    let bestSlot = 0;
    let bestVal = -Infinity;
    state.market.forEach((card, idx) => {
      if (!card) return;
      const v = evaluateCardDesirability(state, recipient, card);
      if (v > bestVal) {
        bestVal = v;
        bestSlot = idx;
      }
    });
    return { type: 'SOCIAL_ASSISTANCE_PICK', slotIndex: bestSlot };
  }

  // 3. Rolling Phase
  if (state.phase === 'ROLLING') {
    if (!state.hasRolledOnce) {
      // Play +2 Extra Dice Event before rolling if holding one
      const diceEvent = player.eventHand.find(
        (c) => canPlayEventNow(state, c) && c.abilities?.some((a) => a.type === 'EVENT_EXTRA_DICE')
      );
      if (diceEvent) {
        return { type: 'PLAY_EVENT', cardId: diceEvent.id };
      }
      return { type: 'INITIAL_ROLL' };
    }

    // Use Convert Bad Luck if we have 2+ Bad Luck and the active ability
    if (
      !state.usedBadLuckConverterThisTurn &&
      hasActiveAbility(player, 'CONVERT_BAD_LUCK') &&
      state.dice.some((d) => d.face === 'BAD_LUCK')
    ) {
      const badDie = state.dice.find((d) => d.face === 'BAD_LUCK')!;
      return { type: 'USE_CONVERT_BAD_LUCK', dieId: badDie.id, newFace: 'MONEY' };
    }

    // Pick our target market card to roll toward
    const marketCards = state.market.filter((c): c is CardDefinition => c !== null);
    const sortedTargets = [...marketCards].sort(
      (a, b) => evaluateCardDesirability(state, player, b) - evaluateCardDesirability(state, player, a)
    );
    const topTarget = sortedTargets[0];

    const effBad = getEffectiveBadLuck(state);
    const riskLimit = player.personality === 'DAREDEVIL' ? 3 : 2;

    // Stop rolling early if we can already afford topTarget or face too much Misfortune risk
    if (
      state.rerollsLeft <= 0 ||
      (effBad >= riskLimit && marketCards.some((c) => canAcquireCardNormally(state, c)))
    ) {
      return { type: 'FINISH_ROLLING' };
    }

    // Determine which dice to lock for topTarget (or chase 3 Good Luck!)
    const goodLuckCount = state.dice.filter((d) => d.face === 'GOOD_LUCK').length;
    const chaseGoodLuck = goodLuckCount >= 2;
    const needed: Partial<Record<SymbolType, number>> = topTarget ? { ...topTarget.cost } : {};

    const desiredLocks = new Set<number>();
    for (const d of state.dice) {
      if (d.frozen) continue;
      if (chaseGoodLuck && d.face === 'GOOD_LUCK') {
        desiredLocks.add(d.id);
      } else if ((needed[d.face] ?? 0) > 0) {
        desiredLocks.add(d.id);
        needed[d.face] = (needed[d.face] ?? 0) - 1;
      }
    }

    // Toggle first mismatched lock
    for (const d of state.dice) {
      if (d.frozen) continue;
      const shouldLock = desiredLocks.has(d.id);
      if (d.locked !== shouldLock) {
        return { type: 'TOGGLE_DIE_LOCK', dieId: d.id };
      }
    }

    // If all dice locked/frozen, finish rolling
    if (!state.dice.some((d) => !d.locked && !d.frozen)) {
      return { type: 'FINISH_ROLLING' };
    }

    return { type: 'REROLL_DICE' };
  }

  // 4. Misfortune Phase
  if (state.phase === 'MISFORTUNE') {
    const { shieldEvents, discardableCategories } = getMisfortuneOptions(state);
    if (shieldEvents.length > 0) {
      return { type: 'RESOLVE_MISFORTUNE_SHIELD', cardId: shieldEvents[0].id };
    }
    if (discardableCategories.length === 0) {
      return { type: 'RESOLVE_MISFORTUNE_NONE' };
    }
    // Discard the least valuable active top card
    let worstCat: StackCategory = discardableCategories[0];
    let worstVal = Infinity;
    for (const cat of discardableCategories) {
      const top = player.stacks[cat][player.stacks[cat].length - 1];
      const v = evaluateCardDesirability(state, player, top);
      if (v < worstVal) {
        worstVal = v;
        worstCat = cat;
      }
    }
    return { type: 'RESOLVE_MISFORTUNE_DISCARD', category: worstCat };
  }

  // 5. Buying Phase
  if (state.phase === 'BUYING') {
    // Borrow neighbor work symbol if available
    if (!state.usedNeighborBorrowThisTurn && hasActiveAbility(player, 'BORROW_NEIGHBOR_WORK')) {
      const syms = getNeighborWorkSymbols(state, state.currentPlayerIndex);
      if (syms.length > 0) {
        return { type: 'USE_BORROW_NEIGHBOR_WORK', symbol: syms[0] };
      }
    }

    // Play burst/discount Events in Old Age or if they help buy something
    const playableEvent = player.eventHand.find((c) => canPlayEventNow(state, c));
    if (playableEvent && state.cardsBoughtThisTurn === 0) {
      const rem = getRemainingTurnSymbols(state);
      let bestNeed: BasicSymbol = 'MONEY';
      let lowest = Infinity;
      for (const s of BASIC_SYMBOLS) {
        if (rem[s] < lowest) {
          lowest = rem[s];
          bestNeed = s;
        }
      }
      return { type: 'PLAY_EVENT', cardId: playableEvent.id, chosenSymbol: bestNeed };
    }

    if (state.cardsBoughtThisTurn < 2) {
      // Check Good Luck free acquisition first — grab highest value card!
      if (state.goodLuckFreeAvailable && !state.goodLuckFreeUsed) {
        let bestIdx = -1;
        let bestVal = -Infinity;
        state.market.forEach((card, idx) => {
          if (!card || !canAcquireCardViaGoodLuck(state, card)) return;
          const v = evaluateCardDesirability(state, player, card);
          if (v > bestVal) {
            bestVal = v;
            bestIdx = idx;
          }
        });
        if (bestIdx >= 0) {
          const c = state.market[bestIdx]!;
          return {
            type: 'BUY_CARD',
            slotIndex: bestIdx,
            placement: chooseBestPlacement(player, c),
            useGoodLuckFree: true,
          };
        }
      }

      // Otherwise buy highest-desirability affordable card
      let bestIdx = -1;
      let bestVal = -Infinity;
      state.market.forEach((card, idx) => {
        if (!card || !canAcquireCardNormally(state, card)) return;
        const v = evaluateCardDesirability(state, player, card);
        if (v > bestVal) {
          bestVal = v;
          bestIdx = idx;
        }
      });
      if (bestIdx >= 0) {
        const c = state.market[bestIdx]!;
        return {
          type: 'BUY_CARD',
          slotIndex: bestIdx,
          placement: chooseBestPlacement(player, c),
        };
      }
    }

    return { type: 'END_TURN' };
  }

  return { type: 'END_TURN' };
}
