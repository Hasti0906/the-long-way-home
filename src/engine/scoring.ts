import { scoreLifeGoal } from '../data/goals';
import {
  CardDefinition,
  GameState,
  PlayerState,
  ScoreBreakdown,
  StackCategory,
} from '../types/game';

export const STACK_CATEGORIES: readonly StackCategory[] = [
  'HEALTH',
  'KNOWLEDGE',
  'RELATIONSHIP',
  'WORK',
  'POSSESSION',
];

export function triangularScore(n: number): number {
  return (n * (n + 1)) / 2;
}

export function getTotalCVCards(player: PlayerState): number {
  return (
    player.stacks.HEALTH.length +
    player.stacks.KNOWLEDGE.length +
    player.stacks.RELATIONSHIP.length +
    player.stacks.WORK.length +
    player.stacks.POSSESSION.length
  );
}

export function getActiveTopCards(player: PlayerState): CardDefinition[] {
  const tops: CardDefinition[] = [];
  for (const cat of STACK_CATEGORIES) {
    const stack = player.stacks[cat];
    if (stack.length > 0) {
      tops.push(stack[stack.length - 1]);
    }
  }
  return tops;
}

export function scorePlayer(player: PlayerState, state: Pick<GameState, 'publicGoals'>): ScoreBreakdown {
  const healthCount = player.stacks.HEALTH.length;
  const knowledgeCount = player.stacks.KNOWLEDGE.length;
  const relationshipCount = player.stacks.RELATIONSHIP.length;

  const healthVP = triangularScore(healthCount);
  const knowledgeVP = triangularScore(knowledgeCount);
  const relationshipVP = triangularScore(relationshipCount);

  // Active top-card stack bonuses (e.g. University Lecturer, Memoir, Golden Anniversary)
  let stackBonusVP = 0;
  for (const top of getActiveTopCards(player)) {
    if (!top.abilities) continue;
    for (const ab of top.abilities) {
      if (ab.type === 'STACK_MULTIPLIER') {
        const count = player.stacks[ab.category].length;
        stackBonusVP += count * ab.bonusPerCard;
      }
    }
  }

  const possessionsVP = player.stacks.POSSESSION.reduce((sum, c) => sum + (c.staticVP ?? 0), 0);

  const secretGoalVP = scoreLifeGoal(player.secretGoal.id, player);
  const publicGoalsVP = state.publicGoals.map((g) => ({
    goalId: g.id,
    goalName: g.name,
    vp: scoreLifeGoal(g.id, player),
  }));

  const publicTotal = publicGoalsVP.reduce((sum, g) => sum + g.vp, 0);
  const totalVP =
    healthVP + knowledgeVP + relationshipVP + stackBonusVP + possessionsVP + secretGoalVP + publicTotal;

  return {
    playerId: player.id,
    playerName: player.name,
    healthVP,
    knowledgeVP,
    relationshipVP,
    stackBonusVP,
    possessionsVP,
    secretGoalVP,
    secretGoalName: player.secretGoal.name,
    publicGoalsVP,
    totalVP,
    totalCVCards: getTotalCVCards(player),
  };
}

/**
 * Ranks all players: highest totalVP first; tie-breaker = fewest total CV cards!
 */
export function rankPlayers(state: Pick<GameState, 'players' | 'publicGoals'>): ScoreBreakdown[] {
  return state.players
    .map((p) => scorePlayer(p, state))
    .sort((a, b) => {
      if (b.totalVP !== a.totalVP) return b.totalVP - a.totalVP;
      return a.totalCVCards - b.totalCVCards;
    });
}
