import React from 'react';
import { LifeGoalDefinition } from '../types/game';
import { SymbolIcon } from './Icons';

interface LifeGoalCardProps {
  goal: LifeGoalDefinition;
  faceDown?: boolean;
  size?: 'sm' | 'md';
  label?: string;
  onClick?: () => void;
}

/**
 * Wide landscape (3:2) Life Goal Card — grounded Orange stationery envelope style.
 */
export const LifeGoalCard: React.FC<LifeGoalCardProps> = ({
  goal,
  faceDown = false,
  size = 'md',
  label,
  onClick,
}) => {
  const dims = size === 'sm' ? 'w-[144px] h-[96px]' : 'w-[174px] h-[116px]';

  return (
    <button
      type="button"
      onClick={onClick}
      className={`group relative perspective-1000 select-none cursor-pointer transition-transform duration-200 hover:-translate-y-1 hover:scale-[1.03] text-left ${dims}`}
    >
      <div
        className={`relative w-full h-full preserve-3d transition-transform duration-500 ${
          faceDown ? 'rotate-y-180' : ''
        }`}
      >
        {/* FRONT — Clean Cotton Stationery Postcard */}
        <div
          className="absolute inset-0 backface-hidden rounded-xl overflow-hidden shadow-md flex flex-col justify-between p-2.5 text-slate-800"
          style={{
            background: 'linear-gradient(155deg, #fffefb 0%, #f8f5f0 65%, #f2eef8 100%)',
            border: '1.5px solid #a89bc9',
          }}
        >
          <div className="flex items-center justify-between gap-1">
            <span className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.2 rounded-full bg-indigo-50 text-indigo-800 border border-indigo-200">
              {label ?? 'Life Goal'}
            </span>
            <span
              className="w-6 h-6 rounded-full flex items-center justify-center bg-slate-100 border border-slate-200 shrink-0"
              style={{ color: goal.accentColor }}
            >
              <SymbolIcon symbol={goal.badgeIcon} className="w-3.5 h-3.5" />
            </span>
          </div>

          <div className="my-auto">
            <div className="font-display font-bold text-xs leading-tight text-slate-800">
              {goal.name}
            </div>
            <div className="text-[10px] text-slate-600 mt-0.5 leading-snug">
              {goal.formulaText}
            </div>
          </div>

          <div className="h-0.5 w-full rounded-full bg-gradient-to-r from-[#7ba7d9] via-[#a89bc9] to-[#e8b584] opacity-80" />
        </div>

        {/* BACK — Grounded Horizontal 3:2 Sealed Stationery Envelope Back */}
        <div className="absolute inset-0 backface-hidden rotate-y-180 rounded-xl overflow-hidden shadow-md border-2 border-[#faf7f2] bg-[#9b8ec0]">
          <img
            src="./assets/cards/goal-card-back.webp"
            alt="Life Goal Card Back"
            className="w-full h-full object-cover"
          />
          {label && (
            <div className="absolute bottom-1.5 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-full bg-slate-800/75 border border-white/50 text-[9px] font-semibold text-white whitespace-nowrap shadow-sm">
              {label}
            </div>
          )}
        </div>
      </div>
    </button>
  );
};
