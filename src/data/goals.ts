import { LifeGoalDefinition, PlayerState, StackCategory } from '../types/game';

/**
 * All 8 exact Life Goal cards from CV's balanced scoring system.
 */
export const ALL_LIFE_GOALS: LifeGoalDefinition[] = [
  {
    id: 'goal_collector',
    name: 'The Collector',
    formulaText: '+1 VP for each Keepsake card in your CV',
    badgeIcon: 'MONEY',
    accentColor: '#D97706',
  },
  {
    id: 'goal_jack',
    name: 'Jack of All Trades',
    formulaText: '+1 VP for each active passive token on your top CV cards',
    badgeIcon: 'STAR',
    accentColor: '#2563EB',
  },
  {
    id: 'goal_renaissance',
    name: 'Renaissance Soul',
    formulaText: '+7 VP for each complete set of all 5 card types',
    badgeIcon: 'STAR',
    accentColor: '#7C3AED',
  },
  {
    id: 'goal_workaholic',
    name: 'Career Climber',
    formulaText: '+3 VP for each Work card in your CV',
    badgeIcon: 'MONEY',
    accentColor: '#4338CA',
  },
  {
    id: 'goal_mind_body',
    name: 'Sound Mind & Body',
    formulaText: '+2 VP for each pair of Knowledge + Health cards',
    badgeIcon: 'HEALTH',
    accentColor: '#0D9488',
  },
  {
    id: 'goal_activist',
    name: 'Community Spirit',
    formulaText: '+2 VP for each pair of Bond + Health cards',
    badgeIcon: 'HEALTH',
    accentColor: '#059669',
  },
  {
    id: 'goal_mogul',
    name: 'Self-Made Success',
    formulaText: '+3 VP for each set of 2 Keepsakes + 1 Work card',
    badgeIcon: 'MONEY',
    accentColor: '#B45309',
  },
  {
    id: 'goal_socialite',
    name: 'Life of the Party',
    formulaText: '+2 VP for each pair of Bond + Knowledge cards',
    badgeIcon: 'RELATIONSHIP',
    accentColor: '#9333EA',
  },
];

export function scoreLifeGoal(goalId: string, player: PlayerState): number {
  const h = player.stacks.HEALTH.length;
  const k = player.stacks.KNOWLEDGE.length;
  const r = player.stacks.RELATIONSHIP.length;
  const w = player.stacks.WORK.length;
  const p = player.stacks.POSSESSION.length;

  switch (goalId) {
    case 'goal_collector':
      return p;
    case 'goal_jack': {
      const cats: StackCategory[] = ['HEALTH', 'KNOWLEDGE', 'RELATIONSHIP', 'WORK', 'POSSESSION'];
      let totalTokens = 0;
      for (const cat of cats) {
        const stack = player.stacks[cat];
        const top = stack[stack.length - 1];
        if (!top?.passiveSymbols) continue;
        for (const [sym, val] of Object.entries(top.passiveSymbols)) {
          if (sym !== 'BAD_LUCK' && typeof val === 'number') {
            totalTokens += val;
          }
        }
      }
      return totalTokens;
    }
    case 'goal_renaissance':
      return Math.min(h, k, r, w, p) * 7;
    case 'goal_workaholic':
      return w * 3;
    case 'goal_mind_body':
      return Math.min(k, h) * 2;
    case 'goal_activist':
      return Math.min(r, h) * 2;
    case 'goal_mogul':
      return Math.min(Math.floor(p / 2), w) * 3;
    case 'goal_socialite':
      return Math.min(r, k) * 2;
    default:
      return 0;
  }
}
