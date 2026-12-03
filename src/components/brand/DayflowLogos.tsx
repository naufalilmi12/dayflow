import React, { useId } from 'react';
import { motion } from 'motion/react';

export type BrandPolarity = 'dark' | 'light' | 'mono-white' | 'mono-black';

interface SymbolProps {
  size?: number;
  polarity?: BrandPolarity;
  animated?: boolean;
  showGrid?: boolean;
  className?: string;
}

/**
 * Reusable DAYFLOW "D-Flow" Geometric Symbol (64x64 coordinate grid).
 * Combines the structural letter D with an ascending diagonal flow channel
 * and inner continuity wave representing time, movement, and daily progress.
 */
export const DayflowSymbol: React.FC<SymbolProps> = ({
  size = 48,
  polarity = 'dark',
  animated = false,
  showGrid = false,
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const gradId = `df-flow-grad-${uid}`;

  const primaryFill =
    polarity === 'dark' || polarity === 'mono-white' ? '#F8FAFC' : polarity === 'mono-black' ? '#000000' : '#071426';

  const isMonochrome = polarity === 'mono-white' || polarity === 'mono-black';
  const secondaryFill = isMonochrome ? primaryFill : `url(#${gradId})`;
  const waveStroke = polarity === 'mono-white' ? '#FFFFFF' : polarity === 'mono-black' ? '#000000' : '#38BDF8';

  const upperArchPath =
    'M 11 39.5 V 13 A 3 3 0 0 1 14 10 H 31 A 22 22 0 0 1 50.425 21.672 A 4.5 4.5 0 0 1 42.478 25.897 A 13 13 0 0 0 31 19 H 20 V 33.8 C 17.4 35.8 14.2 37.8 11 39.5 Z';

  const lowerFlowPath =
    'M 11 45.2 C 14.2 43.5 17.4 41.5 20 39.5 V 45 H 31 A 13 13 0 0 0 43.496 35.583 A 4.5 4.5 0 0 1 52.148 38.064 A 22 22 0 0 1 31 54 H 14 A 3 3 0 0 1 11 51 V 45.2 Z';

  const innerWavePath = 'M 25.5 36.2 C 30.2 36.2 32.8 29.2 38.2 29.2';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      role="img"
      aria-label="DAYFLOW Symbol"
    >
      {!isMonochrome && (
        <defs>
          <linearGradient id={gradId} x1="11" y1="54" x2="52" y2="35" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#2563EB" />
            <stop offset="100%" stopColor="#38BDF8" />
          </linearGradient>
        </defs>
      )}

      {showGrid && (
        <g opacity="0.32" stroke={polarity === 'light' || polarity === 'mono-black' ? '#2563EB' : '#38BDF8'} strokeWidth="0.5">
          <rect x="8" y="8" width="48" height="48" strokeDasharray="2 2" />
          <line x1="32" y1="4" x2="32" y2="60" strokeDasharray="1.5 1.5" />
          <line x1="4" y1="32" x2="60" y2="32" strokeDasharray="1.5 1.5" />
          <circle cx="31" cy="32" r="22" strokeDasharray="2 2" />
          <circle cx="31" cy="32" r="13" strokeDasharray="2 2" />
          <line x1="11" y1="4" x2="11" y2="60" />
          <line x1="20" y1="4" x2="20" y2="60" />
          <line x1="8" y1="44" x2="56" y2="23" stroke="#38BDF8" strokeDasharray="2 1" />
        </g>
      )}

      {animated ? (
        <>
          <motion.path
            d={upperArchPath}
            fill={primaryFill}
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          />
          <motion.path
            d={lowerFlowPath}
            fill={secondaryFill}
            initial={{ opacity: 0, x: -5 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
          />
          <motion.path
            d={innerWavePath}
            stroke={waveStroke}
            strokeWidth="5.6"
            strokeLinecap="round"
            initial={{ pathLength: 0, opacity: 0 }}
            animate={{ pathLength: 1, opacity: 1 }}
            transition={{ duration: 0.6, delay: 0.25, ease: [0.16, 1, 0.3, 1] }}
          />
        </>
      ) : (
        <>
          <path d={upperArchPath} fill={primaryFill} />
          <path d={lowerFlowPath} fill={secondaryFill} />
          <path d={innerWavePath} stroke={waveStroke} strokeWidth="5.6" strokeLinecap="round" />
        </>
      )}
    </svg>
  );
};

interface WordmarkProps {
  height?: number;
  polarity?: BrandPolarity;
  className?: string;
}

/**
 * Custom Geometric Vector SVG Wordmark for DAYFLOW.
 * Built strictly from pure SVG <path> glyph geometry with optical kerning.
 */
export const DayflowWordmark: React.FC<WordmarkProps> = ({
  height = 20,
  polarity = 'dark',
  className = '',
}) => {
  const fill =
    polarity === 'dark' || polarity === 'mono-white'
      ? '#F8FAFC'
      : polarity === 'mono-black'
        ? '#000000'
        : '#071426';

  const width = Math.round((height / 28) * 191);

  return (
    <svg
      width={width}
      height={height}
      viewBox="0 0 191 28"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      role="img"
      aria-label="DAYFLOW"
    >
      {/* D */}
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M 2 3 H 11 A 11 11 0 0 1 11 25 H 2 V 3 Z M 5.5 6.5 V 21.5 H 11 A 7.5 7.5 0 0 0 11 6.5 H 5.5 Z"
        fill={fill}
      />
      {/* A */}
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M 37.2 3 H 40.8 L 50 25 H 46.1 L 43.8 19.5 H 34.2 L 31.9 25 H 28 L 37.2 3 Z M 39 7.8 L 35.5 16.2 H 42.5 L 39 7.8 Z"
        fill={fill}
      />
      {/* Y */}
      <path
        d="M 53 3 H 57.1 L 63.5 13.6 L 69.9 3 H 74 L 65.3 16.8 V 25 H 61.7 V 16.8 L 53 3 Z"
        fill={fill}
      />
      {/* F */}
      <path
        d="M 81 3 H 98 V 6.5 H 84.6 V 12.6 H 95.5 V 16 H 84.6 V 25 H 81 V 3 Z"
        fill={fill}
      />
      {/* L */}
      <path
        d="M 105 3 H 108.6 V 21.5 H 121 V 25 H 105 V 3 Z"
        fill={fill}
      />
      {/* O */}
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M 138.5 2.8 A 11.5 11.2 0 1 0 138.5 25.2 A 11.5 11.2 0 1 0 138.5 2.8 Z M 138.5 6.3 A 7.9 7.7 0 1 1 138.5 21.7 A 7.9 7.7 0 1 1 138.5 6.3 Z"
        fill={fill}
      />
      {/* W */}
      <path
        d="M 158 3 H 161.8 L 166.3 19.6 L 171.6 3 H 175.4 L 180.7 19.6 L 185.2 3 H 189 L 182.7 25 H 178.7 L 173.5 9.2 L 168.3 25 H 164.3 L 158 3 Z"
        fill={fill}
      />
    </svg>
  );
};

interface LockupProps {
  polarity?: BrandPolarity;
  size?: 'sm' | 'md' | 'lg';
  showTagline?: boolean;
  animated?: boolean;
  showGrid?: boolean;
  className?: string;
}

/**
 * Primary Logo Lockup: Centered Symbol + DAYFLOW Wordmark + optional tagline.
 */
export const DayflowPrimaryLogo: React.FC<LockupProps> = ({
  polarity = 'dark',
  size = 'md',
  showTagline = false,
  animated = false,
  showGrid = false,
  className = '',
}) => {
  const symbolSizes = { sm: 44, md: 64, lg: 84 };
  const wordmarkHeights = { sm: 16, md: 22, lg: 28 };
  const taglineColor =
    polarity === 'dark' || polarity === 'mono-white'
      ? 'text-[#94A3B8]'
      : polarity === 'mono-black'
        ? 'text-neutral-600'
        : 'text-slate-600';

  return (
    <div className={`inline-flex flex-col items-center gap-4 ${className}`}>
      <DayflowSymbol
        size={symbolSizes[size]}
        polarity={polarity}
        animated={animated}
        showGrid={showGrid}
      />
      <div className="flex flex-col items-center gap-2">
        <DayflowWordmark height={wordmarkHeights[size]} polarity={polarity} />
        {showTagline && (
          <span className={`text-[10px] sm:text-[11px] font-medium tracking-[0.24em] uppercase whitespace-nowrap ${taglineColor}`}>
            ORGANIZE YOUR DAY. SHAPE YOUR LIFE.
          </span>
        )}
      </div>
    </div>
  );
};

/**
 * Horizontal Logo Lockup: Symbol on the left, DAYFLOW wordmark on the right.
 */
export const DayflowHorizontalLogo: React.FC<{
  polarity?: BrandPolarity;
  size?: 'sm' | 'md' | 'lg';
  animated?: boolean;
  className?: string;
}> = ({ polarity = 'dark', size = 'md', animated = false, className = '' }) => {
  const dims = {
    sm: { symbol: 28, wordmark: 15, gap: 'gap-2.5' },
    md: { symbol: 36, wordmark: 19, gap: 'gap-3.5' },
    lg: { symbol: 48, wordmark: 24, gap: 'gap-4' },
  }[size];

  return (
    <div className={`inline-flex items-center ${dims.gap} shrink-0 ${className}`}>
      <DayflowSymbol size={dims.symbol} polarity={polarity} animated={animated} />
      <DayflowWordmark height={dims.wordmark} polarity={polarity} />
    </div>
  );
};

/**
 * Square 1:1 Rounded Application Icon (iOS / Android / Desktop Dock).
 * Crisp down to 32px.
 */
export const DayflowAppIcon: React.FC<{
  size?: number;
  className?: string;
}> = ({ size = 96, className = '' }) => {
  const uid = useId().replace(/:/g, '');
  const bgId = `df-icon-bg-${uid}`;
  const flowId = `df-icon-flow-${uid}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 128 128"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      role="img"
      aria-label="DAYFLOW Application Icon"
    >
      <defs>
        <linearGradient id={bgId} x1="16" y1="8" x2="112" y2="120" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#0D1B30" />
          <stop offset="100%" stopColor="#071426" />
        </linearGradient>
        <linearGradient id={flowId} x1="22" y1="108" x2="104" y2="70" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#2563EB" />
          <stop offset="100%" stopColor="#38BDF8" />
        </linearGradient>
      </defs>

      <rect x="2" y="2" width="124" height="124" rx="28" fill={`url(#${bgId})`} />
      <rect x="2.75" y="2.75" width="122.5" height="122.5" rx="27.25" stroke="#38BDF8" strokeOpacity="0.16" strokeWidth="1.5" />

      <g transform="translate(24, 24) scale(1.25)">
        <path
          d="M 11 39.5 V 13 A 3 3 0 0 1 14 10 H 31 A 22 22 0 0 1 50.425 21.672 A 4.5 4.5 0 0 1 42.478 25.897 A 13 13 0 0 0 31 19 H 20 V 33.8 C 17.4 35.8 14.2 37.8 11 39.5 Z"
          fill="#F8FAFC"
        />
        <path
          d="M 11 45.2 C 14.2 43.5 17.4 41.5 20 39.5 V 45 H 31 A 13 13 0 0 0 43.496 35.583 A 4.5 4.5 0 0 1 52.148 38.064 A 22 22 0 0 1 31 54 H 14 A 3 3 0 0 1 11 51 V 45.2 Z"
          fill={`url(#${flowId})`}
        />
        <path
          d="M 25.5 36.2 C 30.2 36.2 32.8 29.2 38.2 29.2"
          stroke="#38BDF8"
          strokeWidth="5.6"
          strokeLinecap="round"
        />
      </g>
    </svg>
  );
};

/**
 * Simplified 32x32 Browser Favicon SVG component.
 */
export const DayflowFavicon: React.FC<{
  size?: number;
  withFrame?: boolean;
  className?: string;
}> = ({ size = 32, withFrame = true, className = '' }) => {
  const uid = useId().replace(/:/g, '');
  const flowId = `df-fav-grad-${uid}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      role="img"
      aria-label="DAYFLOW Favicon"
    >
      <defs>
        <linearGradient id={flowId} x1="6" y1="27" x2="27" y2="17" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#2563EB" />
          <stop offset="100%" stopColor="#38BDF8" />
        </linearGradient>
      </defs>
      {withFrame && <rect width="32" height="32" rx="7.5" fill="#071426" />}
      <path
        d="M7 19.6V7.5A1.5 1.5 0 0 1 8.5 6H15.5A10 10 0 0 1 25.25 13.65A2.25 2.25 0 0 1 20.9 14.8A5.5 5.5 0 0 0 15.5 10.5H11.5V17.4C10 18.2 8.5 18.9 7 19.6Z"
        fill={withFrame ? '#F8FAFC' : '#071426'}
      />
      <path
        d="M7 22.8C8.6 22.1 10.1 21.3 11.5 20.5V21.5H15.5A5.5 5.5 0 0 0 20.68 18.02A2.25 2.25 0 0 1 24.92 19.55A10 10 0 0 1 15.5 26H8.5A1.5 1.5 0 0 1 7 24.5V22.8Z"
        fill={`url(#${flowId})`}
      />
    </svg>
  );
};
