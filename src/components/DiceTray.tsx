import React, { useState } from 'react';
import { BasicSymbol, GameState, SymbolType } from '../types/game';
import {
  BASIC_SYMBOLS,
  getEffectiveBadLuck,
  getNeighborWorkSymbols,
  getPlayerDiceCount,
  getRemainingTurnSymbols,
  getTurnTotalSymbols,
  hasActiveAbility,
} from '../engine/rules';
import { SYMBOL_META, SymbolIcon } from './Icons';

interface DiceTrayProps {
  state: GameState;
  isHumanTurn: boolean;
  onInitialRoll: () => void;
  onToggleLock: (dieId: number) => void;
  onReroll: () => void;
  onFinishRolling: () => void;
  onEndTurn: () => void;
  onChangeDie: (dieId: number, newFace: BasicSymbol) => void;
  onConvertBadLuck: (dieId: number, newFace: BasicSymbol) => void;
  onBorrowNeighbor: (symbol: BasicSymbol) => void;
}

export const DiceTray: React.FC<DiceTrayProps> = ({
  state,
  isHumanTurn,
  onInitialRoll,
  onToggleLock,
  onReroll,
  onFinishRolling,
  onEndTurn,
  onChangeDie,
  onConvertBadLuck,
  onBorrowNeighbor,
}) => {
  const [abilityMode, setAbilityMode] = useState<'NONE' | 'CHANGE_DIE' | 'CONVERT_BAD'>('NONE');
  const [selectedDieId, setSelectedDieId] = useState<number | null>(null);

  const activePlayer = state.players[state.currentPlayerIndex];
  const expectedDice = getPlayerDiceCount(activePlayer, state.extraDiceThisTurn);
  const totals = getTurnTotalSymbols(state);
  const remaining = getRemainingTurnSymbols(state);
  const effBadLuck = getEffectiveBadLuck(state);

  const hasGoodLuckBonus = totals.GOOD_LUCK >= 3;
  const hasMisfortune = effBadLuck >= 3;
  const canRerollAny =
    isHumanTurn &&
    state.phase === 'ROLLING' &&
    state.hasRolledOnce &&
    state.rerollsLeft > 0 &&
    state.dice.some((d) => !d.locked && !d.frozen);

  const canUseChangeDie =
    isHumanTurn &&
    (state.phase === 'ROLLING' || state.phase === 'BUYING') &&
    state.hasRolledOnce &&
    !state.usedDieChangerThisTurn &&
    hasActiveAbility(activePlayer, 'CHANGE_DIE_FACE') &&
    state.dice.some((d) => d.face !== 'GOOD_LUCK' && d.face !== 'BAD_LUCK');

  const canUseConvertBad =
    isHumanTurn &&
    (state.phase === 'ROLLING' || state.phase === 'BUYING') &&
    state.hasRolledOnce &&
    !state.usedBadLuckConverterThisTurn &&
    hasActiveAbility(activePlayer, 'CONVERT_BAD_LUCK') &&
    state.dice.some((d) => d.face === 'BAD_LUCK');

  const neighborSyms =
    isHumanTurn &&
    (state.phase === 'ROLLING' || state.phase === 'BUYING') &&
    !state.usedNeighborBorrowThisTurn &&
    hasActiveAbility(activePlayer, 'BORROW_NEIGHBOR_WORK')
      ? getNeighborWorkSymbols(state, state.currentPlayerIndex)
      : [];

  const handleDieClick = (dieId: number, face: SymbolType, frozen: boolean) => {
    if (!isHumanTurn) return;

    if (abilityMode === 'CHANGE_DIE') {
      if (face !== 'GOOD_LUCK' && face !== 'BAD_LUCK') {
        setSelectedDieId(dieId);
      }
      return;
    }

    if (abilityMode === 'CONVERT_BAD') {
      if (face === 'BAD_LUCK') {
        setSelectedDieId(dieId);
      }
      return;
    }

    if (state.phase === 'ROLLING' && state.hasRolledOnce && !frozen) {
      onToggleLock(dieId);
    }
  };

  return (
    <div className="dice-bowl rounded-[24px] px-3.5 py-3 flex flex-col items-center justify-between gap-2 w-[262px] shrink-0 text-slate-800">
      {/* Header: Active Player + Phase Badge */}
      <div className="w-full flex items-center justify-between text-[11px]">
        <span className="font-display font-bold text-slate-700 tracking-wide truncate">
          {isHumanTurn ? 'Your Dice Tray' : `${activePlayer.name}'s Turn`}
        </span>
        <span className="px-2 py-0.5 rounded-full bg-indigo-100/90 border border-indigo-200 text-indigo-800 font-semibold text-[10px] shrink-0">
          {state.phase === 'ROLLING'
            ? !state.hasRolledOnce
              ? `${expectedDice} dice ready`
              : state.rerollsLeft > 0
              ? `${state.rerollsLeft} reroll${state.rerollsLeft > 1 ? 's' : ''} left`
              : 'Final Roll'
            : state.phase === 'BUYING'
            ? `Buy (${state.cardsBoughtThisTurn}/2)`
            : state.phase === 'MISFORTUNE'
            ? 'Misfortune!'
            : state.phase.replace('_', ' ')}
        </span>
      </div>

      {/* Physical Dice Resting on Soft Linen */}
      <div className="flex flex-wrap items-center justify-center gap-2 py-1 min-h-[112px] w-full">
        {state.dice.length === 0 ? (
          <div className="text-center text-xs text-slate-500 px-2">
            {isHumanTurn
              ? `Ready to roll ${expectedDice} dice.`
              : `${activePlayer.name} is preparing to roll...`}
          </div>
        ) : (
          state.dice.map((die) => {
            const meta = SYMBOL_META[die.face];
            const isBad = die.face === 'BAD_LUCK';
            const isGood = die.face === 'GOOD_LUCK';
            const isAbilityHighlight =
              (abilityMode === 'CHANGE_DIE' && !isBad && !isGood) ||
              (abilityMode === 'CONVERT_BAD' && isBad);

            return (
              <button
                key={die.id}
                type="button"
                onClick={() => handleDieClick(die.id, die.face, die.frozen)}
                disabled={!isHumanTurn || (abilityMode === 'NONE' && (die.frozen || state.phase !== 'ROLLING'))}
                style={{
                  transform: die.locked ? 'translateY(-3px) rotate(0deg)' : `rotate(${die.tilt}deg)`,
                  background: isBad
                    ? 'linear-gradient(145deg, #4b3d69 0%, #32274b 100%)'
                    : isGood
                    ? 'linear-gradient(145deg, #fffdf5 0%, #fef3d4 100%)'
                    : 'linear-gradient(145deg, #fffefb 0%, #f1f4fb 100%)',
                  border: `2px solid ${
                    selectedDieId === die.id
                      ? '#7C3AED'
                      : isBad
                      ? '#e17a90'
                      : die.locked
                      ? '#5b87bd'
                      : meta.border
                  }`,
                  color: isBad ? '#fbcfe8' : meta.color,
                }}
                className={`relative w-11 h-11 rounded-xl flex flex-col items-center justify-center transition-all duration-150 shadow-md ${
                  die.rolling ? 'animate-dice-tumble' : ''
                } ${
                  isAbilityHighlight
                    ? 'ring-2 ring-purple-500 animate-pulse cursor-pointer'
                    : die.frozen
                    ? 'ring-2 ring-rose-300 cursor-not-allowed'
                    : die.locked
                    ? 'ring-2 ring-sky-400 cursor-pointer'
                    : isHumanTurn && state.phase === 'ROLLING'
                    ? 'hover:scale-105 cursor-pointer'
                    : 'cursor-default'
                }`}
              >
                <SymbolIcon symbol={die.face} className="w-4 h-4" />
                <span className="text-[8px] font-bold leading-none mt-0.5">
                  {meta.label.split(' ')[0]}
                </span>

                {(die.locked || die.frozen) && (
                  <span
                    className={`absolute -top-1.5 -right-1.5 px-1 py-0.2 rounded-full text-[8px] font-bold shadow ${
                      die.frozen ? 'bg-rose-500 text-white' : 'bg-sky-600 text-white'
                    }`}
                  >
                    {die.frozen ? '✕' : '✓'}
                  </span>
                )}
              </button>
            );
          })
        )}
      </div>

      {/* Inline Die-Change Target Picker */}
      {selectedDieId !== null && abilityMode !== 'NONE' && (
        <div className="w-full rounded-xl bg-white/95 border border-purple-300 p-1.5 text-center space-y-1 shadow-sm">
          <div className="text-[10px] font-semibold text-purple-800">Choose new symbol:</div>
          <div className="flex items-center justify-center gap-1">
            {BASIC_SYMBOLS.map((sym) => (
              <button
                key={sym}
                type="button"
                onClick={() => {
                  if (abilityMode === 'CHANGE_DIE') onChangeDie(selectedDieId, sym);
                  else onConvertBadLuck(selectedDieId, sym);
                  setAbilityMode('NONE');
                  setSelectedDieId(null);
                }}
                className="p-1.5 rounded-lg border hover:scale-105 transition cursor-pointer"
                style={{
                  background: SYMBOL_META[sym].bg,
                  color: SYMBOL_META[sym].color,
                  borderColor: SYMBOL_META[sym].border,
                }}
              >
                <SymbolIcon symbol={sym} className="w-3.5 h-3.5" />
              </button>
            ))}
            <button
              type="button"
              onClick={() => {
                setAbilityMode('NONE');
                setSelectedDieId(null);
              }}
              className="text-[10px] px-1.5 text-slate-500 hover:text-slate-700"
            >
              ✕
            </button>
          </div>
        </div>
      )}

      {/* Special Active Card Powers Strip */}
      {(canUseChangeDie || canUseConvertBad || neighborSyms.length > 0) &&
        selectedDieId === null && (
          <div className="w-full flex flex-wrap items-center justify-center gap-1">
            {canUseChangeDie && (
              <button
                type="button"
                onClick={() => setAbilityMode((m) => (m === 'CHANGE_DIE' ? 'NONE' : 'CHANGE_DIE'))}
                className={`px-2 py-0.5 rounded-full text-[9.5px] font-semibold border cursor-pointer transition ${
                  abilityMode === 'CHANGE_DIE'
                    ? 'bg-purple-600 text-white border-purple-700'
                    : 'bg-white text-purple-700 border-purple-300 hover:bg-purple-50'
                }`}
              >
                {abilityMode === 'CHANGE_DIE' ? 'Pick a die...' : 'Flip 1 Die'}
              </button>
            )}
            {canUseConvertBad && (
              <button
                type="button"
                onClick={() => setAbilityMode((m) => (m === 'CONVERT_BAD' ? 'NONE' : 'CONVERT_BAD'))}
                className={`px-2 py-0.5 rounded-full text-[9.5px] font-semibold border cursor-pointer transition ${
                  abilityMode === 'CONVERT_BAD'
                    ? 'bg-purple-600 text-white border-purple-700'
                    : 'bg-white text-rose-700 border-rose-300 hover:bg-rose-50'
                }`}
              >
                {abilityMode === 'CONVERT_BAD' ? 'Pick Bad Luck...' : 'Fix 1 Bad Luck'}
              </button>
            )}
            {neighborSyms.map((sym) => (
              <button
                key={sym}
                type="button"
                onClick={() => onBorrowNeighbor(sym)}
                className="px-2 py-0.5 rounded-full text-[9.5px] font-semibold bg-white text-indigo-700 border border-indigo-300 hover:bg-indigo-50 cursor-pointer"
              >
                +1 {SYMBOL_META[sym].label} (Neighbor)
              </button>
            ))}
          </div>
        )}

      {/* Remaining Unspent Symbols Strip during Buying */}
      {state.hasRolledOnce && (
        <div className="w-full flex items-center justify-center gap-1 pt-0.5">
          {BASIC_SYMBOLS.map((sym) => (
            <span
              key={sym}
              title={`Remaining ${SYMBOL_META[sym].label}`}
              className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md text-[10px] font-bold border"
              style={{
                background: remaining[sym] > 0 ? SYMBOL_META[sym].bg : '#f8fafc',
                color: remaining[sym] > 0 ? SYMBOL_META[sym].color : '#94a3b8',
                borderColor: remaining[sym] > 0 ? SYMBOL_META[sym].border : '#e2e8f0',
              }}
            >
              <SymbolIcon symbol={sym} className="w-3 h-3" />
              {remaining[sym]}
            </span>
          ))}
        </div>
      )}

      {/* Luck / Misfortune Banners */}
      {hasGoodLuckBonus && !state.goodLuckFreeUsed && (
        <div className="w-full text-center px-2 py-0.5 rounded-lg bg-amber-100 border border-amber-300 text-amber-900 text-[10px] font-bold">
          3 Good Luck — 1 Free Card!
        </div>
      )}
      {hasMisfortune && state.phase === 'ROLLING' && (
        <div className="w-full text-center px-2 py-0.5 rounded-lg bg-rose-100 border border-rose-300 text-rose-800 text-[10px] font-bold">
          3+ Bad Luck — Misfortune awaits!
        </div>
      )}

      {/* Action Buttons */}
      <div className="w-full flex items-center gap-1.5">
        {isHumanTurn && state.phase === 'ROLLING' && !state.hasRolledOnce && (
          <button
            type="button"
            onClick={onInitialRoll}
            className="w-full py-1.5 rounded-xl text-xs font-bold bg-[#5B87BD] hover:bg-[#4e78ad] text-white shadow-sm cursor-pointer transition"
          >
            Roll {expectedDice} Dice
          </button>
        )}

        {isHumanTurn && state.phase === 'ROLLING' && state.hasRolledOnce && (
          <>
            <button
              type="button"
              onClick={onReroll}
              disabled={!canRerollAny}
              className="flex-1 py-1.5 rounded-xl text-xs font-bold bg-[#5B87BD] hover:bg-[#4e78ad] disabled:opacity-40 text-white shadow-sm cursor-pointer transition"
            >
              Reroll ({state.rerollsLeft})
            </button>
            <button
              type="button"
              onClick={onFinishRolling}
              className="px-3 py-1.5 rounded-xl text-xs font-bold bg-[#8F82B8] hover:bg-[#7d70a8] text-white shadow-sm cursor-pointer transition"
            >
              Buy →
            </button>
          </>
        )}

        {isHumanTurn && state.phase === 'BUYING' && (
          <button
            type="button"
            onClick={onEndTurn}
            className="w-full py-1.5 rounded-xl text-xs font-bold bg-[#5B87BD] hover:bg-[#4e78ad] text-white shadow-sm cursor-pointer transition"
          >
            End Turn ({state.cardsBoughtThisTurn}/2 Bought)
          </button>
        )}

        {!isHumanTurn && state.phase !== 'GAME_OVER' && (
          <div className="w-full text-center py-1 text-[11px] font-medium text-slate-500 italic">
            Watching {activePlayer.name}...
          </div>
        )}
      </div>
    </div>
  );
};
