import { describe, expect, it } from 'vitest';
import { EARLY_ADULTHOOD_CARDS, OLD_AGE_CARDS } from '../src/data/cards';
import { applyAction, createGame } from '../src/engine/rules';
import { rankPlayers } from '../src/engine/scoring';
import { solveOptimalDiceHold } from '../src/ai/diceSolver';
import { chooseSmartBotAction } from '../src/ai/smartBot';
import { DEFAULT_WEIGHTS } from '../src/ai/weights';

describe('Phase 3 Expectimax Dice Solver & Trained AI', () => {
  it('stops rolling when holding 2 frozen Bad Luck and already affording a huge card', () => {
    let s = createGame({ seed: 101, playerCount: 2 });
    while (s.phase === 'CHILDHOOD_DRAFT') {
      s = applyAction(s, chooseSmartBotAction(s, 'CLEVER'));
    }

    const pIdx = s.currentPlayerIndex;
    // Give player a strong active card so Misfortune is painful!
    s.players[pIdx].stacks.POSSESSION = [OLD_AGE_CARDS.find((c) => c.id === 'oa_pos_hillside_cottage')!];
    s.players[pIdx].stacks.HEALTH = [];
    s.phase = 'ROLLING';
    s.hasRolledOnce = true;
    s.rerollsLeft = 1;
    // Market has cheap card affordable right now with 2 HEALTH
    const yoga = EARLY_ADULTHOOD_CARDS.find((c) => c.id === 'ea_health_morning_yoga')!;
    s.market = [yoga, null, null, null, null];
    s.dice = [
      { id: 0, face: 'BAD_LUCK', locked: false, frozen: true, rolling: false, tilt: 0 },
      { id: 1, face: 'BAD_LUCK', locked: false, frozen: true, rolling: false, tilt: 0 },
      { id: 2, face: 'HEALTH', locked: false, frozen: false, rolling: false, tilt: 0 },
      { id: 3, face: 'HEALTH', locked: false, frozen: false, rolling: false, tilt: 0 },
    ];

    const decision = solveOptimalDiceHold(s, DEFAULT_WEIGHTS, 'MASTER');
    expect(decision.shouldStopRolling).toBe(true);
  });

  it('completes full 4-player MASTER games cleanly with fast decision latency', () => {
    let s = createGame({ seed: 2026, playerCount: 4 });
    let steps = 0;
    const t0 = Date.now();

    while (s.phase !== 'GAME_OVER' && steps < 2500) {
      const action = chooseSmartBotAction(s, 'MASTER');
      const next = applyAction(s, action);
      expect(next).not.toBe(s);
      s = next;
      steps++;
    }

    const elapsedMs = Date.now() - t0;
    expect(s.phase).toBe('GAME_OVER');
    expect(elapsedMs).toBeLessThan(8000);
    const ranked = rankPlayers(s);
    expect(ranked[0].totalVP).toBeGreaterThan(20);
  });
});
