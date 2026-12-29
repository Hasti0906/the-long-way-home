import React from 'react';
import { PlayerState, SymbolType } from '../types/game';
import { getPlayerActiveSymbols } from '../engine/rules';
import { getTotalCVCards, STACK_CATEGORIES } from '../engine/scoring';
import { BicycleIcon, CATEGORY_META, SYMBOL_META, SymbolIcon } from './Icons';

interface OpponentSeatProps {
  player: PlayerState;
  seat: 'WEST' | 'NORTH' | 'EAST';
  isActiveTurn: boolean;
  revealGoal?: boolean;
}

export const OpponentSeat: React.FC<OpponentSeatProps> = ({
  player,
  seat,
  isActiveTurn,
  revealGoal = false,
}) => {
  const isSide = seat === 'WEST' || seat === 'EAST';
  const activeSymbols = getPlayerActiveSymbols(player);
  const totalCards = getTotalCVCards(player);

  return (
    <div
      className={`rounded-2xl bg-[#faf7f2]/92 backdrop-blur-sm shadow-md flex items-center gap-2.5 text-slate-800 transition-all duration-200 ${
        isActiveTurn
          ? 'ring-2 ring-[#5B87BD] border-2 border-[#7CA7D9] scale-[1.03]'
          : 'border border-white/85'
      } ${isSide ? 'flex-col px-2.5 py-3 w-[132px]' : 'flex-row px-3.5 py-2'}`}
    >
      <div className={`flex items-center gap-2 ${isSide ? 'flex-col text-center' : ''}`}>
        <div className="relative">
          <div
            className="w-8 h-8 rounded-full flex items-center justify-center font-display font-bold text-sm text-white shadow-sm border-2 border-white shrink-0"
            style={{ background: player.accent }}
          >
            {player.name[0]}
          </div>
          {player.hasStartToken && (
            <span
              title="Start Player (First Sky-Blue Bicycle)"
              className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-amber-100 border border-amber-400 text-slate-700 flex items-center justify-center shadow-sm"
            >
              <BicycleIcon className="w-2.5 h-2.5" />
            </span>
          )}
        </div>
        <div>
          <div className="font-display text-xs font-bold text-slate-800 leading-tight flex items-center gap-1 justify-center">
            <span>{player.name}</span>
            {isActiveTurn && (
              <span className="w-2 h-2 rounded-full bg-[#5B87BD] animate-pulse inline-block" />
            )}
          </div>
          <div className="text-[9.5px] text-slate-500">
            {player.archetype} · {totalCards} cards
          </div>
        </div>
      </div>

      {/* Mini CV Card Piles */}
      <div className={`flex items-center gap-1 ${isSide ? 'flex-wrap justify-center' : ''}`}>
        {STACK_CATEGORIES.map((cat) => {
          const count = player.stacks[cat].length;
          if (count === 0) return null;
          return (
            <div
              key={cat}
              title={`${player.name}: ${count} ${CATEGORY_META[cat].label} cards`}
              className="w-6 h-8 rounded border border-white shadow-sm flex flex-col items-center justify-center text-[9px] font-bold text-white"
              style={{ background: CATEGORY_META[cat].badgeBg }}
            >
              <span>{count}</span>
            </div>
          );
        })}

        {/* Opponent's horizontal Envelope Secret Goal */}
        <div
          title={
            revealGoal
              ? `${player.name}'s Goal: ${player.secretGoal.name}`
              : `${player.name}'s Secret Life Goal`
          }
          className="w-9 h-6 rounded overflow-hidden border border-slate-300 shadow-sm shrink-0 relative"
        >
          <img
            src="./assets/cards/goal-card-back.webp"
            alt=""
            className="w-full h-full object-cover"
          />
        </div>
      </div>

      {/* Round Active Token Chips */}
      <div className="flex flex-wrap items-center justify-center gap-1">
        {(Object.entries(activeSymbols) as [SymbolType, number][]).map(([sym, count]) => (
          <span
            key={sym}
            title={`Active ${SYMBOL_META[sym].label}`}
            className="w-6 h-6 rounded-full flex items-center justify-center border shadow-sm relative"
            style={{
              background: SYMBOL_META[sym].bg,
              color: SYMBOL_META[sym].color,
              borderColor: SYMBOL_META[sym].border,
            }}
          >
            <SymbolIcon symbol={sym} className="w-3 h-3" />
            {count > 1 && (
              <span className="absolute -bottom-1 -right-1 w-3.5 h-3.5 rounded-full bg-slate-700 text-white text-[8px] font-bold flex items-center justify-center border border-white">
                {count}
              </span>
            )}
          </span>
        ))}
      </div>
    </div>
  );
};
