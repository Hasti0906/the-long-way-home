import React, { useEffect, useState } from 'react';
import { CardDefinition, SymbolType } from '../types/game';
import { BicycleIcon, CATEGORY_META, CategoryIcon, SYMBOL_META, SymbolIcon } from './Icons';

interface CVCardProps {
  card: CardDefinition;
  faceDown?: boolean;
  size?: 'sm' | 'md' | 'lg';
  affordable?: boolean;
  tiltDeg?: number;
  onClick?: () => void;
}

const SIZE_CLASSES = {
  sm: 'w-[116px] h-[164px]',
  md: 'w-[136px] h-[192px]',
  lg: 'w-[174px] h-[248px]',
};

const ART_EXTENSIONS = ['.webp', '.jpeg', '.png', '.jpg'] as const;

export const CVCard: React.FC<CVCardProps> = ({
  card,
  faceDown = false,
  size = 'md',
  affordable = false,
  tiltDeg = 0,
  onClick,
}) => {
  const [extIdx, setExtIdx] = useState(0);
  useEffect(() => {
    setExtIdx(0);
  }, [card.id]);
  const artFailed = extIdx >= ART_EXTENSIONS.length;
  const meta = CATEGORY_META[card.category];

  const costSymbols: SymbolType[] = [];
  (Object.entries(card.cost) as [SymbolType, number][]).forEach(([sym, count]) => {
    for (let i = 0; i < count; i++) costSymbols.push(sym);
  });

  const passiveSymbols: { symbol: SymbolType; count: number }[] = (
    Object.entries(card.passiveSymbols ?? {}) as [SymbolType, number][]
  ).map(([symbol, count]) => ({ symbol, count }));

  const isSmall = size === 'sm';

  return (
    <div
      onClick={onClick}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onClick?.();
        }
      }}
      style={{ transform: `rotate(${tiltDeg}deg)` }}
      className={`group relative perspective-1000 select-none cursor-pointer transition-all duration-200 hover:!rotate-0 hover:-translate-y-2 hover:scale-[1.04] hover:z-30 ${SIZE_CLASSES[size]}`}
    >
      {/* Subtle luminous halo when card is currently affordable */}
      {affordable && !faceDown && (
        <div className="absolute -inset-1 rounded-[16px] bg-gradient-to-tr from-sky-300/75 via-purple-300/60 to-amber-300/85 blur-[4px] opacity-90 group-hover:opacity-100 transition pointer-events-none" />
      )}

      <div
        className={`relative w-full h-full preserve-3d transition-transform duration-500 ${
          faceDown ? 'rotate-y-180' : ''
        }`}
      >
        {/* CARD FRONT */}
        <div
          className="absolute inset-0 backface-hidden rounded-xl card-paper shadow-card group-hover:shadow-cardHover flex flex-col overflow-hidden text-ink"
          style={{ border: `2px solid ${meta.border}` }}
        >
          {/* Category color band */}
          <div className="h-1 w-full shrink-0" style={{ background: meta.badgeBg }} />

          {/* Header: Card Name + Cost Pips */}
          <div className="px-2 pt-1 pb-0.5 flex items-center justify-between gap-1">
            <span
              className={`font-display font-bold leading-tight truncate text-ink ${
                isSmall ? 'text-[10.5px]' : 'text-[11.5px]'
              }`}
            >
              {card.name}
            </span>

            {costSymbols.length > 0 ? (
              <div className="flex items-center gap-0.5 shrink-0">
                {costSymbols.map((sym, idx) => (
                  <span
                    key={`${sym}-${idx}`}
                    title={`Cost: ${SYMBOL_META[sym].label}`}
                    className={`${
                      isSmall ? 'w-4 h-4' : 'w-[18px] h-[18px]'
                    } rounded flex items-center justify-center border`}
                    style={{
                      background: SYMBOL_META[sym].bg,
                      color: SYMBOL_META[sym].color,
                      borderColor: SYMBOL_META[sym].border,
                    }}
                  >
                    <SymbolIcon symbol={sym} className="w-2.5 h-2.5" />
                  </span>
                ))}
              </div>
            ) : (
              <span className="text-[9px] font-bold px-1 py-0.2 rounded bg-amber-100 text-amber-800 border border-amber-200 shrink-0">
                Free
              </span>
            )}
          </div>

          {/* Illustration Window (auto-loads .png/.jpeg/.jpg/.webp, falls back cleanly to card-back placeholder) */}
          <div className="mx-1.5 relative rounded-lg overflow-hidden border border-indigo-200/80 flex-1 min-h-0">
            {!artFailed ? (
              <img
                src={`./assets/cards/${card.id}${ART_EXTENSIONS[extIdx]}`}
                alt={card.name}
                onError={() => setExtIdx((i) => i + 1)}
                className={`w-full h-full object-cover ${size === 'lg' ? '' : 'scale-[1.15]'}`}
              />
            ) : (
              <div className="relative w-full h-full">
                <img
                  src="./assets/cards/card-back.webp"
                  alt=""
                  className="w-full h-full object-cover opacity-70 scale-105"
                />
                <div
                  className="absolute inset-0 flex items-center justify-center backdrop-blur-[1px]"
                  style={{ background: meta.placeholderGrad }}
                >
                  <div
                    className={`${
                      isSmall ? 'w-7 h-7' : 'w-8 h-8'
                    } rounded-full bg-white/85 shadow flex items-center justify-center border`}
                    style={{ color: meta.accent, borderColor: meta.border }}
                  >
                    {card.isStartPlayerCard ? (
                      <BicycleIcon className="w-4 h-4" />
                    ) : (
                      <CategoryIcon category={card.category} className="w-4 h-4" />
                    )}
                  </div>
                </div>
              </div>
            )}

            {typeof card.staticVP === 'number' && card.staticVP > 0 && (
              <div className="absolute top-1 right-1 px-1.5 py-0.2 rounded-full bg-amber-400 text-amber-950 text-[9.5px] font-bold shadow border border-amber-100">
                ★ {card.staticVP}
              </div>
            )}
          </div>

          {/* Ability & Passive Symbol Strip */}
          <div
            className="mx-1.5 my-1 px-1.5 py-1 rounded-md border"
            style={{ background: meta.softBg, borderColor: `${meta.border}75` }}
          >
            {passiveSymbols.length > 0 && (
              <div className="flex flex-wrap items-center gap-0.5 mb-0.5">
                {passiveSymbols.map(({ symbol, count }) => (
                  <span
                    key={symbol}
                    className="inline-flex items-center gap-0.5 px-1 py-0.2 rounded text-[9px] font-bold border"
                    style={{
                      background: SYMBOL_META[symbol].bg,
                      color: SYMBOL_META[symbol].color,
                      borderColor: SYMBOL_META[symbol].border,
                    }}
                  >
                    +{count}
                    <SymbolIcon symbol={symbol} className="w-2.5 h-2.5" />
                  </span>
                ))}
              </div>
            )}
            <p
              className={`leading-tight font-medium text-indigo-950/90 line-clamp-2 ${
                isSmall ? 'text-[9px]' : 'text-[9.5px]'
              }`}
            >
              {card.abilityText}
            </p>
          </div>
        </div>

        {/* CARD BACK */}
        <div className="absolute inset-0 backface-hidden rotate-y-180 rounded-xl overflow-hidden shadow-card border-2 border-[#faf7f2] bg-[#faf7f2]">
          <img
            src="./assets/cards/card-back.webp"
            alt="My CV Card Back"
            className="w-full h-full object-cover"
          />
        </div>
      </div>
    </div>
  );
};

interface CVCardStackProps {
  cards: CardDefinition[];
  category: 'HEALTH' | 'KNOWLEDGE' | 'RELATIONSHIP' | 'WORK' | 'POSSESSION';
  tiltDeg?: number;
  onInspect: (card: CardDefinition) => void;
}

export const CVCardStack: React.FC<CVCardStackProps> = ({
  cards,
  category,
  tiltDeg = 0,
  onInspect,
}) => {
  const meta = CATEGORY_META[category];
  const count = cards.length;
  const topCard = cards[cards.length - 1];
  const stackScore =
    category === 'POSSESSION'
      ? cards.reduce((acc, c) => acc + (c.staticVP ?? 0), 0)
      : category === 'WORK'
      ? 0
      : (count * (count + 1)) / 2;

  return (
    <div className="flex flex-col items-center">
      {/* Physical Overlapping Card Stack on the Felt */}
      <div className="relative" style={{ paddingTop: `${Math.max(0, count - 1) * 14}px` }}>
        {cards.slice(0, -1).map((buried, idx) => (
          <div
            key={buried.id}
            onClick={() => onInspect(buried)}
            title={`Tucked under stack: ${buried.name}`}
            className="absolute left-0 right-0 h-8 rounded-t-xl card-paper border-2 cursor-pointer transition hover:-translate-y-1 px-2 pt-0.5 flex items-start justify-between text-[9px] font-semibold text-indigo-950/75 shadow"
            style={{
              top: `${idx * 14}px`,
              borderColor: meta.border,
              zIndex: idx,
              transform: `rotate(${tiltDeg * 0.6}deg)`,
            }}
          >
            <span className="truncate">{buried.name}</span>
          </div>
        ))}

        <div className="relative z-10">
          {topCard ? (
            <CVCard card={topCard} size="sm" tiltDeg={tiltDeg} onClick={() => onInspect(topCard)} />
          ) : (
            <div className="w-[116px] h-[164px] rounded-xl border border-dashed border-white/25 bg-black/10 flex flex-col items-center justify-center text-[10px] text-blue-100/50">
              <CategoryIcon category={category} className="w-5 h-5 mb-1 opacity-60" />
              <span>{meta.label}</span>
            </div>
          )}
        </div>
      </div>

      {/* Clean Stationery Score Pill underneath the stack */}
      <div className="mt-1.5 flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#faf7f2]/90 border border-slate-300/80 text-[10px] shadow-sm">
        <span style={{ color: meta.accent }}>
          <CategoryIcon category={category} className="w-3 h-3" />
        </span>
        <span className="font-semibold text-slate-700">{meta.label}</span>
        <span className="text-slate-500">×{count}</span>
        {stackScore > 0 && (
          <span className="text-indigo-700 font-bold">· {stackScore}</span>
        )}
      </div>
    </div>
  );
};
