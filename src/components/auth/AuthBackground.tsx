import React from 'react';

interface AuthBackgroundProps {
  mode?: 'auth' | 'workspace';
  theme?: 'dark' | 'light';
}

interface ParticleSpec {
  id: string;
  left: string;
  top: string;
  size: number;
  dur: string;
  delay: string;
  color: string;
  desktopOnly?: boolean;
}

const PARTICLES: ParticleSpec[] = [
  { id: 'p1', left: '8%', top: '22%', size: 4, dur: '8s', delay: '0s', color: '#38BDF8' },
  { id: 'p2', left: '19%', top: '72%', size: 3, dur: '10s', delay: '-2s', color: '#2563EB' },
  { id: 'p3', left: '28%', top: '34%', size: 5, dur: '11s', delay: '-4s', color: '#38BDF8', desktopOnly: true },
  { id: 'p4', left: '38%', top: '82%', size: 3, dur: '9s', delay: '-1s', color: '#38BDF8' },
  { id: 'p5', left: '48%', top: '16%', size: 4, dur: '12s', delay: '-5s', color: '#2563EB', desktopOnly: true },
  { id: 'p6', left: '62%', top: '66%', size: 4, dur: '9.5s', delay: '-3s', color: '#38BDF8' },
  { id: 'p7', left: '74%', top: '26%', size: 5, dur: '11.5s', delay: '-6s', color: '#2563EB', desktopOnly: true },
  { id: 'p8', left: '84%', top: '76%', size: 3, dur: '8.5s', delay: '-2.5s', color: '#38BDF8' },
  { id: 'p9', left: '91%', top: '42%', size: 4, dur: '10.5s', delay: '-4.5s', color: '#38BDF8', desktopOnly: true },
  { id: 'p10', left: '14%', top: '48%', size: 3, dur: '13s', delay: '-7s', color: '#2563EB', desktopOnly: true },
  { id: 'p11', left: '55%', top: '44%', size: 3, dur: '9.2s', delay: '-1.5s', color: '#38BDF8', desktopOnly: true },
  { id: 'p12', left: '78%', top: '54%', size: 4, dur: '12.5s', delay: '-3.5s', color: '#2563EB' },
];

/**
 * Lightweight, GPU-composited animated background featuring soft ambient gradients,
 * floating blue particles, moving light waves, and abstract D-Flow shapes.
 */
export const AuthBackground: React.FC<AuthBackgroundProps> = ({ mode = 'auth', theme = 'dark' }) => {
  const isWorkspace = mode === 'workspace';
  const isLight = theme === 'light';

  return (
    <div
      aria-hidden="true"
      className={`fixed inset-0 pointer-events-none overflow-hidden transition-colors duration-500 ${
        isLight ? 'bg-[#F1F5F9]' : 'bg-[#071426]'
      }`}
    >
      {/* Soft glowing radial gradients */}
      <div
        className={`absolute -top-32 -left-24 w-[520px] h-[520px] rounded-full transition-all duration-700 animate-df-ambient ${
          isWorkspace ? 'opacity-25 scale-90' : 'opacity-65 scale-100'
        }`}
        style={{
          background:
            'radial-gradient(circle, rgba(37, 99, 235, 0.24) 0%, rgba(13, 27, 48, 0.08) 55%, transparent 75%)',
        }}
      />
      <div
        className={`absolute -bottom-40 -right-24 w-[560px] h-[560px] rounded-full transition-all duration-700 animate-df-ambient ${
          isWorkspace ? 'opacity-20 scale-90' : 'opacity-60 scale-100'
        }`}
        style={{
          animationDelay: '-6s',
          background:
            'radial-gradient(circle, rgba(56, 189, 248, 0.18) 0%, rgba(37, 99, 235, 0.08) 50%, transparent 75%)',
        }}
      />

      {/* Abstract D-Flow curved geometry & subtle moving light waves */}
      <svg
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMid slice"
        className={`absolute inset-0 w-full h-full transition-opacity duration-700 ${
          isWorkspace ? 'opacity-25' : 'opacity-70'
        }`}
      >
        <defs>
          <linearGradient id="df-bg-wave-1" x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#2563EB" stopOpacity="0" />
            <stop offset="45%" stopColor="#2563EB" stopOpacity="0.28" />
            <stop offset="75%" stopColor="#38BDF8" stopOpacity="0.34" />
            <stop offset="100%" stopColor="#38BDF8" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="df-bg-wave-2" x1="0%" y1="50%" x2="100%" y2="50%">
            <stop offset="0%" stopColor="#38BDF8" stopOpacity="0" />
            <stop offset="50%" stopColor="#38BDF8" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#2563EB" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="df-bg-ribbon" x1="15%" y1="85%" x2="85%" y2="15%">
            <stop offset="0%" stopColor="#0D1B30" stopOpacity="0.2" />
            <stop offset="55%" stopColor="#2563EB" stopOpacity="0.14" />
            <stop offset="100%" stopColor="#38BDF8" stopOpacity="0.06" />
          </linearGradient>
        </defs>

        {/* Abstract D-inspired geometric curves */}
        <path
          d="M -60 760 L -60 140 L 280 140 C 560 140 720 295 720 450 C 720 605 560 760 280 760 Z"
          fill="none"
          stroke="url(#df-bg-ribbon)"
          strokeWidth="64"
        />

        {/* Moving luminous waves */}
        <g className="animate-df-wave">
          <path
            d="M -120 640 C 220 560, 480 680, 820 520 C 1100 390, 1280 420, 1560 310"
            fill="none"
            stroke="url(#df-bg-wave-1)"
            strokeWidth="2"
          />
          <path
            d="M -120 710 C 260 630, 520 740, 860 580 C 1140 450, 1320 480, 1560 370"
            fill="none"
            stroke="url(#df-bg-wave-2)"
            strokeWidth="1.5"
          />
          <path
            d="M -80 570 C 240 500, 490 610, 800 455 C 1070 325, 1260 355, 1540 245"
            fill="none"
            stroke="url(#df-bg-wave-2)"
            strokeWidth="1"
            strokeOpacity="0.65"
          />
        </g>
      </svg>

      {/* Floating blue particles */}
      <div className={`transition-opacity duration-700 ${isWorkspace ? 'opacity-25' : 'opacity-100'}`}>
        {PARTICLES.map((p) => (
          <span
            key={p.id}
            className={`absolute rounded-full animate-df-particle ${p.desktopOnly ? 'hidden sm:block' : ''}`}
            style={
              {
                left: p.left,
                top: p.top,
                width: `${p.size}px`,
                height: `${p.size}px`,
                backgroundColor: p.color,
                boxShadow: `0 0 ${p.size * 3}px ${p.color}`,
                '--dur': p.dur,
                '--delay': p.delay,
              } as React.CSSProperties
            }
          />
        ))}
      </div>
    </div>
  );
};
