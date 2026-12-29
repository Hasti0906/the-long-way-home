import React, { useState } from 'react';
import { CardDefinition } from '../types/game';
import { CVCard } from './CVCard';
import { CATEGORY_META } from './Icons';
import { sfx } from '../utils/sfx';

interface CardInspectModalProps {
  card: CardDefinition | null;
  onClose: () => void;
}

export const CardInspectModal: React.FC<CardInspectModalProps> = ({ card, onClose }) => {
  const [showBack, setShowBack] = useState(false);

  if (!card) return null;
  const meta = CATEGORY_META[card.category];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="max-w-lg w-full rounded-3xl bg-gradient-to-br from-[#fffefb] via-[#f7f4ee] to-[#f0edf7] border-2 border-[#a89bc9] shadow-2xl p-6 text-slate-800 flex flex-col sm:flex-row items-center gap-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="shrink-0 flex flex-col items-center gap-3">
          <CVCard
            card={card}
            size="lg"
            faceDown={showBack}
            onClick={() => {
              sfx.playCardFlip();
              setShowBack((prev) => !prev);
            }}
          />
          <button
            onClick={() => {
              sfx.playCardFlip();
              setShowBack((prev) => !prev);
            }}
            className="text-xs px-3 py-1 rounded-full bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-indigo-800 font-medium transition cursor-pointer"
          >
            {showBack ? 'Flip to Front' : 'Flip to Card Back'}
          </button>
        </div>

        <div className="flex-1 min-w-0 space-y-3 text-left">
          <div>
            <span
              className="inline-block px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider text-white mb-1"
              style={{ background: meta.badgeBg }}
            >
              {meta.label} · {card.age.replace('_', ' ')}
            </span>
            <h3 className="font-display text-xl font-bold leading-snug text-slate-800">{card.name}</h3>
          </div>

          <p className="text-sm text-slate-600 italic leading-relaxed border-l-2 border-[#7ba7d9] pl-3">
            “{card.flavor}”
          </p>

          <div className="rounded-xl bg-white/80 border border-slate-200 p-3 space-y-1 text-xs">
            <div className="text-slate-500 font-semibold">Effect</div>
            <div className="text-slate-800 font-medium">{card.abilityText}</div>
            <div className="text-slate-500 pt-1">
              Placement:{' '}
              <span className="text-indigo-700 font-semibold">
                {card.stackRule === 'TOP_OR_TUCK'
                  ? 'Place on Top OR Tuck Underneath'
                  : card.stackRule === 'MUST_TOP'
                  ? 'Must Place on Top'
                  : 'Single-Use Event Card'}
              </span>
            </div>
          </div>

          <div className="rounded-xl bg-indigo-50/70 border border-indigo-200/70 p-2.5 text-[11px] text-slate-600">
            <span className="font-semibold text-indigo-800">Custom Art File:</span>{' '}
            <code className="px-1 py-0.5 rounded bg-white text-indigo-700 border border-indigo-100">
              public/assets/cards/{card.id}.png
            </code>
          </div>

          <div className="flex justify-end pt-1">
            <button
              onClick={onClose}
              className="px-4 py-1.5 rounded-xl bg-[#5B87BD] hover:bg-[#4e78ad] text-white text-xs font-bold shadow-sm transition cursor-pointer"
            >
              Back to Table
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
