export type SymbolType =
  | 'HEALTH'
  | 'KNOWLEDGE'
  | 'RELATIONSHIP'
  | 'MONEY'
  | 'GOOD_LUCK'
  | 'BAD_LUCK';

export type BasicSymbol = 'HEALTH' | 'KNOWLEDGE' | 'RELATIONSHIP' | 'MONEY';

export type CardCategory =
  | 'HEALTH'
  | 'KNOWLEDGE'
  | 'RELATIONSHIP'
  | 'WORK'
  | 'POSSESSION'
  | 'EVENT';

export type StackCategory =
  | 'HEALTH'
  | 'KNOWLEDGE'
  | 'RELATIONSHIP'
  | 'WORK'
  | 'POSSESSION';

export type AgeStage =
  | 'CHILDHOOD'
  | 'EARLY_ADULTHOOD'
  | 'MIDDLE_AGE'
  | 'OLD_AGE';

export type StackRule = 'TOP_OR_TUCK' | 'MUST_TOP' | 'SINGLE_USE';

export type SymbolMap = Partial<Record<SymbolType, number>>;

export type CardAbility =
  | { type: 'EXTRA_DICE'; amount: number }
  | { type: 'EXTRA_REROLL'; amount: number }
  | { type: 'CHANGE_DIE_FACE' }
  | { type: 'CONVERT_BAD_LUCK' }
  | { type: 'IGNORE_BAD_LUCK'; amount: number }
  | { type: 'BORROW_NEIGHBOR_WORK' }
  | { type: 'CATEGORY_DISCOUNT'; category: CardCategory; symbol: BasicSymbol; amount: number }
  | { type: 'STACK_MULTIPLIER'; category: 'HEALTH' | 'KNOWLEDGE' | 'RELATIONSHIP'; bonusPerCard: number }
  | { type: 'WORK_LOCKOUT' }
  | { type: 'EVENT_EXTRA_DICE'; amount: number }
  | { type: 'EVENT_PREVENT_MISFORTUNE' }
  | { type: 'EVENT_BURST_SYMBOL'; symbol: BasicSymbol; amount: number; oldAgeOnly?: boolean }
  | { type: 'EVENT_BURST_ANY'; amount: number }
  | { type: 'EVENT_FREE_DISCOUNT'; amount: number };

export interface CardDefinition {
  id: string;
  name: string;
  age: AgeStage;
  category: CardCategory;
  stackRule: StackRule;
  cost: SymbolMap;
  prerequisite?: 'REQUIRES_WORK';
  passiveSymbols?: SymbolMap;
  abilities?: CardAbility[];
  abilityText: string;
  staticVP?: number;
  flavor: string;
  sceneBrief: string;
  isStartPlayerCard?: boolean;
}

export interface LifeGoalDefinition {
  id: string;
  name: string;
  formulaText: string;
  badgeIcon: SymbolType | 'STAR';
  accentColor: string;
}

export interface DieState {
  id: number;
  face: SymbolType;
  locked: boolean;
  frozen: boolean;
  rolling: boolean;
  tilt: number;
}

export type AIPersonalityId = 'ZEN_SCHOLAR' | 'DAREDEVIL' | 'TYCOON' | 'SOCIAL_SHARK';

export interface PlayerState {
  id: string;
  name: string;
  isHuman: boolean;
  personality?: AIPersonalityId;
  archetype: string;
  accent: string;
  stacks: Record<StackCategory, CardDefinition[]>;
  eventHand: CardDefinition[];
  secretGoal: LifeGoalDefinition;
  hasStartToken: boolean;
  workLocked: boolean;
}

export type TurnPhase =
  | 'CHILDHOOD_DRAFT'
  | 'ROLLING'
  | 'MISFORTUNE'
  | 'BUYING'
  | 'SOCIAL_ASSISTANCE'
  | 'GAME_OVER';

export interface GameLogEntry {
  id: number;
  text: string;
  tone?: 'normal' | 'good' | 'bad' | 'age';
}

export interface GameState {
  seed: number;
  rngState: number;
  phase: TurnPhase;
  players: PlayerState[];
  startPlayerIndex: number;
  currentPlayerIndex: number;
  roundNumber: number;
  currentAge: 'EARLY_ADULTHOOD' | 'MIDDLE_AGE' | 'OLD_AGE';
  decks: {
    EARLY_ADULTHOOD: CardDefinition[];
    MIDDLE_AGE: CardDefinition[];
    OLD_AGE: CardDefinition[];
  };
  discardPile: CardDefinition[];
  market: (CardDefinition | null)[];
  publicGoals: LifeGoalDefinition[];

  // Childhood Draft State (pass-left 3 picks)
  draftHands: CardDefinition[][];
  draftRound: number; // 0, 1, 2

  // Active Turn State
  dice: DieState[];
  rerollsLeft: number;
  hasRolledOnce: boolean;
  extraDiceThisTurn: number;
  bonusSymbolsThisTurn: SymbolMap;
  freeDiscountThisTurn: number;
  usedDieChangerThisTurn: boolean;
  usedBadLuckConverterThisTurn: boolean;
  usedNeighborBorrowThisTurn: boolean;
  spentSymbolsThisTurn: SymbolMap;
  goodLuckFreeAvailable: boolean;
  goodLuckFreeUsed: boolean;
  cardsBoughtThisTurn: number;
  misfortuneResolved: boolean;

  // Social Assistance Queue (player indices eligible for 1 free track card)
  socialAssistanceQueue: number[];
  resumeAfterSocialPhase: 'BUYING' | 'NEXT_TURN';

  // Final round trigger
  finalRoundTriggered: boolean;

  // Action history log
  log: GameLogEntry[];
  nextLogId: number;
}

export interface ScoreBreakdown {
  playerId: string;
  playerName: string;
  healthVP: number;
  knowledgeVP: number;
  relationshipVP: number;
  stackBonusVP: number;
  possessionsVP: number;
  secretGoalVP: number;
  secretGoalName: string;
  publicGoalsVP: { goalId: string; goalName: string; vp: number }[];
  totalVP: number;
  totalCVCards: number;
}

export type GameAction =
  | { type: 'DRAFT_PICK'; cardId: string }
  | { type: 'INITIAL_ROLL' }
  | { type: 'TOGGLE_DIE_LOCK'; dieId: number }
  | { type: 'REROLL_DICE' }
  | { type: 'USE_CHANGE_DIE'; dieId: number; newFace: BasicSymbol }
  | { type: 'USE_CONVERT_BAD_LUCK'; dieId: number; newFace: BasicSymbol }
  | { type: 'USE_BORROW_NEIGHBOR_WORK'; symbol: BasicSymbol }
  | { type: 'PLAY_EVENT'; cardId: string; chosenSymbol?: BasicSymbol }
  | { type: 'FINISH_ROLLING' }
  | { type: 'RESOLVE_MISFORTUNE_SHIELD'; cardId: string }
  | { type: 'RESOLVE_MISFORTUNE_DISCARD'; category: StackCategory }
  | { type: 'RESOLVE_MISFORTUNE_NONE' }
  | { type: 'BUY_CARD'; slotIndex: number; placement: 'TOP' | 'TUCK'; useGoodLuckFree?: boolean }
  | { type: 'SOCIAL_ASSISTANCE_PICK'; slotIndex: number }
  | { type: 'END_TURN' };
