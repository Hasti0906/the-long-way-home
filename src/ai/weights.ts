import { AIPersonalityId } from '../types/game';

export type AIDifficulty = 'CASUAL' | 'CLEVER' | 'MASTER';

export interface AIWeightVector {
  immediateVP: number;
  triangularMomentum: number;
  earlyEngineMult: number;
  lateEngineMult: number;
  passiveHealth: number;
  passiveKnowledge: number;
  passiveRelationship: number;
  passiveMoney: number;
  passiveGoodLuck: number;
  passiveBadLuckPenalty: number;
  extraDieVal: number;
  extraRerollVal: number;
  changeDieVal: number;
  convertBadLuckVal: number;
  ignoreBadLuckVal: number;
  borrowWorkVal: number;
  discountVal: number;
  stackMultVal: number;
  eventCardVal: number;
  personalGoalProgress: number;
  publicGoalProgress: number;
  misfortuneAversion: number;
  opponentDenial: number;
  workLockoutLateBonus: number;
}

export const WEIGHT_KEYS: (keyof AIWeightVector)[] = [
  'immediateVP',
  'triangularMomentum',
  'earlyEngineMult',
  'lateEngineMult',
  'passiveHealth',
  'passiveKnowledge',
  'passiveRelationship',
  'passiveMoney',
  'passiveGoodLuck',
  'passiveBadLuckPenalty',
  'extraDieVal',
  'extraRerollVal',
  'changeDieVal',
  'convertBadLuckVal',
  'ignoreBadLuckVal',
  'borrowWorkVal',
  'discountVal',
  'stackMultVal',
  'eventCardVal',
  'personalGoalProgress',
  'publicGoalProgress',
  'misfortuneAversion',
  'opponentDenial',
  'workLockoutLateBonus',
];

export const DEFAULT_WEIGHTS: AIWeightVector = {
  immediateVP: 2.4,
  triangularMomentum: 1.15,
  earlyEngineMult: 1.55,
  lateEngineMult: 0.25,
  passiveHealth: 2.6,
  passiveKnowledge: 2.8,
  passiveRelationship: 2.6,
  passiveMoney: 3.1,
  passiveGoodLuck: 3.8,
  passiveBadLuckPenalty: 4.4,
  extraDieVal: 7.2,
  extraRerollVal: 4.1,
  changeDieVal: 5.0,
  convertBadLuckVal: 5.8,
  ignoreBadLuckVal: 3.6,
  borrowWorkVal: 3.2,
  discountVal: 3.0,
  stackMultVal: 2.2,
  eventCardVal: 3.4,
  personalGoalProgress: 2.3,
  publicGoalProgress: 1.9,
  misfortuneAversion: 1.15,
  opponentDenial: 0.35,
  workLockoutLateBonus: 2.0,
};

export interface TrainedProfilesFile {
  trainedAt: string;
  generations: number;
  gamesSimulated: number;
  championWinRateVsBaseline: number;
  difficulties: Record<AIDifficulty, AIWeightVector>;
  personalityOffsets: Record<AIPersonalityId, Partial<AIWeightVector>>;
}

export function applyPersonalityOffsets(
  base: AIWeightVector,
  personality?: AIPersonalityId,
  offsets?: Record<AIPersonalityId, Partial<AIWeightVector>>
): AIWeightVector {
  if (!personality) return base;
  const delta = offsets?.[personality] ?? DEFAULT_PERSONALITY_OFFSETS[personality];
  if (!delta) return base;
  const merged: AIWeightVector = { ...base };
  for (const key of WEIGHT_KEYS) {
    const d = delta[key];
    if (typeof d === 'number') {
      merged[key] = Math.max(0.05, merged[key] + d);
    }
  }
  return merged;
}

export const DEFAULT_PERSONALITY_OFFSETS: Record<AIPersonalityId, Partial<AIWeightVector>> = {
  DAREDEVIL: {
    passiveGoodLuck: 1.4,
    passiveBadLuckPenalty: -1.8,
    misfortuneAversion: -0.35,
    extraDieVal: 1.2,
    eventCardVal: 1.1,
  },
  ZEN_SCHOLAR: {
    passiveHealth: 0.9,
    passiveKnowledge: 1.1,
    ignoreBadLuckVal: 1.2,
    changeDieVal: 1.0,
    misfortuneAversion: 0.35,
  },
  TYCOON: {
    passiveMoney: 1.5,
    discountVal: 1.2,
    immediateVP: 0.7,
    opponentDenial: 0.25,
  },
  SOCIAL_SHARK: {
    passiveRelationship: 1.2,
    publicGoalProgress: 0.9,
    opponentDenial: 0.65,
    borrowWorkVal: 1.1,
  },
};
