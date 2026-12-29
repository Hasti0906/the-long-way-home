import React from 'react';
import { CardCategory, SymbolType } from '../types/game';

interface IconProps {
  className?: string;
}

export const SYMBOL_META: Record<
  SymbolType,
  { label: string; color: string; bg: string; border: string }
> = {
  HEALTH: {
    label: 'Health',
    color: '#0D9488',
    bg: '#F0FDFA',
    border: '#5EEAD4',
  },
  KNOWLEDGE: {
    label: 'Knowledge',
    color: '#2563EB',
    bg: '#EFF6FF',
    border: '#93C5FD',
  },
  RELATIONSHIP: {
    label: 'Bond',
    color: '#9333EA',
    bg: '#FAF5FF',
    border: '#D8B4FE',
  },
  MONEY: {
    label: 'Money',
    color: '#4F46E5',
    bg: '#EEF2FF',
    border: '#A5B4FC',
  },
  GOOD_LUCK: {
    label: 'Good Luck',
    color: '#D97706',
    bg: '#FFFBEB',
    border: '#FCD34D',
  },
  BAD_LUCK: {
    label: 'Bad Luck',
    color: '#FB7185',
    bg: '#3B0764',
    border: '#F43F5E',
  },
};

export const CATEGORY_META: Record<
  CardCategory,
  {
    label: string;
    accent: string;
    softBg: string;
    border: string;
    badgeBg: string;
    placeholderGrad: string;
  }
> = {
  HEALTH: {
    label: 'Health',
    accent: '#0F766E',
    softBg: '#F0FDFA',
    border: '#2DD4BF',
    badgeBg: '#14B8A6',
    placeholderGrad: 'linear-gradient(135deg, rgba(45,212,191,0.35), rgba(96,165,250,0.35))',
  },
  KNOWLEDGE: {
    label: 'Knowledge',
    accent: '#1D4ED8',
    softBg: '#EFF6FF',
    border: '#60A5FA',
    badgeBg: '#3B82F6',
    placeholderGrad: 'linear-gradient(135deg, rgba(59,130,246,0.35), rgba(167,139,250,0.35))',
  },
  RELATIONSHIP: {
    label: 'Bond',
    accent: '#7E22CE',
    softBg: '#FAF5FF',
    border: '#C084FC',
    badgeBg: '#A855F7',
    placeholderGrad: 'linear-gradient(135deg, rgba(168,85,247,0.35), rgba(244,114,182,0.3))',
  },
  WORK: {
    label: 'Work',
    accent: '#4338CA',
    softBg: '#EEF2FF',
    border: '#818CF8',
    badgeBg: '#6366F1',
    placeholderGrad: 'linear-gradient(135deg, rgba(99,102,241,0.38), rgba(59,130,246,0.32))',
  },
  POSSESSION: {
    label: 'Keepsake',
    accent: '#B45309',
    softBg: '#FFFBEB',
    border: '#F5B759',
    badgeBg: '#E59A2E',
    placeholderGrad: 'linear-gradient(135deg, rgba(245,183,89,0.38), rgba(167,139,250,0.3))',
  },
  EVENT: {
    label: 'Event',
    accent: '#BE185D',
    softBg: '#FDF2F8',
    border: '#F472B6',
    badgeBg: '#EC4899',
    placeholderGrad: 'linear-gradient(135deg, rgba(244,114,182,0.38), rgba(167,139,250,0.34))',
  },
};

export const SymbolIcon: React.FC<{ symbol: SymbolType | 'STAR'; className?: string }> = ({
  symbol,
  className = 'w-4 h-4',
}) => {
  switch (symbol) {
    case 'HEALTH':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className}>
          <path
            d="M12 20.5s-7.2-4.6-9-8.8C1.6 8.3 3.8 5 7.2 5c1.9 0 3.6 1 4.8 2.6C13.2 6 14.9 5 16.8 5c3.4 0 5.6 3.3 4.2 6.7-1.8 4.2-9 8.8-9 8.8Z"
            fill="currentColor"
            fillOpacity="0.18"
          />
          <path d="M9.5 12h5M12 9.5v5" strokeLinecap="round" />
        </svg>
      );
    case 'KNOWLEDGE':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className}>
          <path
            d="M4 5.5A2.5 2.5 0 0 1 6.5 3H12v17H6.5A2.5 2.5 0 0 0 4 22V5.5Z"
            fill="currentColor"
            fillOpacity="0.16"
          />
          <path
            d="M20 5.5A2.5 2.5 0 0 0 17.5 3H12v17h5.5a2.5 2.5 0 0 1 2.5 2V5.5Z"
            fill="currentColor"
            fillOpacity="0.1"
          />
          <path d="M12 3v17" strokeLinecap="round" />
        </svg>
      );
    case 'RELATIONSHIP':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className}>
          <circle cx="9" cy="8.5" r="3" fill="currentColor" fillOpacity="0.18" />
          <circle cx="16.5" cy="9.5" r="2.4" fill="currentColor" fillOpacity="0.14" />
          <path d="M3.5 19c.8-3 3-4.5 5.5-4.5s4.7 1.5 5.5 4.5" strokeLinecap="round" />
          <path d="M14.5 15.2c1.8.2 3.6 1.4 4.3 3.8" strokeLinecap="round" />
        </svg>
      );
    case 'MONEY':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className}>
          <circle cx="12" cy="12" r="8.5" fill="currentColor" fillOpacity="0.16" />
          <path
            d="M12 6.8v10.4M14.8 9.4c0-1.2-1.2-2-2.8-2s-2.8.8-2.8 2c0 1.3 1.1 1.8 2.8 2.2 1.7.4 2.8.9 2.8 2.3 0 1.3-1.2 2.1-2.8 2.1s-2.8-.8-2.8-2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'GOOD_LUCK':
    case 'STAR':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" className={className}>
          <path
            d="M12 2.8 14.3 8.6l6.2.5-4.7 4 1.5 6.1L12 16l-5.3 3.2 1.5-6.1-4.7-4 6.2-.5L12 2.8Z"
            fill="currentColor"
            fillOpacity="0.24"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'BAD_LUCK':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className}>
          <path
            d="M6.5 15.5h10.8a3.7 3.7 0 0 0 .5-7.3A5.3 5.3 0 0 0 7.6 6.8 4 4 0 0 0 6.5 15.5Z"
            fill="currentColor"
            fillOpacity="0.2"
          />
          <path d="m12.8 13-2.3 4h2.5l-1.8 4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
  }
};

export const CategoryIcon: React.FC<{ category: CardCategory; className?: string }> = ({
  category,
  className = 'w-4 h-4',
}) => {
  switch (category) {
    case 'HEALTH':
      return <SymbolIcon symbol="HEALTH" className={className} />;
    case 'KNOWLEDGE':
      return <SymbolIcon symbol="KNOWLEDGE" className={className} />;
    case 'RELATIONSHIP':
      return <SymbolIcon symbol="RELATIONSHIP" className={className} />;
    case 'WORK':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className}>
          <rect x="3.5" y="7" width="17" height="12.5" rx="2.5" fill="currentColor" fillOpacity="0.16" />
          <path d="M9 7V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5V7M3.5 12h17" />
        </svg>
      );
    case 'POSSESSION':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className}>
          <path
            d="M4 17h16l-1.5-9-4 3.5L12 6l-2.5 5.5-4-3.5L4 17Z"
            fill="currentColor"
            fillOpacity="0.22"
            strokeLinejoin="round"
          />
          <path d="M5 20h14" strokeLinecap="round" />
        </svg>
      );
    case 'EVENT':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" className={className}>
          <path
            d="M12 3c1.6 3 4.2 4.6 7.5 4.8-2.2 2.4-2.8 5.2-1.7 8.4-3-1-5.8-.5-8.4 1.8.2-3.2-.8-5.9-3.9-7.8 3.2-.5 5.4-2.7 6.5-7.2Z"
            fill="currentColor"
            fillOpacity="0.22"
            strokeLinejoin="round"
          />
        </svg>
      );
  }
};

export const BicycleIcon: React.FC<IconProps> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" className={className}>
    <circle cx="6.2" cy="16.2" r="3.5" />
    <circle cx="17.8" cy="16.2" r="3.5" />
    <path d="M6.2 16.2 10.5 9.5h4.2l3.1 6.7M10.5 9.5l1.5 6.7h-5.8M9 7.5h3M14.5 7.5h2.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const SoundIcon: React.FC<{ muted: boolean; className?: string }> = ({
  muted,
  className = 'w-4 h-4',
}) =>
  muted ? (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className}>
      <path d="M11 5 6 9H3v6h3l5 4V5Z" />
      <path d="m22 9-6 6M16 9l6 6" strokeLinecap="round" />
    </svg>
  ) : (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className}>
      <path d="M11 5 6 9H3v6h3l5 4V5Z" fill="currentColor" fillOpacity="0.16" />
      <path d="M15.5 8.5a5 5 0 0 1 0 7M18.8 5.8a9 9 0 0 1 0 12.4" strokeLinecap="round" />
    </svg>
  );
