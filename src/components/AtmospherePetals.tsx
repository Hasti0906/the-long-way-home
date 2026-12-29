import React from 'react';

const PETALS = [
  { left: '5%', size: 15, delay: '0s', duration: '15s', color: 'rgba(233, 213, 255, 0.72)' },
  { left: '16%', size: 12, delay: '3.2s', duration: '19s', color: 'rgba(191, 219, 254, 0.68)' },
  { left: '29%', size: 16, delay: '1.5s', duration: '17s', color: 'rgba(216, 180, 254, 0.7)' },
  { left: '44%', size: 11, delay: '6.5s', duration: '21s', color: 'rgba(254, 240, 138, 0.62)' },
  { left: '58%', size: 14, delay: '2.2s', duration: '16s', color: 'rgba(233, 213, 255, 0.72)' },
  { left: '72%', size: 13, delay: '5.4s', duration: '18s', color: 'rgba(251, 207, 232, 0.62)' },
  { left: '84%', size: 15, delay: '0.8s', duration: '15.5s', color: 'rgba(196, 181, 253, 0.72)' },
  { left: '93%', size: 12, delay: '4.6s', duration: '20s', color: 'rgba(191, 219, 254, 0.64)' },
];

/**
 * Floating translucent wisteria petals drifting ABOVE the tabletop (z-40, pointer-events-none)
 * so they are clearly visible and atmospheric without ever blocking clicks.
 */
export const AtmospherePetals: React.FC<{ enabled: boolean }> = ({ enabled }) => {
  if (!enabled) return null;

  return (
    <div className="fixed inset-0 pointer-events-none overflow-hidden z-40" aria-hidden="true">
      {PETALS.map((p, idx) => (
        <span
          key={idx}
          className="petal"
          style={{
            left: p.left,
            width: `${p.size}px`,
            height: `${p.size * 0.68}px`,
            background: p.color,
            animationDelay: p.delay,
            animationDuration: p.duration,
            boxShadow: '0 0 10px rgba(233, 213, 255, 0.55)',
          }}
        />
      ))}
    </div>
  );
};
