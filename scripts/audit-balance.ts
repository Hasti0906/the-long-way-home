import fs from 'node:fs';
import path from 'node:path';
import { ALL_LIFE_CARDS } from '../src/data/cards';
import { ALL_LIFE_GOALS } from '../src/data/goals';
import { applyAction, createGame } from '../src/engine/rules';
import { rankPlayers } from '../src/engine/scoring';
import { chooseBotAction } from '../src/engine/simpleBot';
import { chooseSmartBotAction } from '../src/ai/smartBot';
import { AIDifficulty } from '../src/ai/weights';
import { GameState } from '../src/types/game';

/**
 * Automated Multi-Hundred-Game Balance & AI Difficulty Ladder Audit.
 * Outputs a clean Markdown report to docs/07-ai-training-and-balance-report.md.
 */

function simulateGame(
  seed: number,
  playerCount: 2 | 3 | 4,
  policies: ((s: GameState) => ReturnType<typeof chooseBotAction>)[]
) {
  let state = createGame({ seed, playerCount });
  let steps = 0;
  let misfortunes = 0;
  let goodLuckTriggers = 0;
  let socialAssistancePicks = 0;

  while (state.phase !== 'GAME_OVER' && steps < 2500) {
    const actorIdx =
      state.phase === 'SOCIAL_ASSISTANCE' && state.socialAssistanceQueue.length > 0
        ? state.socialAssistanceQueue[0]
        : state.currentPlayerIndex;
    const prevPhase = state.phase;
    const action = policies[actorIdx](state);
    if (action.type === 'BUY_CARD' && action.useGoodLuckFree) goodLuckTriggers++;
    if (action.type === 'SOCIAL_ASSISTANCE_PICK') socialAssistancePicks++;
    state = applyAction(state, action);
    if (prevPhase !== 'MISFORTUNE' && state.phase === 'MISFORTUNE') misfortunes++;
    steps++;
  }

  return {
    state,
    ranked: rankPlayers(state),
    misfortunes,
    goodLuckTriggers,
    socialAssistancePicks,
  };
}

function main() {
  const t0 = Date.now();
  console.log('=== Running My CV AI Ladder & Game Balance Audit ===');

  // 1. Difficulty Ladder Benchmark (4P mixed table: Master vs Clever vs Casual vs Phase-2 SimpleBot)
  const LADDER_GAMES = 80;
  const ladderWins: Record<string, number> = {
    MASTER: 0,
    CLEVER: 0,
    CASUAL: 0,
    SIMPLE_BOT: 0,
  };
  const ladderVPSum: Record<string, number> = {
    MASTER: 0,
    CLEVER: 0,
    CASUAL: 0,
    SIMPLE_BOT: 0,
  };
  const labels = ['MASTER', 'CLEVER', 'CASUAL', 'SIMPLE_BOT'] as const;

  for (let i = 0; i < LADDER_GAMES; i++) {
    const seed = 50000 + i * 29;
    const seatOrder = [0, 1, 2, 3].map((s) => labels[(s + i) % 4]);
    const policies = seatOrder.map((lbl) => {
      if (lbl === 'SIMPLE_BOT') return (s: GameState) => chooseBotAction(s);
      return (s: GameState) => chooseSmartBotAction(s, lbl as AIDifficulty);
    });
    const res = simulateGame(seed, 4, policies);
    const winnerIdx = res.state.players.findIndex((p) => p.id === res.ranked[0].playerId);
    ladderWins[seatOrder[winnerIdx]]++;
    res.state.players.forEach((p, idx) => {
      const score = res.ranked.find((r) => r.playerId === p.id)!.totalVP;
      ladderVPSum[seatOrder[idx]] += score;
    });
  }

  // 2. Balance Audit across 300 4-Player CLEVER self-play games (fast, high-signal card/goal stats!)
  const BALANCE_GAMES = 300;
  let startPlayerWins = 0;
  let totalMisfortunes = 0;
  let totalGoodLuck = 0;
  let totalSocialAssist = 0;
  let totalWinnerVP = 0;

  const goalStats = new Map<
    string,
    { name: string; count: number; vpSum: number; wins: number }
  >();
  ALL_LIFE_GOALS.forEach((g) =>
    goalStats.set(g.id, { name: g.name, count: 0, vpSum: 0, wins: 0 })
  );

  const cardStats = new Map<
    string,
    { name: string; age: string; category: string; owned: number; wins: number }
  >();
  ALL_LIFE_CARDS.forEach((c) =>
    cardStats.set(c.id, { name: c.name, age: c.age, category: c.category, owned: 0, wins: 0 })
  );

  for (let i = 0; i < BALANCE_GAMES; i++) {
    const seed = 90000 + i * 53;
    const policies = [0, 1, 2, 3].map(() => (s: GameState) => chooseSmartBotAction(s, 'CLEVER'));
    const res = simulateGame(seed, 4, policies);

    totalMisfortunes += res.misfortunes;
    totalGoodLuck += res.goodLuckTriggers;
    totalSocialAssist += res.socialAssistancePicks;
    totalWinnerVP += res.ranked[0].totalVP;

    const winnerId = res.ranked[0].playerId;
    const winnerIdx = res.state.players.findIndex((p) => p.id === winnerId);
    if (winnerIdx === res.state.startPlayerIndex) startPlayerWins++;

    // Record Secret Life Goal stats & owned Card stats
    for (const p of res.state.players) {
      const won = p.id === winnerId;
      const br = res.ranked.find((r) => r.playerId === p.id)!;
      const gs = goalStats.get(p.secretGoal.id)!;
      gs.count++;
      gs.vpSum += br.secretGoalVP;
      if (won) gs.wins++;

      const ownedCards = [
        ...p.stacks.HEALTH,
        ...p.stacks.KNOWLEDGE,
        ...p.stacks.RELATIONSHIP,
        ...p.stacks.WORK,
        ...p.stacks.POSSESSION,
      ];
      for (const c of ownedCards) {
        const cs = cardStats.get(c.id);
        if (!cs) continue;
        cs.owned++;
        if (won) cs.wins++;
      }
    }
  }

  // Sort cards with meaningful sample size (>= 25 picks)
  const qualifiedCards = Array.from(cardStats.values())
    .filter((c) => c.owned >= 25)
    .map((c) => ({ ...c, winRate: c.wins / c.owned }))
    .sort((a, b) => b.winRate - a.winRate);

  const topCards = qualifiedCards.slice(0, 10);
  const bottomCards = qualifiedCards.slice(-10).reverse();

  const sortedGoals = Array.from(goalStats.values())
    .map((g) => ({
      ...g,
      avgVP: g.count > 0 ? g.vpSum / g.count : 0,
      winRate: g.count > 0 ? g.wins / g.count : 0,
    }))
    .sort((a, b) => b.winRate - a.winRate);

  const elapsed = ((Date.now() - t0) / 1000).toFixed(1);
  console.log(`Audit completed (${LADDER_GAMES + BALANCE_GAMES} games in ${elapsed}s).`);
  console.log('Difficulty Ladder (4P, 25% = equal):');
  for (const lbl of labels) {
    console.log(
      `  ${lbl.padEnd(11)} | WinRate: ${((ladderWins[lbl] / LADDER_GAMES) * 100).toFixed(
        1
      )}% | Avg VP: ${(ladderVPSum[lbl] / LADDER_GAMES).toFixed(1)}`
    );
  }
  console.log(
    `First-Player (Bicycle) Win Rate (4P ideal = 25%): ${(
      (startPlayerWins / BALANCE_GAMES) *
      100
    ).toFixed(1)}%`
  );

  const md = [
    '# My CV — AI Training & Game Balance Audit Report',
    '',
    `> Generated automatically across **${LADDER_GAMES + BALANCE_GAMES} full 4-player simulated matches** (${elapsed}s on CPU).`,
    '',
    '## 1. AI Difficulty Ladder Benchmark (4-Player Mixed Table)',
    '*Ideal: `MASTER > CLEVER > CASUAL`, beating the Phase-2 heuristic baseline cleanly (25% = equal).*',
    '',
    '| Bot Tier | Win Rate | Avg Final VP |',
    '| --- | ---: | ---: |',
    ...labels.map(
      (lbl) =>
        `| **${lbl}** | **${((ladderWins[lbl] / LADDER_GAMES) * 100).toFixed(1)}%** | ${(
          ladderVPSum[lbl] / LADDER_GAMES
        ).toFixed(1)} VP |`
    ),
    '',
    '## 2. Core Match Health Metrics (300 4-Player Matches)',
    '',
    `- **First-Player (*First Sky-Blue Bicycle*) Win Rate:** **${(
      (startPlayerWins / BALANCE_GAMES) *
      100
    ).toFixed(1)}%** *(Ideal 4P target: ~25%)*`,
    `- **Average Winning Score:** **${(totalWinnerVP / BALANCE_GAMES).toFixed(1)} VP**`,
    `- **Average Misfortunes per Game (all 4 players):** **${(
      totalMisfortunes / BALANCE_GAMES
    ).toFixed(2)}**`,
    `- **Average 3-Good-Luck Free Snipes per Game:** **${(
      totalGoodLuck / BALANCE_GAMES
    ).toFixed(2)}**`,
    `- **Average Social Assistance Catch-Ups per Game:** **${(
      totalSocialAssist / BALANCE_GAMES
    ).toFixed(2)}**`,
    '',
    '## 3. All 8 Secret Life Goals Balance',
    '',
    '| Life Goal | Times Dealt | Avg Secret Goal VP | Win Rate |',
    '| --- | ---: | ---: | ---: |',
    ...sortedGoals.map(
      (g) =>
        `| **${g.name}** | ${g.count} | ${g.avgVP.toFixed(1)} VP | ${(g.winRate * 100).toFixed(
          1
        )}% |`
    ),
    '',
    '## 4. Top 10 Highest Win-Rate Cards (≥ 25 Picks)',
    '',
    '| Card | Age | Category | Times Owned | Owner Win Rate |',
    '| --- | --- | --- | ---: | ---: |',
    ...topCards.map(
      (c) =>
        `| **${c.name}** | ${c.age} | ${c.category} | ${c.owned} | ${(c.winRate * 100).toFixed(
          1
        )}% |`
    ),
    '',
    '## 5. Bottom 10 Lowest Win-Rate Cards (≥ 25 Picks)',
    '',
    '| Card | Age | Category | Times Owned | Owner Win Rate |',
    '| --- | --- | --- | ---: | ---: |',
    ...bottomCards.map(
      (c) =>
        `| **${c.name}** | ${c.age} | ${c.category} | ${c.owned} | ${(c.winRate * 100).toFixed(
          1
        )}% |`
    ),
    '',
  ].join('\n');

  const outPath = path.resolve(process.cwd(), 'docs/07-ai-training-and-balance-report.md');
  fs.writeFileSync(outPath, md, 'utf-8');
  console.log(`Saved full report to ${outPath}`);
}

main();
