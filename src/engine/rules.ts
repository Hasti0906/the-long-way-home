import {
  CHILDHOOD_CARDS,
  EARLY_ADULTHOOD_CARDS,
  MIDDLE_AGE_CARDS,
  OLD_AGE_CARDS,
} from '../data/cards';
import { ALL_LIFE_GOALS } from '../data/goals';
import {
  AIPersonalityId,
  BasicSymbol,
  CardDefinition,
  DieState,
  GameAction,
  GameLogEntry,
  GameState,
  PlayerState,
  StackCategory,
  SymbolMap,
  SymbolType,
} from '../types/game';
import { rollDieFace, shuffleDeterministic } from './rng';
import { getActiveTopCards, getTotalCVCards, STACK_CATEGORIES } from './scoring';

export const BASIC_SYMBOLS: readonly BasicSymbol[] = [
  'HEALTH',
  'KNOWLEDGE',
  'RELATIONSHIP',
  'MONEY',
];

export const ALL_SYMBOLS: readonly SymbolType[] = [
  'HEALTH',
  'KNOWLEDGE',
  'RELATIONSHIP',
  'MONEY',
  'GOOD_LUCK',
  'BAD_LUCK',
];

export interface PlayerSetupConfig {
  id: string;
  name: string;
  isHuman: boolean;
  personality?: AIPersonalityId;
  archetype: string;
  accent: string;
}

export const DEFAULT_AI_ROSTER: PlayerSetupConfig[] = [
  {
    id: 'ai_leo',
    name: 'Leo',
    isHuman: false,
    personality: 'DAREDEVIL',
    archetype: 'Daredevil',
    accent: '#E285A8',
  },
  {
    id: 'ai_maya',
    name: 'Maya',
    isHuman: false,
    personality: 'ZEN_SCHOLAR',
    archetype: 'Zen Scholar',
    accent: '#6F9FD6',
  },
  {
    id: 'ai_victoria',
    name: 'Victoria',
    isHuman: false,
    personality: 'TYCOON',
    archetype: 'Tycoon',
    accent: '#D8A25E',
  },
];

function appendLog(
  log: GameLogEntry[],
  nextLogId: number,
  text: string,
  tone: GameLogEntry['tone'] = 'normal'
): { log: GameLogEntry[]; nextLogId: number } {
  const updated = [{ id: nextLogId, text, tone }, ...log].slice(0, 40);
  return { log: updated, nextLogId: nextLogId + 1 };
}

function emptyStacks(): Record<StackCategory, CardDefinition[]> {
  return {
    HEALTH: [],
    KNOWLEDGE: [],
    RELATIONSHIP: [],
    WORK: [],
    POSSESSION: [],
  };
}

export function createGame(options: {
  seed?: number;
  playerCount?: 2 | 3 | 4;
  humanName?: string;
  customPlayers?: PlayerSetupConfig[];
}): GameState {
  const seed = options.seed ?? Date.now() % 1000000000;
  const playerCount = options.customPlayers?.length ?? options.playerCount ?? 4;
  let rng = seed | 0;

  const configs: PlayerSetupConfig[] = options.customPlayers ?? [
    {
      id: 'human',
      name: options.humanName ?? 'You',
      isHuman: true,
      archetype: 'Player',
      accent: '#5B87BD',
    },
    ...DEFAULT_AI_ROSTER.slice(0, playerCount - 1),
  ];

  // Shuffle Life Goals: 1 Secret per player + 2 Public (2P) or 3 Public (3-4P)
  let shuffledGoals;
  [shuffledGoals, rng] = shuffleDeterministic(ALL_LIFE_GOALS, rng);
  const publicGoalCount = configs.length === 2 ? 2 : 3;
  const publicGoals = shuffledGoals.slice(0, publicGoalCount);
  const secretGoals = shuffledGoals.slice(publicGoalCount, publicGoalCount + configs.length);

  // Prepare Childhood draft pool: guarantee First Sky-Blue Bicycle is always dealt!
  const bicycle = CHILDHOOD_CARDS.find((c) => c.isStartPlayerCard)!;
  const otherChildhood = CHILDHOOD_CARDS.filter((c) => !c.isStartPlayerCard);
  let shuffledOtherChildhood: CardDefinition[];
  [shuffledOtherChildhood, rng] = shuffleDeterministic(otherChildhood, rng);

  const totalDraftNeeded = configs.length * 3;
  const draftPoolRaw = [bicycle, ...shuffledOtherChildhood.slice(0, totalDraftNeeded - 1)];
  let draftPool: CardDefinition[];
  [draftPool, rng] = shuffleDeterministic(draftPoolRaw, rng);

  const draftHands: CardDefinition[][] = configs.map((_, idx) =>
    draftPool.slice(idx * 3, idx * 3 + 3)
  );

  // Shuffle Age Decks
  let earlyDeck: CardDefinition[];
  let middleDeck: CardDefinition[];
  let oldDeck: CardDefinition[];
  [earlyDeck, rng] = shuffleDeterministic(EARLY_ADULTHOOD_CARDS, rng);
  [middleDeck, rng] = shuffleDeterministic(MIDDLE_AGE_CARDS, rng);
  [oldDeck, rng] = shuffleDeterministic(OLD_AGE_CARDS, rng);

  // Deal 5 initial cards to Market Track from Early Adulthood
  const market: (CardDefinition | null)[] = earlyDeck.slice(0, 5);
  earlyDeck = earlyDeck.slice(5);

  const players: PlayerState[] = configs.map((cfg, idx) => ({
    id: cfg.id,
    name: cfg.name,
    isHuman: cfg.isHuman,
    personality: cfg.personality,
    archetype: cfg.archetype,
    accent: cfg.accent,
    stacks: emptyStacks(),
    eventHand: [],
    secretGoal: secretGoals[idx],
    hasStartToken: false,
    workLocked: false,
  }));

  const state: GameState = {
    seed,
    rngState: rng,
    phase: 'CHILDHOOD_DRAFT',
    players,
    startPlayerIndex: 0,
    currentPlayerIndex: 0,
    roundNumber: 1,
    currentAge: 'EARLY_ADULTHOOD',
    decks: {
      EARLY_ADULTHOOD: earlyDeck,
      MIDDLE_AGE: middleDeck,
      OLD_AGE: oldDeck,
    },
    discardPile: [],
    market,
    publicGoals,
    draftHands,
    draftRound: 0,
    dice: [],
    rerollsLeft: 2,
    hasRolledOnce: false,
    extraDiceThisTurn: 0,
    bonusSymbolsThisTurn: {},
    freeDiscountThisTurn: 0,
    usedDieChangerThisTurn: false,
    usedBadLuckConverterThisTurn: false,
    usedNeighborBorrowThisTurn: false,
    spentSymbolsThisTurn: {},
    goodLuckFreeAvailable: false,
    goodLuckFreeUsed: false,
    cardsBoughtThisTurn: 0,
    misfortuneResolved: false,
    socialAssistanceQueue: [],
    resumeAfterSocialPhase: 'NEXT_TURN',
    finalRoundTriggered: false,
    log: [
      {
        id: 1,
        text: 'Welcome to The Long Way Home! Draft 3 Childhood cards to begin your journey.',
        tone: 'age',
      },
    ],
    nextLogId: 2,
  };

  return state;
}

// ============================================================================
// Pure Query Helpers (Used by both UI and Phase 3 AI!)
// ============================================================================

export function getPlayerActiveSymbols(player: PlayerState): SymbolMap {
  const map: SymbolMap = {};
  for (const top of getActiveTopCards(player)) {
    if (!top.passiveSymbols) continue;
    for (const [sym, val] of Object.entries(top.passiveSymbols) as [SymbolType, number][]) {
      map[sym] = (map[sym] ?? 0) + val;
    }
  }
  return map;
}

export function getPlayerDiceCount(player: PlayerState, extraDiceThisTurn = 0): number {
  let count = 4 + extraDiceThisTurn;
  for (const top of getActiveTopCards(player)) {
    if (!top.abilities) continue;
    for (const ab of top.abilities) {
      if (ab.type === 'EXTRA_DICE') count += ab.amount;
    }
  }
  return Math.min(7, count);
}

export function getPlayerMaxRerolls(player: PlayerState): number {
  let rerolls = 2;
  for (const top of getActiveTopCards(player)) {
    if (!top.abilities) continue;
    for (const ab of top.abilities) {
      if (ab.type === 'EXTRA_REROLL') rerolls += ab.amount;
    }
  }
  return rerolls;
}

export function getPlayerIgnoreBadLuck(player: PlayerState): number {
  let ignore = 0;
  for (const top of getActiveTopCards(player)) {
    if (!top.abilities) continue;
    for (const ab of top.abilities) {
      if (ab.type === 'IGNORE_BAD_LUCK') ignore += ab.amount;
    }
  }
  return ignore;
}

export function hasActiveAbility(
  player: PlayerState,
  abilityType: 'CHANGE_DIE_FACE' | 'CONVERT_BAD_LUCK' | 'BORROW_NEIGHBOR_WORK'
): boolean {
  for (const top of getActiveTopCards(player)) {
    if (top.abilities?.some((ab) => ab.type === abilityType)) return true;
  }
  return false;
}

export function getNeighborWorkSymbols(state: GameState, playerIndex: number): BasicSymbol[] {
  const n = state.players.length;
  const neighborIndices =
    n === 2
      ? [(playerIndex + 1) % 2]
      : [(playerIndex + n - 1) % n, (playerIndex + 1) % n];

  const found = new Set<BasicSymbol>();
  for (const idx of neighborIndices) {
    const workStack = state.players[idx].stacks.WORK;
    const topWork = workStack[workStack.length - 1];
    if (!topWork?.passiveSymbols) continue;
    for (const sym of BASIC_SYMBOLS) {
      if ((topWork.passiveSymbols[sym] ?? 0) > 0) found.add(sym);
    }
  }
  return Array.from(found);
}

export function getTurnTotalSymbols(state: GameState): Record<SymbolType, number> {
  const player = state.players[state.currentPlayerIndex];
  const passive = getPlayerActiveSymbols(player);
  const totals: Record<SymbolType, number> = {
    HEALTH: (passive.HEALTH ?? 0) + (state.bonusSymbolsThisTurn.HEALTH ?? 0),
    KNOWLEDGE: (passive.KNOWLEDGE ?? 0) + (state.bonusSymbolsThisTurn.KNOWLEDGE ?? 0),
    RELATIONSHIP: (passive.RELATIONSHIP ?? 0) + (state.bonusSymbolsThisTurn.RELATIONSHIP ?? 0),
    MONEY: (passive.MONEY ?? 0) + (state.bonusSymbolsThisTurn.MONEY ?? 0),
    GOOD_LUCK: (passive.GOOD_LUCK ?? 0) + (state.bonusSymbolsThisTurn.GOOD_LUCK ?? 0),
    BAD_LUCK: (passive.BAD_LUCK ?? 0) + (state.bonusSymbolsThisTurn.BAD_LUCK ?? 0),
  };

  for (const die of state.dice) {
    totals[die.face] += 1;
  }
  return totals;
}

export function getEffectiveBadLuck(state: GameState): number {
  const player = state.players[state.currentPlayerIndex];
  const totals = getTurnTotalSymbols(state);
  return Math.max(0, totals.BAD_LUCK - getPlayerIgnoreBadLuck(player));
}

export function getRemainingTurnSymbols(state: GameState): Record<SymbolType, number> {
  const totals = getTurnTotalSymbols(state);
  const rem: Record<SymbolType, number> = { ...totals };
  for (const sym of ALL_SYMBOLS) {
    rem[sym] = Math.max(0, rem[sym] - (state.spentSymbolsThisTurn[sym] ?? 0));
  }
  return rem;
}

export function getEffectiveCardCost(
  player: PlayerState,
  card: CardDefinition,
  freeDiscountThisTurn = 0
): SymbolMap {
  const cost: SymbolMap = { ...card.cost };

  // Apply active category discounts (e.g., Lead Architect: Keepsakes cost -1 Money)
  for (const top of getActiveTopCards(player)) {
    if (!top.abilities) continue;
    for (const ab of top.abilities) {
      if (ab.type === 'CATEGORY_DISCOUNT' && ab.category === card.category) {
        const cur = cost[ab.symbol] ?? 0;
        if (cur > 0) cost[ab.symbol] = Math.max(0, cur - ab.amount);
      }
    }
  }

  // Apply any temporary wildcard discount from an Event (e.g., Serendipitous Meeting)
  let disc = freeDiscountThisTurn;
  if (disc > 0) {
    for (const sym of BASIC_SYMBOLS) {
      const cur = cost[sym] ?? 0;
      if (cur > 0 && disc > 0) {
        const take = Math.min(cur, disc);
        cost[sym] = cur - take;
        disc -= take;
      }
    }
  }

  return cost;
}

export function canAcquireCardNormally(state: GameState, card: CardDefinition): boolean {
  const player = state.players[state.currentPlayerIndex];
  if (state.cardsBoughtThisTurn >= 2) return false;
  if (card.category === 'WORK' && player.workLocked) return false;
  if (card.prerequisite === 'REQUIRES_WORK' && player.stacks.WORK.length === 0) return false;

  const rem = getRemainingTurnSymbols(state);
  const effCost = getEffectiveCardCost(player, card, state.freeDiscountThisTurn);
  for (const sym of BASIC_SYMBOLS) {
    if (rem[sym] < (effCost[sym] ?? 0)) return false;
  }
  return true;
}

export function canAcquireCardViaGoodLuck(state: GameState, card: CardDefinition): boolean {
  const player = state.players[state.currentPlayerIndex];
  if (state.cardsBoughtThisTurn >= 2) return false;
  if (!state.goodLuckFreeAvailable || state.goodLuckFreeUsed) return false;
  if (card.category === 'WORK' && player.workLocked) return false;
  if (card.prerequisite === 'REQUIRES_WORK' && player.stacks.WORK.length === 0) return false;
  return true;
}

export function canPlayEventNow(state: GameState, card: CardDefinition): boolean {
  if (card.category !== 'EVENT' || !card.abilities || card.abilities.length === 0) return false;
  const ab = card.abilities[0];

  if (ab.type === 'EVENT_PREVENT_MISFORTUNE') {
    return state.phase === 'MISFORTUNE';
  }
  if (ab.type === 'EVENT_EXTRA_DICE') {
    return state.phase === 'ROLLING' && !state.hasRolledOnce;
  }
  if (ab.type === 'EVENT_BURST_SYMBOL') {
    if (ab.oldAgeOnly && state.currentAge !== 'OLD_AGE') return false;
    return state.phase === 'ROLLING' || state.phase === 'BUYING';
  }
  if (ab.type === 'EVENT_BURST_ANY' || ab.type === 'EVENT_FREE_DISCOUNT') {
    return state.phase === 'ROLLING' || state.phase === 'BUYING';
  }
  return false;
}

// ============================================================================
// Internal Helper: Add Card to Player CV, Refill Market, Social Assistance
// ============================================================================

function addCardToPlayer(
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

  const triggersWorkLock = card.abilities?.some((ab) => ab.type === 'WORK_LOCKOUT') ?? false;

  return {
    ...player,
    stacks: {
      ...player.stacks,
      [cat]: nextStack,
    },
    hasStartToken: player.hasStartToken || Boolean(card.isStartPlayerCard),
    workLocked: player.workLocked || triggersWorkLock,
  };
}

function drawNextAgeCard(state: GameState): {
  card: CardDefinition | null;
  decks: GameState['decks'];
  currentAge: GameState['currentAge'];
  deckJustEmptied: 'EARLY_ADULTHOOD' | 'MIDDLE_AGE' | null;
  finalRoundTriggered: boolean;
} {
  const decks = {
    EARLY_ADULTHOOD: [...state.decks.EARLY_ADULTHOOD],
    MIDDLE_AGE: [...state.decks.MIDDLE_AGE],
    OLD_AGE: [...state.decks.OLD_AGE],
  };
  let currentAge = state.currentAge;
  let deckJustEmptied: 'EARLY_ADULTHOOD' | 'MIDDLE_AGE' | null = null;
  let finalRoundTriggered = state.finalRoundTriggered;

  if (decks.EARLY_ADULTHOOD.length > 0) {
    const card = decks.EARLY_ADULTHOOD.shift()!;
    if (decks.EARLY_ADULTHOOD.length === 0) {
      deckJustEmptied = 'EARLY_ADULTHOOD';
      currentAge = 'MIDDLE_AGE';
    }
    return { card, decks, currentAge, deckJustEmptied, finalRoundTriggered };
  }

  if (decks.MIDDLE_AGE.length > 0) {
    currentAge = 'MIDDLE_AGE';
    const card = decks.MIDDLE_AGE.shift()!;
    if (decks.MIDDLE_AGE.length === 0) {
      deckJustEmptied = 'MIDDLE_AGE';
      currentAge = 'OLD_AGE';
    }
    return { card, decks, currentAge, deckJustEmptied, finalRoundTriggered };
  }

  if (decks.OLD_AGE.length > 0) {
    currentAge = 'OLD_AGE';
    const card = decks.OLD_AGE.shift()!;
    if (decks.OLD_AGE.length < state.players.length) {
      finalRoundTriggered = true;
    }
    return { card, decks, currentAge, deckJustEmptied, finalRoundTriggered };
  }

  finalRoundTriggered = true;
  return { card: null, decks, currentAge: 'OLD_AGE', deckJustEmptied, finalRoundTriggered };
}

function refillMarketTrack(state: GameState): {
  state: GameState;
  deckEmptied: 'EARLY_ADULTHOOD' | 'MIDDLE_AGE' | null;
} {
  // Slide remaining cards left
  const compacted = state.market.filter((c): c is CardDefinition => c !== null);
  let working = { ...state };
  let deckEmptied: 'EARLY_ADULTHOOD' | 'MIDDLE_AGE' | null = null;

  while (compacted.length < 5) {
    const res = drawNextAgeCard(working);
    working = {
      ...working,
      decks: res.decks,
      currentAge: res.currentAge,
      finalRoundTriggered: res.finalRoundTriggered,
    };
    if (res.deckJustEmptied) deckEmptied = res.deckJustEmptied;
    if (!res.card) break;
    compacted.push(res.card);
  }

  const nextMarket: (CardDefinition | null)[] = [...compacted];
  while (nextMarket.length < 5) nextMarket.push(null);

  return {
    state: { ...working, market: nextMarket },
    deckEmptied,
  };
}

function computeSocialAssistanceQueue(state: GameState): number[] {
  const counts = state.players.map((p) => getTotalCVCards(p));
  const maxCards = Math.max(...counts);
  if (maxCards < 2) return [];

  const queue: number[] = [];
  const n = state.players.length;
  for (let offset = 0; offset < n; offset++) {
    const idx = (state.currentPlayerIndex + offset) % n;
    if (counts[idx] * 2 <= maxCards) {
      queue.push(idx);
    }
  }
  return queue;
}

function startTurnForPlayer(state: GameState, playerIndex: number, roundNumber: number): GameState {
  const nextPlayer = state.players[playerIndex];
  return {
    ...state,
    phase: 'ROLLING',
    currentPlayerIndex: playerIndex,
    roundNumber,
    dice: [],
    rerollsLeft: getPlayerMaxRerolls(nextPlayer),
    hasRolledOnce: false,
    extraDiceThisTurn: 0,
    bonusSymbolsThisTurn: {},
    freeDiscountThisTurn: 0,
    usedDieChangerThisTurn: false,
    usedBadLuckConverterThisTurn: false,
    usedNeighborBorrowThisTurn: false,
    spentSymbolsThisTurn: {},
    goodLuckFreeAvailable: false,
    goodLuckFreeUsed: false,
    cardsBoughtThisTurn: 0,
    misfortuneResolved: false,
  };
}

function advanceToNextPlayerOrEnd(state: GameState): GameState {
  const n = state.players.length;
  const nextIndex = (state.currentPlayerIndex + 1) % n;
  const completedFullRound = nextIndex === state.startPlayerIndex;

  if (state.finalRoundTriggered && completedFullRound) {
    const logged = appendLog(
      state.log,
      state.nextLogId,
      'Old Age has come to a close! Tallying final CV scores...',
      'age'
    );
    return {
      ...state,
      phase: 'GAME_OVER',
      log: logged.log,
      nextLogId: logged.nextLogId,
    };
  }

  return startTurnForPlayer(
    state,
    nextIndex,
    completedFullRound ? state.roundNumber + 1 : state.roundNumber
  );
}

// ============================================================================
// Main Pure State Transition Function
// ============================================================================

export function applyAction(state: GameState, action: GameAction): GameState {
  if (state.phase === 'GAME_OVER') return state;

  // --------------------------------------------------------------------------
  // 1. CHILDHOOD DRAFT (3 pass-left picks)
  // --------------------------------------------------------------------------
  if (action.type === 'DRAFT_PICK') {
    if (state.phase !== 'CHILDHOOD_DRAFT') return state;
    const pIdx = state.currentPlayerIndex;
    const hand = state.draftHands[pIdx];
    const picked = hand.find((c) => c.id === action.cardId);
    if (!picked) return state;

    const remainingHand = hand.filter((c) => c.id !== action.cardId);
    const nextDraftHands = state.draftHands.map((h, i) => (i === pIdx ? remainingHand : h));
    const nextPlayers = state.players.map((p, i) =>
      i === pIdx ? addCardToPlayer(p, picked, 'TOP') : p
    );

    let logged = appendLog(
      state.log,
      state.nextLogId,
      `${state.players[pIdx].name} chose "${picked.name}" in Childhood.`
    );

    const nextPlayerIdx = (pIdx + 1) % state.players.length;
    const finishedDraftRound = nextPlayerIdx === 0;

    if (!finishedDraftRound) {
      return {
        ...state,
        players: nextPlayers,
        draftHands: nextDraftHands,
        currentPlayerIndex: nextPlayerIdx,
        log: logged.log,
        nextLogId: logged.nextLogId,
      };
    }

    // All players picked in this draft round
    const nextDraftRound = state.draftRound + 1;
    if (nextDraftRound < 3) {
      // Pass remaining draft hands clockwise (left)
      const rotatedHands = nextDraftHands.map(
        (_, i) => nextDraftHands[(i + nextDraftHands.length - 1) % nextDraftHands.length]
      );
      return {
        ...state,
        players: nextPlayers,
        draftHands: rotatedHands,
        draftRound: nextDraftRound,
        currentPlayerIndex: 0,
        log: logged.log,
        nextLogId: logged.nextLogId,
      };
    }

    // Draft complete! Whoever drafted First Sky-Blue Bicycle starts!
    const starterIdx = Math.max(
      0,
      nextPlayers.findIndex((p) => p.hasStartToken)
    );
    logged = appendLog(
      logged.log,
      logged.nextLogId,
      `Childhood complete! ${nextPlayers[starterIdx].name} owns the First Sky-Blue Bicycle and goes first!`,
      'age'
    );

    const readyState: GameState = {
      ...state,
      players: nextPlayers,
      draftHands: [],
      draftRound: 3,
      startPlayerIndex: starterIdx,
      log: logged.log,
      nextLogId: logged.nextLogId,
    };

    return startTurnForPlayer(readyState, starterIdx, 1);
  }

  // --------------------------------------------------------------------------
  // 2. ROLLING PHASE
  // --------------------------------------------------------------------------
  if (action.type === 'INITIAL_ROLL') {
    if (state.phase !== 'ROLLING' || state.hasRolledOnce) return state;
    const player = state.players[state.currentPlayerIndex];
    const diceCount = getPlayerDiceCount(player, state.extraDiceThisTurn);
    let rng = state.rngState;
    const dice: DieState[] = [];

    for (let i = 0; i < diceCount; i++) {
      let face: SymbolType;
      let tilt: number;
      [face, tilt, rng] = rollDieFace(rng);
      dice.push({
        id: i,
        face,
        locked: false,
        frozen: face === 'BAD_LUCK',
        rolling: true,
        tilt,
      });
    }

    return {
      ...state,
      rngState: rng,
      dice,
      hasRolledOnce: true,
    };
  }

  if (action.type === 'TOGGLE_DIE_LOCK') {
    if (state.phase !== 'ROLLING' || !state.hasRolledOnce) return state;
    const nextDice = state.dice.map((d) =>
      d.id === action.dieId && !d.frozen ? { ...d, locked: !d.locked, rolling: false } : d
    );
    return { ...state, dice: nextDice };
  }

  if (action.type === 'REROLL_DICE') {
    if (state.phase !== 'ROLLING' || !state.hasRolledOnce || state.rerollsLeft <= 0) return state;
    if (!state.dice.some((d) => !d.locked && !d.frozen)) return state;

    let rng = state.rngState;
    const nextDice = state.dice.map((d) => {
      if (d.locked || d.frozen) return { ...d, rolling: false };
      let face: SymbolType;
      let tilt: number;
      [face, tilt, rng] = rollDieFace(rng);
      return {
        ...d,
        face,
        frozen: face === 'BAD_LUCK',
        rolling: true,
        tilt,
      };
    });

    return {
      ...state,
      rngState: rng,
      dice: nextDice,
      rerollsLeft: state.rerollsLeft - 1,
    };
  }

  if (action.type === 'USE_CHANGE_DIE') {
    if (
      (state.phase !== 'ROLLING' && state.phase !== 'BUYING') ||
      !state.hasRolledOnce ||
      state.usedDieChangerThisTurn
    ) {
      return state;
    }
    const player = state.players[state.currentPlayerIndex];
    if (!hasActiveAbility(player, 'CHANGE_DIE_FACE')) return state;
    const target = state.dice.find((d) => d.id === action.dieId);
    if (!target || target.face === 'GOOD_LUCK' || target.face === 'BAD_LUCK') return state;

    const nextDice = state.dice.map((d) =>
      d.id === action.dieId ? { ...d, face: action.newFace, rolling: false } : d
    );
    const logged = appendLog(
      state.log,
      state.nextLogId,
      `${player.name} flipped a die to ${action.newFace}.`
    );
    return {
      ...state,
      dice: nextDice,
      usedDieChangerThisTurn: true,
      log: logged.log,
      nextLogId: logged.nextLogId,
    };
  }

  if (action.type === 'USE_CONVERT_BAD_LUCK') {
    if (
      (state.phase !== 'ROLLING' && state.phase !== 'BUYING') ||
      !state.hasRolledOnce ||
      state.usedBadLuckConverterThisTurn
    ) {
      return state;
    }
    const player = state.players[state.currentPlayerIndex];
    if (!hasActiveAbility(player, 'CONVERT_BAD_LUCK')) return state;
    const target = state.dice.find((d) => d.id === action.dieId && d.face === 'BAD_LUCK');
    if (!target) return state;

    const nextDice = state.dice.map((d) =>
      d.id === action.dieId
        ? { ...d, face: action.newFace, frozen: false, locked: true, rolling: false }
        : d
    );
    const logged = appendLog(
      state.log,
      state.nextLogId,
      `${player.name} turned a Bad Luck die into ${action.newFace}!`,
      'good'
    );
    return {
      ...state,
      dice: nextDice,
      usedBadLuckConverterThisTurn: true,
      log: logged.log,
      nextLogId: logged.nextLogId,
    };
  }

  if (action.type === 'USE_BORROW_NEIGHBOR_WORK') {
    if (
      (state.phase !== 'ROLLING' && state.phase !== 'BUYING') ||
      state.usedNeighborBorrowThisTurn
    ) {
      return state;
    }
    const player = state.players[state.currentPlayerIndex];
    if (!hasActiveAbility(player, 'BORROW_NEIGHBOR_WORK')) return state;
    const available = getNeighborWorkSymbols(state, state.currentPlayerIndex);
    if (!available.includes(action.symbol)) return state;

    const logged = appendLog(
      state.log,
      state.nextLogId,
      `${player.name} borrowed +1 ${action.symbol} from a neighbor's Work card.`
    );
    return {
      ...state,
      bonusSymbolsThisTurn: {
        ...state.bonusSymbolsThisTurn,
        [action.symbol]: (state.bonusSymbolsThisTurn[action.symbol] ?? 0) + 1,
      },
      usedNeighborBorrowThisTurn: true,
      log: logged.log,
      nextLogId: logged.nextLogId,
    };
  }

  if (action.type === 'PLAY_EVENT') {
    const pIdx = state.currentPlayerIndex;
    const player = state.players[pIdx];
    const card = player.eventHand.find((c) => c.id === action.cardId);
    if (!card || !canPlayEventNow(state, card)) return state;

    const ab = card.abilities![0];
    const nextPlayers = state.players.map((p, i) =>
      i === pIdx ? { ...p, eventHand: p.eventHand.filter((c) => c.id !== card.id) } : p
    );
    const nextDiscard = [...state.discardPile, card];

    let nextState: GameState = {
      ...state,
      players: nextPlayers,
      discardPile: nextDiscard,
    };

    if (ab.type === 'EVENT_EXTRA_DICE') {
      nextState.extraDiceThisTurn += ab.amount;
      const logged = appendLog(
        nextState.log,
        nextState.nextLogId,
        `${player.name} played "${card.name}" for +${ab.amount} extra dice!`,
        'good'
      );
      return { ...nextState, log: logged.log, nextLogId: logged.nextLogId };
    }

    if (ab.type === 'EVENT_BURST_SYMBOL') {
      nextState.bonusSymbolsThisTurn = {
        ...nextState.bonusSymbolsThisTurn,
        [ab.symbol]: (nextState.bonusSymbolsThisTurn[ab.symbol] ?? 0) + ab.amount,
      };
      const logged = appendLog(
        nextState.log,
        nextState.nextLogId,
        `${player.name} played "${card.name}" for +${ab.amount} ${ab.symbol}!`,
        'good'
      );
      return { ...nextState, log: logged.log, nextLogId: logged.nextLogId };
    }

    if (ab.type === 'EVENT_BURST_ANY') {
      const sym: BasicSymbol = action.chosenSymbol ?? 'MONEY';
      nextState.bonusSymbolsThisTurn = {
        ...nextState.bonusSymbolsThisTurn,
        [sym]: (nextState.bonusSymbolsThisTurn[sym] ?? 0) + ab.amount,
      };
      const logged = appendLog(
        nextState.log,
        nextState.nextLogId,
        `${player.name} played "${card.name}" for +${ab.amount} ${sym}!`,
        'good'
      );
      return { ...nextState, log: logged.log, nextLogId: logged.nextLogId };
    }

    if (ab.type === 'EVENT_FREE_DISCOUNT') {
      nextState.freeDiscountThisTurn += ab.amount;
      const logged = appendLog(
        nextState.log,
        nextState.nextLogId,
        `${player.name} played "${card.name}" (-${ab.amount} cost on next card)!`,
        'good'
      );
      return { ...nextState, log: logged.log, nextLogId: logged.nextLogId };
    }

    return nextState;
  }

  if (action.type === 'FINISH_ROLLING') {
    if (state.phase !== 'ROLLING' || !state.hasRolledOnce) return state;
    const player = state.players[state.currentPlayerIndex];
    const totals = getTurnTotalSymbols(state);
    const effBadLuck = getEffectiveBadLuck(state);
    const goodLuckFreeAvailable = totals.GOOD_LUCK >= 3;

    let logged = { log: state.log, nextLogId: state.nextLogId };
    if (goodLuckFreeAvailable) {
      logged = appendLog(
        logged.log,
        logged.nextLogId,
        `${player.name} rolled 3+ Good Luck! Free card unlocked!`,
        'good'
      );
    }

    if (effBadLuck >= 3) {
      logged = appendLog(
        logged.log,
        logged.nextLogId,
        `${player.name} hit 3+ Bad Luck — Misfortune strikes!`,
        'bad'
      );
      return {
        ...state,
        phase: 'MISFORTUNE',
        goodLuckFreeAvailable,
        log: logged.log,
        nextLogId: logged.nextLogId,
      };
    }

    return {
      ...state,
      phase: 'BUYING',
      goodLuckFreeAvailable,
      misfortuneResolved: true,
      log: logged.log,
      nextLogId: logged.nextLogId,
    };
  }

  // --------------------------------------------------------------------------
  // 3. MISFORTUNE RESOLUTION
  // --------------------------------------------------------------------------
  if (action.type === 'RESOLVE_MISFORTUNE_SHIELD') {
    if (state.phase !== 'MISFORTUNE') return state;
    const pIdx = state.currentPlayerIndex;
    const player = state.players[pIdx];
    const card = player.eventHand.find(
      (c) => c.id === action.cardId && c.abilities?.some((a) => a.type === 'EVENT_PREVENT_MISFORTUNE')
    );
    if (!card) return state;

    const nextPlayers = state.players.map((p, i) =>
      i === pIdx ? { ...p, eventHand: p.eventHand.filter((c) => c.id !== card.id) } : p
    );
    const logged = appendLog(
      state.log,
      state.nextLogId,
      `${player.name} played "${card.name}" and blocked Misfortune!`,
      'good'
    );
    return {
      ...state,
      phase: 'BUYING',
      players: nextPlayers,
      discardPile: [...state.discardPile, card],
      misfortuneResolved: true,
      log: logged.log,
      nextLogId: logged.nextLogId,
    };
  }

  if (action.type === 'RESOLVE_MISFORTUNE_DISCARD') {
    if (state.phase !== 'MISFORTUNE') return state;
    const pIdx = state.currentPlayerIndex;
    const player = state.players[pIdx];
    const stack = player.stacks[action.category];
    if (stack.length === 0) return state;

    const lostCard = stack[stack.length - 1];
    const nextStack = stack.slice(0, -1);
    const nextPlayers = state.players.map((p, i) =>
      i === pIdx
        ? {
            ...p,
            stacks: {
              ...p.stacks,
              [action.category]: nextStack,
            },
          }
        : p
    );

    const logged = appendLog(
      state.log,
      state.nextLogId,
      `${player.name} lost "${lostCard.name}" to Misfortune.`,
      'bad'
    );
    return {
      ...state,
      phase: 'BUYING',
      players: nextPlayers,
      discardPile: [...state.discardPile, lostCard],
      misfortuneResolved: true,
      log: logged.log,
      nextLogId: logged.nextLogId,
    };
  }

  if (action.type === 'RESOLVE_MISFORTUNE_NONE') {
    if (state.phase !== 'MISFORTUNE') return state;
    const player = state.players[state.currentPlayerIndex];
    if (getTotalCVCards(player) > 0) return state;
    return {
      ...state,
      phase: 'BUYING',
      misfortuneResolved: true,
    };
  }

  // --------------------------------------------------------------------------
  // 4. BUYING PHASE (Up to 2 cards per turn)
  // --------------------------------------------------------------------------
  if (action.type === 'BUY_CARD') {
    if (state.phase !== 'BUYING' || state.cardsBoughtThisTurn >= 2) return state;
    const card = state.market[action.slotIndex];
    if (!card) return state;

    const pIdx = state.currentPlayerIndex;
    const player = state.players[pIdx];
    const useFree = Boolean(action.useGoodLuckFree);

    let nextSpent = { ...state.spentSymbolsThisTurn };
    let nextDiscount = state.freeDiscountThisTurn;
    let nextGoodLuckUsed = state.goodLuckFreeUsed;

    if (useFree) {
      if (!canAcquireCardViaGoodLuck(state, card)) return state;
      nextGoodLuckUsed = true;
    } else {
      if (!canAcquireCardNormally(state, card)) return state;
      const effCost = getEffectiveCardCost(player, card, state.freeDiscountThisTurn);
      for (const sym of BASIC_SYMBOLS) {
        const needed = effCost[sym] ?? 0;
        if (needed > 0) nextSpent[sym] = (nextSpent[sym] ?? 0) + needed;
      }
      nextDiscount = 0; // consumed on this purchase
    }

    const placement = card.stackRule === 'TOP_OR_TUCK' ? action.placement : 'TOP';
    const nextPlayers = state.players.map((p, i) =>
      i === pIdx ? addCardToPlayer(p, card, placement) : p
    );
    const nextMarket = state.market.map((c, i) => (i === action.slotIndex ? null : c));

    const logged = appendLog(
      state.log,
      state.nextLogId,
      `${player.name} acquired "${card.name}"${useFree ? ' (Good Luck Free!)' : ''}${
        placement === 'TUCK' ? ' (tucked under stack)' : ''
      }.`,
      useFree ? 'good' : 'normal'
    );

    const updatedState: GameState = {
      ...state,
      players: nextPlayers,
      market: nextMarket,
      spentSymbolsThisTurn: nextSpent,
      freeDiscountThisTurn: nextDiscount,
      goodLuckFreeUsed: nextGoodLuckUsed,
      cardsBoughtThisTurn: state.cardsBoughtThisTurn + 1,
      log: logged.log,
      nextLogId: logged.nextLogId,
    };

    // If player already bought 2 cards, auto-end turn cleanly? Keep explicit END_TURN or allow Events — UI/AI calls END_TURN.
    return updatedState;
  }

  // --------------------------------------------------------------------------
  // 5. END TURN → Refill Market, Leftmost Discard, Social Assistance Check
  // --------------------------------------------------------------------------
  if (action.type === 'END_TURN') {
    if (state.phase !== 'BUYING') return state;
    let working = { ...state };
    const n = working.players.length;
    const nextIndex = (working.currentPlayerIndex + 1) % n;
    const completedFullRound = nextIndex === working.startPlayerIndex;

    // Step A: Refill purchased holes first
    let refillRes = refillMarketTrack(working);
    working = refillRes.state;
    let emptiedAge = refillRes.deckEmptied;

    // Step B: Track Cycling (discard leftmost card at end of every turn in 2P, or end of full round in 3-4P)
    const shouldDiscardLeftmost = n === 2 || completedFullRound;
    if (shouldDiscardLeftmost && working.market[0]) {
      const discarded = working.market[0];
      const nextMarket = [null, ...working.market.slice(1)];
      working = {
        ...working,
        market: nextMarket,
        discardPile: [...working.discardPile, discarded],
      };
      const refillRes2 = refillMarketTrack(working);
      working = refillRes2.state;
      if (refillRes2.deckEmptied) emptiedAge = refillRes2.deckEmptied;
    }

    if (emptiedAge) {
      const nextAgeLabel = emptiedAge === 'EARLY_ADULTHOOD' ? 'Middle Age' : 'Old Age';
      const loggedAge = appendLog(
        working.log,
        working.nextLogId,
        `Entering ${nextAgeLabel}!`,
        'age'
      );
      working = { ...working, log: loggedAge.log, nextLogId: loggedAge.nextLogId };

      // Check Social Assistance catch-up rule
      const saQueue = computeSocialAssistanceQueue(working);
      if (saQueue.length > 0 && working.market.some((c) => c !== null)) {
        const firstRecipient = working.players[saQueue[0]];
        const loggedSA = appendLog(
          working.log,
          working.nextLogId,
          `Social Assistance! ${firstRecipient.name} may take 1 free card from the track.`,
          'good'
        );
        return {
          ...working,
          phase: 'SOCIAL_ASSISTANCE',
          socialAssistanceQueue: saQueue,
          resumeAfterSocialPhase: 'NEXT_TURN',
          log: loggedSA.log,
          nextLogId: loggedSA.nextLogId,
        };
      }
    }

    return advanceToNextPlayerOrEnd(working);
  }

  // --------------------------------------------------------------------------
  // 6. SOCIAL ASSISTANCE FREE CARD PICK
  // --------------------------------------------------------------------------
  if (action.type === 'SOCIAL_ASSISTANCE_PICK') {
    if (state.phase !== 'SOCIAL_ASSISTANCE' || state.socialAssistanceQueue.length === 0) return state;
    const recipientIdx = state.socialAssistanceQueue[0];
    const card = state.market[action.slotIndex];
    if (!card) return state;

    const recipient = state.players[recipientIdx];
    const nextPlayers = state.players.map((p, i) =>
      i === recipientIdx ? addCardToPlayer(p, card, 'TOP') : p
    );
    const nextMarket = state.market.map((c, i) => (i === action.slotIndex ? null : c));

    const logged = appendLog(
      state.log,
      state.nextLogId,
      `${recipient.name} took "${card.name}" via Social Assistance!`,
      'good'
    );

    const refilled = refillMarketTrack({
      ...state,
      players: nextPlayers,
      market: nextMarket,
      log: logged.log,
      nextLogId: logged.nextLogId,
    }).state;

    const remainingQueue = state.socialAssistanceQueue.slice(1);
    if (remainingQueue.length > 0 && refilled.market.some((c) => c !== null)) {
      return {
        ...refilled,
        phase: 'SOCIAL_ASSISTANCE',
        socialAssistanceQueue: remainingQueue,
      };
    }

    return advanceToNextPlayerOrEnd({
      ...refilled,
      socialAssistanceQueue: [],
    });
  }

  return state;
}

// ============================================================================
// Helper: Enumerate Legal Actions (Useful for UI hints, fuzz tests & Phase 3 AI)
// ============================================================================

export function getMisfortuneOptions(state: GameState): {
  shieldEvents: CardDefinition[];
  discardableCategories: StackCategory[];
} {
  const player = state.players[state.currentPlayerIndex];
  const shieldEvents = player.eventHand.filter((c) =>
    c.abilities?.some((a) => a.type === 'EVENT_PREVENT_MISFORTUNE')
  );
  const discardableCategories = STACK_CATEGORIES.filter((cat) => player.stacks[cat].length > 0);
  return { shieldEvents, discardableCategories };
}
