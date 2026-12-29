import { describe, expect, it } from 'vitest';
import {
  ALL_LIFE_CARDS,
  CHILDHOOD_CARDS,
  EARLY_ADULTHOOD_CARDS,
  MIDDLE_AGE_CARDS,
  OLD_AGE_CARDS,
} from '../src/data/cards';
import { ALL_LIFE_GOALS, scoreLifeGoal } from '../src/data/goals';
import {
  applyAction,
  canAcquireCardNormally,
  createGame,
  getPlayerActiveSymbols,
  getPlayerDiceCount,
  getRemainingTurnSymbols,
} from '../src/engine/rules';
import { rankPlayers, scorePlayer, triangularScore } from '../src/engine/scoring';
import { chooseBotAction } from '../src/engine/simpleBot';
import { GameState } from '../src/types/game';

describe('My CV Card Deck Integrity', () => {
  it('contains exact 83-card CV distribution (12/26/20/17 + 8 Life Goals)', () => {
    expect(CHILDHOOD_CARDS).toHaveLength(12);
    expect(EARLY_ADULTHOOD_CARDS).toHaveLength(26);
    expect(MIDDLE_AGE_CARDS).toHaveLength(20);
    expect(OLD_AGE_CARDS).toHaveLength(17);
    expect(ALL_LIFE_GOALS).toHaveLength(8);
    expect(ALL_LIFE_CARDS.length + ALL_LIFE_GOALS.length).toBe(83);
  });

  it('has unique card IDs across all 83 cards and exactly one Start Player card', () => {
    const ids = [...ALL_LIFE_CARDS.map((c) => c.id), ...ALL_LIFE_GOALS.map((g) => g.id)];
    expect(new Set(ids).size).toBe(83);
    const starters = CHILDHOOD_CARDS.filter((c) => c.isStartPlayerCard);
    expect(starters).toHaveLength(1);
    expect(starters[0].id).toBe('ch_pos_first_bicycle');
  });
});

describe('Triangular Scoring, 8 Life Goals & Tie-Breaker', () => {
  it('computes exact triangular scores (1,3,6,10,15,21,28,36,45)', () => {
    expect([0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(triangularScore)).toEqual([
      0, 1, 3, 6, 10, 15, 21, 28, 36, 45,
    ]);
  });

  it('scores all 8 Life Goals accurately', () => {
    const state = createGame({ seed: 42, playerCount: 2 });
    const p = state.players[0];
    p.stacks.HEALTH = [EARLY_ADULTHOOD_CARDS[0], EARLY_ADULTHOOD_CARDS[1]]; // 2 Health (top has +1 HEALTH)
    p.stacks.KNOWLEDGE = [EARLY_ADULTHOOD_CARDS[5], EARLY_ADULTHOOD_CARDS[6], EARLY_ADULTHOOD_CARDS[7]]; // 3 Knowledge (top has +1 KNOWLEDGE)
    p.stacks.RELATIONSHIP = [EARLY_ADULTHOOD_CARDS[10]]; // 1 Rel (top has +1 REL, +1 GOOD_LUCK)
    p.stacks.WORK = [EARLY_ADULTHOOD_CARDS[15]]; // 1 Work (top has +1 MONEY)
    p.stacks.POSSESSION = [EARLY_ADULTHOOD_CARDS[20], EARLY_ADULTHOOD_CARDS[21]]; // 2 Possessions

    expect(scoreLifeGoal('goal_collector', p)).toBe(2);
    expect(scoreLifeGoal('goal_jack', p)).toBe(5); // H:1 + K:1 + R:1 + GL:1 + M:1
    expect(scoreLifeGoal('goal_renaissance', p)).toBe(7); // min(2,3,1,1,2) = 1 set * 7
    expect(scoreLifeGoal('goal_workaholic', p)).toBe(3); // 1 * 3
    expect(scoreLifeGoal('goal_mind_body', p)).toBe(4); // min(3,2) = 2 * 2
    expect(scoreLifeGoal('goal_activist', p)).toBe(2); // min(1,2) = 1 * 2
    expect(scoreLifeGoal('goal_mogul', p)).toBe(3); // min(floor(2/2), 1) = 1 * 3
    expect(scoreLifeGoal('goal_socialite', p)).toBe(2); // min(1,3) = 1 * 2
  });

  it('breaks VP ties by fewest total CV cards', () => {
    const state = createGame({ seed: 99, playerCount: 2 });
    state.publicGoals = [];
    state.players[0].secretGoal = ALL_LIFE_GOALS[0]; // Collector
    state.players[1].secretGoal = ALL_LIFE_GOALS[0];
    // Player 0: 3 Health cards = 6 VP (3 CV cards)
    state.players[0].stacks.HEALTH = EARLY_ADULTHOOD_CARDS.slice(0, 3);
    // Player 1: 1 Possession worth 4 VP + 1 Possession worth 2 VP? Actually Collector adds +1 per possession
    // Give Player 1 a single 6-VP Possession? Let's use Sunlit Corner Apartment (6 VP) + 0 Collector... wait Collector adds +1 -> 7 VP
    // Instead use Career Climber (0 Work) so goals give 0 VP!
    state.players[0].secretGoal = ALL_LIFE_GOALS[3]; // Career Climber
    state.players[1].secretGoal = ALL_LIFE_GOALS[3];
    const loft = MIDDLE_AGE_CARDS.find((c) => c.id === 'ma_pos_sunlit_loft')!; // 6 VP, 1 card!
    state.players[1].stacks.POSSESSION = [loft];

    expect(scorePlayer(state.players[0], state).totalVP).toBe(6);
    expect(scorePlayer(state.players[1], state).totalVP).toBe(6);
    const ranked = rankPlayers(state);
    expect(ranked[0].playerId).toBe(state.players[1].id); // 1 card beats 3 cards!
  });
});

describe('Core Rules Engine Mechanics', () => {
  it('completes Childhood draft and assigns Start Player to Bicycle owner', () => {
    let s = createGame({ seed: 1234, playerCount: 4 });
    expect(s.phase).toBe('CHILDHOOD_DRAFT');
    while (s.phase === 'CHILDHOOD_DRAFT') {
      s = applyAction(s, chooseBotAction(s));
    }
    expect(s.phase).toBe('ROLLING');
    const starter = s.players[s.startPlayerIndex];
    expect(starter.hasStartToken).toBe(true);
    expect(starter.stacks.POSSESSION.some((c) => c.id === 'ch_pos_first_bicycle')).toBe(true);
    expect(s.currentPlayerIndex).toBe(s.startPlayerIndex);
  });

  it('freezes BAD_LUCK dice and triggers Misfortune at 3 Bad Luck (preventable by Event)', () => {
    let s = createGame({ seed: 7, playerCount: 2 });
    while (s.phase === 'CHILDHOOD_DRAFT') s = applyAction(s, chooseBotAction(s));

    const pIdx = s.currentPlayerIndex;
    const umbrella = EARLY_ADULTHOOD_CARDS.find((c) => c.id === 'ea_event_umbrella_share')!;
    s.players[pIdx].eventHand = [umbrella];
    s.hasRolledOnce = true;
    s.dice = [
      { id: 0, face: 'BAD_LUCK', locked: false, frozen: true, rolling: false, tilt: 0 },
      { id: 1, face: 'BAD_LUCK', locked: false, frozen: true, rolling: false, tilt: 0 },
      { id: 2, face: 'BAD_LUCK', locked: false, frozen: true, rolling: false, tilt: 0 },
      { id: 3, face: 'MONEY', locked: false, frozen: false, rolling: false, tilt: 0 },
    ];
    // Frozen die cannot be unlocked/locked
    const afterToggle = applyAction(s, { type: 'TOGGLE_DIE_LOCK', dieId: 0 });
    expect(afterToggle.dice[0].locked).toBe(false);

    // Clear ignoreBadLuck cards if any were drafted
    s.players[pIdx].stacks.HEALTH = [];
    const misf = applyAction(s, { type: 'FINISH_ROLLING' });
    expect(misf.phase).toBe('MISFORTUNE');

    // Shield blocks Misfortune cleanly!
    const shielded = applyAction(misf, {
      type: 'RESOLVE_MISFORTUNE_SHIELD',
      cardId: umbrella.id,
    });
    expect(shielded.phase).toBe('BUYING');
    expect(shielded.players[pIdx].eventHand).toHaveLength(0);
  });

  it('supports TOP vs TUCK stacking and preserves active top abilities when tucked', () => {
    let s = createGame({ seed: 11, playerCount: 2 });
    while (s.phase === 'CHILDHOOD_DRAFT') s = applyAction(s, chooseBotAction(s));

    const pIdx = s.currentPlayerIndex;
    const bikeCommute = EARLY_ADULTHOOD_CARDS.find((c) => c.id === 'ea_health_bike_commute')!; // +1 Extra Die!
    const tennis = EARLY_ADULTHOOD_CARDS.find((c) => c.id === 'ea_health_campus_tennis')!; // +2 Health, no extra die
    s.players[pIdx].stacks.HEALTH = [bikeCommute];
    s.players[pIdx].stacks.WORK = [];
    s.players[pIdx].stacks.KNOWLEDGE = [];
    expect(getPlayerDiceCount(s.players[pIdx])).toBe(5);

    s.phase = 'BUYING';
    s.market[0] = tennis;
    s.dice = [
      { id: 0, face: 'HEALTH', locked: false, frozen: false, rolling: false, tilt: 0 },
      { id: 1, face: 'HEALTH', locked: false, frozen: false, rolling: false, tilt: 0 },
      { id: 2, face: 'RELATIONSHIP', locked: false, frozen: false, rolling: false, tilt: 0 },
      { id: 3, face: 'MONEY', locked: false, frozen: false, rolling: false, tilt: 0 },
    ];
    expect(canAcquireCardNormally(s, tennis)).toBe(true);

    // Tucking Tennis UNDER Bike Commute keeps +1 Extra Die active while increasing stack count to 2!
    const tucked = applyAction(s, { type: 'BUY_CARD', slotIndex: 0, placement: 'TUCK' });
    expect(tucked.players[pIdx].stacks.HEALTH).toHaveLength(2);
    expect(tucked.players[pIdx].stacks.HEALTH[1].id).toBe(bikeCommute.id);
    expect(getPlayerDiceCount(tucked.players[pIdx])).toBe(5);
    expect(getPlayerActiveSymbols(tucked.players[pIdx]).HEALTH).toBe(1);
    expect(getRemainingTurnSymbols(tucked).HEALTH).toBeLessThan(3);
  });

  it('completes 30 full multi-player bot games cleanly with zero deadlocks or crashes', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const playerCount = ((seed % 3) + 2) as 2 | 3 | 4;
      let state: GameState = createGame({ seed: seed * 997, playerCount });
      let steps = 0;
      const maxSteps = 2500;

      while (state.phase !== 'GAME_OVER' && steps < maxSteps) {
        const action = chooseBotAction(state);
        const next = applyAction(state, action);
        expect(next).not.toBe(state); // Every bot action must make real state progress!
        state = next;
        steps++;
      }

      expect(state.phase).toBe('GAME_OVER');
      const ranked = rankPlayers(state);
      expect(ranked).toHaveLength(playerCount);
      expect(ranked[0].totalVP).toBeGreaterThan(0);
    }
  });
});
