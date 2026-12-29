import React from 'react';
import {
  BasicSymbol,
  CardDefinition,
  GameState,
  ScoreBreakdown,
  StackCategory,
} from '../types/game';
import { AIDifficulty } from '../ai/weights';
import { BASIC_SYMBOLS, getMisfortuneOptions } from '../engine/rules';
import { CVCard } from './CVCard';
import { CATEGORY_META, SYMBOL_META, SymbolIcon } from './Icons';

interface SetupModalProps {
  onStart: (playerCount: 2 | 3 | 4, difficulty: AIDifficulty) => void;
}

export const SetupModal: React.FC<SetupModalProps> = ({ onStart }) => {
  const [count, setCount] = React.useState<2 | 3 | 4>(4);
  const [difficulty, setDifficulty] = React.useState<AIDifficulty>('CLEVER');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/45 backdrop-blur-xs">
      <div className="max-w-md w-full rounded-3xl bg-[#fffefb] border-2 border-[#a89bc9] shadow-2xl p-6 text-slate-800 space-y-4">
        <div className="flex items-center gap-3">
          <img
            src="./favicon.png"
            alt="The Long Way Home"
            className="w-12 h-12 rounded-2xl shadow-sm border border-slate-200"
          />
          <div>
            <h1 className="font-display text-2xl font-bold text-slate-800 leading-tight">
              The Long Way Home
            </h1>
            <p className="text-xs text-slate-500">
              Roll dice, gather everyday memories, and outscore self-play-trained AI rivals.
            </p>
          </div>
        </div>

        <div className="space-y-2">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Table Size (You + AI Opponents)
          </div>
          <div className="grid grid-cols-3 gap-2">
            {([2, 3, 4] as const).map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setCount(n)}
                className={`py-2 rounded-2xl border-2 font-bold text-sm transition cursor-pointer ${
                  count === n
                    ? 'bg-[#eff5fc] border-[#5B87BD] text-[#355a8a] shadow-sm'
                    : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                }`}
              >
                {n} Players
                <div className="text-[10px] font-medium text-slate-500">
                  You + {n - 1} AI
                </div>
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
            AI Opponent Strength (Expectimax + Self-Play)
          </div>
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                { id: 'CASUAL', label: 'Casual', sub: 'Relaxed' },
                { id: 'CLEVER', label: 'Clever', sub: 'Trained AI' },
                { id: 'MASTER', label: 'Master', sub: '2-Step Math' },
              ] as const
            ).map((d) => (
              <button
                key={d.id}
                type="button"
                onClick={() => setDifficulty(d.id)}
                className={`py-2 rounded-2xl border-2 font-bold text-sm transition cursor-pointer ${
                  difficulty === d.id
                    ? 'bg-[#f3effb] border-[#8F82B8] text-indigo-900 shadow-sm'
                    : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                }`}
              >
                {d.label}
                <div className="text-[10px] font-medium text-slate-500">{d.sub}</div>
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-2xl bg-[#f7f4fb] border border-[#d6cee8] p-3 text-xs text-slate-600 space-y-1">
          <div className="font-bold text-slate-700">Quick Rules Reminder</div>
          <p>• Draft 3 Childhood cards — the First Sky-Blue Bicycle starts!</p>
          <p>• Roll dice (up to 2 rerolls), buy up to 2 cards per turn, and stack or tuck Health, Knowledge &amp; Bond.</p>
          <p>• 3 Good Luck = 1 Free Card · 3 Bad Luck = Misfortune (lose 1 active card).</p>
        </div>

        <button
          type="button"
          onClick={() => onStart(count, difficulty)}
          className="w-full py-3 rounded-2xl bg-[#5B87BD] hover:bg-[#4e78ad] text-white font-bold text-sm shadow-md transition cursor-pointer"
        >
          Deal Childhood Cards
        </button>
      </div>
    </div>
  );
};

interface ChildhoodDraftModalProps {
  state: GameState;
  onPick: (cardId: string) => void;
}

export const ChildhoodDraftModal: React.FC<ChildhoodDraftModalProps> = ({ state, onPick }) => {
  const humanIdx = state.players.findIndex((p) => p.isHuman);
  if (state.phase !== 'CHILDHOOD_DRAFT' || state.currentPlayerIndex !== humanIdx) return null;

  const hand = state.draftHands[humanIdx] ?? [];
  const human = state.players[humanIdx];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/45 backdrop-blur-xs">
      <div className="max-w-2xl w-full rounded-3xl bg-[#fffefb] border-2 border-[#a89bc9] shadow-2xl p-6 text-slate-800 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-800">
              Childhood Draft · Pick {state.draftRound + 1} of 3
            </span>
            <h2 className="font-display text-xl font-bold text-slate-800 mt-1">
              Choose a Childhood Memory
            </h2>
            <p className="text-xs text-slate-500">
              Pick 1 card to keep — the remaining cards pass around the table.
            </p>
          </div>
          <div className="rounded-xl bg-[#f6f2fb] border border-[#d4cae8] px-3 py-2 text-xs">
            <div className="text-[10px] font-bold text-indigo-700 uppercase">Your Secret Goal</div>
            <div className="font-display font-bold text-slate-800">{human.secretGoal.name}</div>
            <div className="text-[10px] text-slate-600">{human.secretGoal.formulaText}</div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-4 py-2">
          {hand.map((card) => (
            <CVCard key={card.id} card={card} size="lg" onClick={() => onPick(card.id)} />
          ))}
        </div>
      </div>
    </div>
  );
};

interface BuyChoiceModalProps {
  card: CardDefinition;
  canNormal: boolean;
  canGoodLuckFree: boolean;
  hasExistingStack: boolean;
  onConfirm: (placement: 'TOP' | 'TUCK', useGoodLuckFree: boolean) => void;
  onInspect: () => void;
  onCancel: () => void;
}

export const BuyChoiceModal: React.FC<BuyChoiceModalProps> = ({
  card,
  canNormal,
  canGoodLuckFree,
  hasExistingStack,
  onConfirm,
  onInspect,
  onCancel,
}) => {
  const canTuck = card.stackRule === 'TOP_OR_TUCK' && hasExistingStack;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/45 backdrop-blur-xs"
      onClick={onCancel}
    >
      <div
        className="max-w-md w-full rounded-3xl bg-[#fffefb] border-2 border-[#7CA7D9] shadow-2xl p-5 text-slate-800 flex flex-col sm:flex-row items-center gap-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="shrink-0">
          <CVCard card={card} size="md" onClick={onInspect} />
        </div>

        <div className="flex-1 space-y-3 text-left w-full">
          <div>
            <h3 className="font-display text-lg font-bold text-slate-800">{card.name}</h3>
            <p className="text-xs text-slate-500 mt-0.5">{card.abilityText}</p>
          </div>

          <div className="space-y-1.5">
            {canNormal && (
              <>
                <button
                  type="button"
                  onClick={() => onConfirm('TOP', false)}
                  className="w-full py-2 px-3 rounded-xl bg-[#5B87BD] hover:bg-[#4e78ad] text-white text-xs font-bold shadow-sm cursor-pointer transition"
                >
                  {canTuck ? 'Buy & Place on Top (Activate)' : 'Acquire Card'}
                </button>
                {canTuck && (
                  <button
                    type="button"
                    onClick={() => onConfirm('TUCK', false)}
                    className="w-full py-2 px-3 rounded-xl bg-[#f1edf9] hover:bg-[#e5def5] text-indigo-800 border border-[#b8add8] text-xs font-bold cursor-pointer transition"
                  >
                    Buy &amp; Tuck Underneath (Keep Current Top)
                  </button>
                )}
              </>
            )}

            {canGoodLuckFree && (
              <>
                <button
                  type="button"
                  onClick={() => onConfirm('TOP', true)}
                  className="w-full py-2 px-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-amber-950 text-xs font-bold shadow-sm cursor-pointer transition"
                >
                  ★ Take FREE with 3 Good Luck{canTuck ? ' (On Top)' : ''}
                </button>
                {canTuck && (
                  <button
                    type="button"
                    onClick={() => onConfirm('TUCK', true)}
                    className="w-full py-1.5 px-3 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-900 border border-amber-300 text-xs font-bold cursor-pointer transition"
                  >
                    ★ Take FREE &amp; Tuck Underneath
                  </button>
                )}
              </>
            )}

            <div className="flex items-center justify-between pt-1">
              <button
                type="button"
                onClick={onInspect}
                className="text-xs font-semibold text-indigo-600 hover:underline cursor-pointer"
              >
                Inspect Details
              </button>
              <button
                type="button"
                onClick={onCancel}
                className="text-xs font-semibold text-slate-500 hover:text-slate-700 cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

interface MisfortuneModalProps {
  state: GameState;
  onShield: (cardId: string) => void;
  onDiscard: (category: StackCategory) => void;
  onNone: () => void;
}

export const MisfortuneModal: React.FC<MisfortuneModalProps> = ({
  state,
  onShield,
  onDiscard,
  onNone,
}) => {
  const player = state.players[state.currentPlayerIndex];
  if (state.phase !== 'MISFORTUNE' || !player.isHuman) return null;

  const { shieldEvents, discardableCategories } = getMisfortuneOptions(state);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
      <div className="max-w-lg w-full rounded-3xl bg-[#fffefb] border-2 border-rose-300 shadow-2xl p-6 text-slate-800 space-y-4">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-rose-100 text-rose-700">
            3+ Bad Luck · Misfortune
          </span>
          <h2 className="font-display text-xl font-bold text-slate-800 mt-1">
            A Sudden Rainstorm Hits!
          </h2>
          <p className="text-xs text-slate-600 mt-0.5">
            Choose an active top card from your CV to discard — or play a protective Event card.
          </p>
        </div>

        {shieldEvents.length > 0 && (
          <div className="space-y-1.5">
            {shieldEvents.map((ev) => (
              <button
                key={ev.id}
                type="button"
                onClick={() => onShield(ev.id)}
                className="w-full py-2.5 px-4 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow cursor-pointer transition"
              >
                Play “{ev.name}” to Block Misfortune!
              </button>
            ))}
          </div>
        )}

        {discardableCategories.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {discardableCategories.map((cat) => {
              const stack = player.stacks[cat];
              const top = stack[stack.length - 1];
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => onDiscard(cat)}
                  className="p-3 rounded-2xl border-2 border-slate-200 hover:border-rose-400 bg-slate-50 hover:bg-rose-50 text-left transition cursor-pointer"
                >
                  <div className="text-[10px] font-bold uppercase" style={{ color: CATEGORY_META[cat].accent }}>
                    Discard {CATEGORY_META[cat].label} Top
                  </div>
                  <div className="font-display font-bold text-sm text-slate-800">{top.name}</div>
                  <div className="text-[10px] text-slate-500">{top.abilityText}</div>
                </button>
              );
            })}
          </div>
        ) : (
          <button
            type="button"
            onClick={onNone}
            className="w-full py-2.5 rounded-2xl bg-[#5B87BD] text-white text-xs font-bold cursor-pointer"
          >
            No Active Cards to Lose — Continue
          </button>
        )}
      </div>
    </div>
  );
};

interface EventSymbolModalProps {
  card: CardDefinition | null;
  onChoose: (sym: BasicSymbol) => void;
  onCancel: () => void;
}

export const EventSymbolModal: React.FC<EventSymbolModalProps> = ({
  card,
  onChoose,
  onCancel,
}) => {
  if (!card) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/45"
      onClick={onCancel}
    >
      <div
        className="max-w-sm w-full rounded-3xl bg-[#fffefb] border-2 border-[#a89bc9] shadow-2xl p-5 text-slate-800 space-y-3 text-center"
        onClick={(e) => e.stopPropagation()}
      >
        <h3 className="font-display text-lg font-bold">Play “{card.name}”</h3>
        <p className="text-xs text-slate-500">Choose which symbol to gain this turn:</p>
        <div className="grid grid-cols-2 gap-2">
          {BASIC_SYMBOLS.map((sym) => (
            <button
              key={sym}
              type="button"
              onClick={() => onChoose(sym)}
              className="py-2.5 px-3 rounded-xl border-2 flex items-center justify-center gap-1.5 font-bold text-xs cursor-pointer transition hover:scale-[1.03]"
              style={{
                background: SYMBOL_META[sym].bg,
                color: SYMBOL_META[sym].color,
                borderColor: SYMBOL_META[sym].border,
              }}
            >
              <SymbolIcon symbol={sym} className="w-4 h-4" />
              {SYMBOL_META[sym].label}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={onCancel}
          className="text-xs text-slate-500 hover:text-slate-700 cursor-pointer"
        >
          Cancel
        </button>
      </div>
    </div>
  );
};

interface GameOverModalProps {
  rankings: ScoreBreakdown[];
  onPlayAgain: () => void;
}

export const GameOverModal: React.FC<GameOverModalProps> = ({ rankings, onPlayAgain }) => {
  const winner = rankings[0];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/55 backdrop-blur-xs">
      <div className="max-w-3xl w-full rounded-3xl bg-[#fffefb] border-2 border-[#a89bc9] shadow-2xl p-6 text-slate-800 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
              Life Story Complete
            </span>
            <h2 className="font-display text-2xl font-bold text-slate-800 mt-1">
              {winner.playerName} Wins with {winner.totalVP} Points!
            </h2>
          </div>
          <button
            type="button"
            onClick={onPlayAgain}
            className="px-5 py-2.5 rounded-2xl bg-[#5B87BD] hover:bg-[#4e78ad] text-white text-xs font-bold shadow cursor-pointer transition"
          >
            Play Again
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-2 pr-2">#</th>
                <th className="py-2 pr-2">Player</th>
                <th className="py-2 px-1.5 text-center">Health</th>
                <th className="py-2 px-1.5 text-center">Know</th>
                <th className="py-2 px-1.5 text-center">Bond</th>
                <th className="py-2 px-1.5 text-center">Bonus</th>
                <th className="py-2 px-1.5 text-center">Keepsakes</th>
                <th className="py-2 px-1.5 text-center">Secret Goal</th>
                <th className="py-2 px-1.5 text-center">Public</th>
                <th className="py-2 pl-2 text-right">Total</th>
              </tr>
            </thead>
            <tbody>
              {rankings.map((row, idx) => {
                const pubSum = row.publicGoalsVP.reduce((s, g) => s + g.vp, 0);
                return (
                  <tr
                    key={row.playerId}
                    className={`border-b border-slate-100 ${idx === 0 ? 'bg-amber-50/70 font-semibold' : ''}`}
                  >
                    <td className="py-2.5 pr-2 font-bold text-slate-600">{idx + 1}</td>
                    <td className="py-2.5 pr-2">
                      <div className="font-display font-bold text-slate-800">{row.playerName}</div>
                      <div className="text-[10px] text-slate-500">
                        {row.secretGoalName} · {row.totalCVCards} cards
                      </div>
                    </td>
                    <td className="py-2.5 px-1.5 text-center">{row.healthVP}</td>
                    <td className="py-2.5 px-1.5 text-center">{row.knowledgeVP}</td>
                    <td className="py-2.5 px-1.5 text-center">{row.relationshipVP}</td>
                    <td className="py-2.5 px-1.5 text-center">{row.stackBonusVP}</td>
                    <td className="py-2.5 px-1.5 text-center">{row.possessionsVP}</td>
                    <td className="py-2.5 px-1.5 text-center text-indigo-700 font-semibold">
                      +{row.secretGoalVP}
                    </td>
                    <td className="py-2.5 px-1.5 text-center text-purple-700 font-semibold">
                      +{pubSum}
                    </td>
                    <td className="py-2.5 pl-2 text-right text-base font-display font-bold text-slate-900">
                      {row.totalVP}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
