import fs from 'node:fs';
import path from 'node:path';
import { applyAction, createGame } from '../src/engine/rules';
import { rankPlayers } from '../src/engine/scoring';
import { chooseBotAction } from '../src/engine/simpleBot';
import { chooseSmartBotAction } from '../src/ai/smartBot';
import {
  AIWeightVector,
  DEFAULT_PERSONALITY_OFFSETS,
  DEFAULT_WEIGHTS,
  TrainedProfilesFile,
  WEIGHT_KEYS,
} from '../src/ai/weights';
import { GameState } from '../src/types/game';

/**
 * Evolutionary Self-Play Trainer (Natural Evolution Strategy / Elitist Mutation)
 * Optimizes My CV's 24 strategic weights against a dynamic Hall-of-Fame + Phase 2 baseline.
 */

function randn(rng: () => number): number {
  const u1 = Math.max(1e-7, rng());
  const u2 = rng();
  return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
}

function makeRng(seed: number): () => number {
  let s = seed | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function clampWeight(key: keyof AIWeightVector, val: number): number {
  if (key === 'lateEngineMult') return Math.max(0.02, Math.min(1.2, val));
  if (key === 'opponentDenial') return Math.max(0, Math.min(1.8, val));
  if (key === 'misfortuneAversion') return Math.max(0.2, Math.min(3.5, val));
  return Math.max(0.1, Math.min(14.0, val));
}

function mutateWeights(base: AIWeightVector, sigma: number, rng: () => number): AIWeightVector {
  const next: AIWeightVector = { ...base };
  for (const key of WEIGHT_KEYS) {
    const scale = Math.max(0.25, Math.abs(base[key]) * sigma);
    next[key] = Math.round(clampWeight(key, base[key] + randn(rng) * scale) * 1000) / 1000;
  }
  return next;
}

function blendWeights(elites: AIWeightVector[]): AIWeightVector {
  const out: AIWeightVector = { ...elites[0] };
  for (const key of WEIGHT_KEYS) {
    let sum = 0;
    for (const e of elites) sum += e[key];
    out[key] = Math.round((sum / elites.length) * 1000) / 1000;
  }
  return out;
}

function runHeadlessMatch(
  seed: number,
  seatPolicies: ((state: GameState) => ReturnType<typeof chooseBotAction>)[]
): { winnerIndex: number; scores: number[] } {
  let state = createGame({
    seed,
    playerCount: seatPolicies.length as 2 | 3 | 4,
  });

  let steps = 0;
  while (state.phase !== 'GAME_OVER' && steps < 2500) {
    const actorIdx =
      state.phase === 'SOCIAL_ASSISTANCE' && state.socialAssistanceQueue.length > 0
        ? state.socialAssistanceQueue[0]
        : state.currentPlayerIndex;
    const action = seatPolicies[actorIdx](state);
    state = applyAction(state, action);
    steps++;
  }

  const ranked = rankPlayers(state);
  const winnerIndex = state.players.findIndex((p) => p.id === ranked[0].playerId);
  const scores = state.players.map((p) => ranked.find((r) => r.playerId === p.id)!.totalVP);
  return { winnerIndex, scores };
}

function evaluateCandidate(
  candidate: AIWeightVector,
  opponents: AIWeightVector[],
  seeds: number[]
): { fitness: number; winRate: number; avgMargin: number } {
  let wins = 0;
  let totalMargin = 0;

  for (let i = 0; i < seeds.length; i++) {
    const seed = seeds[i];
    const candSeat = i % 4;
    const policies = [0, 1, 2, 3].map((seat) => {
      if (seat === candSeat) {
        return (s: GameState) => chooseSmartBotAction(s, 'CLEVER', candidate);
      }
      const oppW = opponents[(i + seat) % opponents.length];
      return (s: GameState) => chooseSmartBotAction(s, 'CLEVER', oppW);
    });

    const res = runHeadlessMatch(seed, policies);
    if (res.winnerIndex === candSeat) wins++;
    const candScore = res.scores[candSeat];
    const bestOpp = Math.max(...res.scores.filter((_, idx) => idx !== candSeat));
    totalMargin += candScore - bestOpp;
  }

  const winRate = wins / seeds.length;
  const avgMargin = totalMargin / seeds.length;
  return {
    fitness: winRate * 100 + avgMargin * 1.4,
    winRate,
    avgMargin,
  };
}

function benchmarkVsSimpleBot(
  champion: AIWeightVector,
  matches: number
): { winRate: number; avgChampionVP: number; avgBaselineVP: number } {
  let wins = 0;
  let champSum = 0;
  let baseSum = 0;

  for (let i = 0; i < matches; i++) {
    const seed = 77000 + i * 37;
    const champSeat = i % 4;
    const policies = [0, 1, 2, 3].map((seat) =>
      seat === champSeat
        ? (s: GameState) => chooseSmartBotAction(s, 'MASTER', champion)
        : (s: GameState) => chooseBotAction(s)
    );
    const res = runHeadlessMatch(seed, policies);
    if (res.winnerIndex === champSeat) wins++;
    champSum += res.scores[champSeat];
    const oppAvg =
      res.scores.reduce((acc, v, idx) => (idx === champSeat ? acc : acc + v), 0) / 3;
    baseSum += oppAvg;
  }

  return {
    winRate: wins / matches,
    avgChampionVP: champSum / matches,
    avgBaselineVP: baseSum / matches,
  };
}

async function main() {
  const startMs = Date.now();
  const rng = makeRng(20261229);

  const GENERATIONS = 14;
  const POP_SIZE = 10;
  const GAMES_PER_CANDIDATE = 12;

  let meanWeights: AIWeightVector = { ...DEFAULT_WEIGHTS };
  const hallOfFame: AIWeightVector[] = [{ ...DEFAULT_WEIGHTS }];
  let totalGames = 0;
  let bestMidCheckpoint: AIWeightVector = { ...DEFAULT_WEIGHTS };

  console.log('=== My CV Evolutionary Self-Play Training ===');
  console.log(
    `Generations: ${GENERATIONS}, Pop: ${POP_SIZE}, Paired Games/Candidate: ${GAMES_PER_CANDIDATE}`
  );

  for (let gen = 1; gen <= GENERATIONS; gen++) {
    const sigma = Math.max(0.08, 0.28 * Math.pow(0.88, gen - 1));
    const genSeeds = Array.from(
      { length: GAMES_PER_CANDIDATE },
      (_, idx) => 10000 + gen * 1000 + idx * 17
    );

    const population: AIWeightVector[] = [
      meanWeights,
      ...Array.from({ length: POP_SIZE - 1 }, () => mutateWeights(meanWeights, sigma, rng)),
    ];

    const scored = population.map((cand) => {
      const r = evaluateCandidate(cand, hallOfFame, genSeeds);
      totalGames += GAMES_PER_CANDIDATE;
      return { cand, ...r };
    });

    scored.sort((a, b) => b.fitness - a.fitness);
    const elites = scored.slice(0, 3).map((e) => e.cand);
    meanWeights = blendWeights(elites);

    // Add top performer to Hall of Fame
    hallOfFame.push(scored[0].cand);
    if (hallOfFame.length > 6) hallOfFame.shift();

    if (gen === Math.floor(GENERATIONS / 2)) {
      bestMidCheckpoint = { ...meanWeights };
    }

    console.log(
      `Gen ${String(gen).padStart(2, '0')} | Best WinRate: ${(scored[0].winRate * 100).toFixed(
        1
      )}% | Avg Margin: ${scored[0].avgMargin >= 0 ? '+' : ''}${scored[0].avgMargin.toFixed(
        2
      )} VP | Sigma: ${sigma.toFixed(3)}`
    );
  }

  // Final benchmark: Trained MASTER champion vs 3 Phase-2 simpleBots (4-player, 25% = equal)
  const BENCH_GAMES = 60;
  console.log(`\nBenchmarking Trained MASTER Champion vs 3 Phase-2 Baseline Bots (${BENCH_GAMES} games)...`);
  const bench = benchmarkVsSimpleBot(meanWeights, BENCH_GAMES);
  totalGames += BENCH_GAMES;

  console.log(
    `Champion 4-Player Win Rate vs Baseline: ${(bench.winRate * 100).toFixed(1)}% (25% = equal)`
  );
  console.log(
    `Avg VP: Champion ${bench.avgChampionVP.toFixed(1)} vs Baseline ${bench.avgBaselineVP.toFixed(1)}`
  );

  // Build Casual profile (softer, less denial, lower engine foresight)
  const casualWeights: AIWeightVector = {
    ...DEFAULT_WEIGHTS,
    immediateVP: 1.9,
    triangularMomentum: 0.55,
    earlyEngineMult: 0.95,
    lateEngineMult: 0.55,
    personalGoalProgress: 1.0,
    publicGoalProgress: 0.7,
    opponentDenial: 0.0,
    misfortuneAversion: 0.75,
  };

  const profilesOut: TrainedProfilesFile = {
    trainedAt: new Date().toISOString(),
    generations: GENERATIONS,
    gamesSimulated: totalGames,
    championWinRateVsBaseline: Math.round(bench.winRate * 1000) / 1000,
    difficulties: {
      CASUAL: casualWeights,
      CLEVER: bestMidCheckpoint,
      MASTER: meanWeights,
    },
    personalityOffsets: DEFAULT_PERSONALITY_OFFSETS,
  };

  const outFile = path.resolve(process.cwd(), 'src/data/aiProfiles.json');
  fs.writeFileSync(outFile, JSON.stringify(profilesOut, null, 2), 'utf-8');
  console.log(
    `\nSaved trained AI profiles to ${outFile} (${totalGames} total games in ${(
      (Date.now() - startMs) /
      1000
    ).toFixed(1)}s)`
  );
}

main();
