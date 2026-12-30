import { QuotientId } from '../types/game';

interface QuotientGlyphProps {
  id: QuotientId;
  className?: string;
  color?: string;
}

export function QuotientGlyph({ id, className = 'w-5 h-5', color = 'currentColor' }: QuotientGlyphProps) {
  switch (id) {
    case 'IQ':
      // Faceted diamond prism / brain geometry
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path d="M12 2.5L20 9.5L12 21.5L4 9.5L12 2.5Z" stroke={color} strokeWidth="1.75" strokeLinejoin="round" />
          <path d="M4 9.5H20M12 2.5L9 9.5L12 21.5L15 9.5L12 2.5Z" stroke={color} strokeWidth="1.3" strokeLinejoin="round" opacity="0.7" />
        </svg>
      );
    case 'AQ':
      // Mountain peak with upward arrow / resilience climb
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path d="M3 19L9.5 8L13.5 14L16.5 10L21 19H3Z" stroke={color} strokeWidth="1.75" strokeLinejoin="round" />
          <path d="M14 4.5H19V9.5" stroke={color} strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'SQ':
      // Seven-ray compass star / inner light
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="4" stroke={color} strokeWidth="1.75" />
          <path d="M12 2.5V5.5M12 18.5V21.5M2.5 12H5.5M18.5 12H21.5M5.3 5.3L7.4 7.4M16.6 16.6L18.7 18.7M18.7 5.3L16.6 7.4M7.4 16.6L5.3 18.7" stroke={color} strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
    case 'MQ':
      // Balanced scale / ethics
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path d="M12 4V20M7 20H17M5 7H19" stroke={color} strokeWidth="1.75" strokeLinecap="round" />
          <path d="M5 7L2.5 13H7.5L5 7ZM19 7L16.5 13H21.5L19 7Z" stroke={color} strokeWidth="1.5" strokeLinejoin="round" />
        </svg>
      );
    case 'EQ':
      // Overlapping harmonic circles / empathy
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <circle cx="9.25" cy="12" r="5.75" stroke={color} strokeWidth="1.75" />
          <circle cx="14.75" cy="12" r="5.75" stroke={color} strokeWidth="1.75" opacity="0.85" />
        </svg>
      );
    case 'PQ':
      // Pulse waveform / vitality & reflex
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path d="M2.5 12H6.5L9.2 5.5L13.4 18.5L16.4 10L18.2 12H21.5" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'TQ':
      // Logic circuit node / system
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <rect x="7" y="7" width="10" height="10" rx="2" stroke={color} strokeWidth="1.75" />
          <circle cx="12" cy="12" r="1.8" fill={color} />
          <path d="M12 3V7M12 17V21M3 12H7M17 12H21" stroke={color} strokeWidth="1.75" strokeLinecap="round" />
        </svg>
      );
  }
}

export function BrandHeptagonLockup() {
  return (
    <div className="flex items-center gap-4">
      <svg viewBox="0 0 64 64" className="w-14 h-14 sm:w-16 sm:h-16 shrink-0" aria-hidden="true">
        <defs>
          <linearGradient id="brassStroke" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#F0C76B" />
            <stop offset="100%" stopColor="#B88329" />
          </linearGradient>
        </defs>
        {/* Outer heptagon */}
        <polygon
          points="32,4 54,14.5 59.3,38.2 44.1,57.2 19.9,57.2 4.7,38.2 10,14.5"
          fill="rgba(23, 34, 49, 0.72)"
          stroke="url(#brassStroke)"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        {/* Inner heptagram star lines */}
        <polygon
          points="32,12 48,20.5 51.8,37.8 40.5,51.2 23.5,51.2 12.2,37.8 16,20.5"
          fill="none"
          stroke="rgba(217, 164, 65, 0.35)"
          strokeWidth="1"
        />
        <path
          d="M32 12 L40.5 51.2 L16 20.5 L51.8 37.8 L12.2 37.8 L48 20.5 L23.5 51.2 Z"
          fill="none"
          stroke="rgba(245, 242, 235, 0.25)"
          strokeWidth="0.9"
          strokeLinejoin="round"
        />
        <text
          x="32"
          y="39"
          textAnchor="middle"
          fill="#F5F2EB"
          style={{ fontFamily: 'Fraunces, Georgia, serif', fontSize: '20px', fontWeight: 700 }}
        >
          7Q
        </text>
      </svg>
      <div className="min-w-0">
        <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-semibold tracking-tight text-[#F5F2EB] leading-[1.02]">
          Tujuh Q
        </h1>
        <p className="mt-1.5 text-sm sm:text-base text-[#C4CDD8] tracking-wide">
          IQ · AQ · SQ · MQ · EQ · PQ · TQ
        </p>
      </div>
    </div>
  );
}
