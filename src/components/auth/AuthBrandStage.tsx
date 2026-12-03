import React from 'react';
import { motion } from 'motion/react';
import { DayflowHorizontalLogo, DayflowSymbol } from '../brand/DayflowLogos';

interface AuthBrandStageProps {
  activeScreen: 'login' | 'register' | 'forgot';
}

const FLOW_STEPS = [
  { time: '07:00', title: 'Morning Intent', detail: 'Align priorities before notifications begin' },
  { time: '10:00', title: 'Focused Execution', detail: 'Uninterrupted deep work blocks' },
  { time: '19:30', title: 'Daily Continuity', detail: 'Track habits and close the loop cleanly' },
];

export const AuthBrandStage: React.FC<AuthBrandStageProps> = ({ activeScreen }) => {
  return (
    <div className="hidden lg:flex flex-col justify-between p-10 xl:p-14 min-h-[640px]">
      {/* Top Approved DAYFLOW Logo */}
      <motion.div
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
      >
        <DayflowHorizontalLogo polarity="dark" size="md" animated />
      </motion.div>

      {/* Center Editorial Statement + Animated D-Flow Rhythm Illustration */}
      <div className="my-auto py-10 space-y-10 max-w-lg">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
        >
          <p className="text-xs font-medium tracking-[0.2em] uppercase text-[#38BDF8] mb-4">
            Personal Life Management
          </p>
          <h1 className="font-display text-4xl xl:text-[44px] font-semibold tracking-tight leading-[1.1] text-[#F8FAFC] text-balance">
            Organize Your Day. Shape Your Life.
          </h1>
          <p className="mt-4 text-base text-[#94A3B8] leading-relaxed">
            {activeScreen === 'login' &&
              'A calm, structured environment for your daily routines, focus sessions, and long-term habits.'}
            {activeScreen === 'register' &&
              'Build lasting daily consistency with clear time blocks and intentional habit tracking.'}
            {activeScreen === 'forgot' &&
              'Recover access to your DAYFLOW workspace and return seamlessly to your daily rhythm.'}
          </p>
        </motion.div>

        {/* Animated D-Flow Continuity Illustration */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.18, ease: [0.16, 1, 0.3, 1] }}
          className="rounded-2xl border border-white/10 bg-[#0D1B30]/75 backdrop-blur-md p-6 space-y-5"
        >
          <div className="flex items-center gap-5">
            <div className="relative w-20 h-20 rounded-xl bg-[#071426] border border-white/10 flex items-center justify-center shrink-0">
              <DayflowSymbol size={48} polarity="dark" animated />
            </div>

            <div className="flex-1 min-w-0">
              <svg viewBox="0 0 280 56" className="w-full h-14 overflow-visible" aria-hidden="true">
                <defs>
                  <linearGradient id="df-stage-line" x1="0%" y1="50%" x2="100%" y2="50%">
                    <stop offset="0%" stopColor="#2563EB" />
                    <stop offset="100%" stopColor="#38BDF8" />
                  </linearGradient>
                </defs>
                <path
                  d="M 4 42 C 62 42, 86 14, 144 14 C 198 14, 224 34, 276 16"
                  fill="none"
                  stroke="#94A3B8"
                  strokeOpacity="0.22"
                  strokeWidth="2"
                />
                <path
                  d="M 4 42 C 62 42, 86 14, 144 14 C 198 14, 224 34, 276 16"
                  fill="none"
                  stroke="url(#df-stage-line)"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  className="animate-df-dash"
                />
                <circle cx="4" cy="42" r="4" fill="#2563EB" />
                <circle cx="144" cy="14" r="4" fill="#38BDF8" />
                <circle cx="276" cy="16" r="4" fill="#F8FAFC" />
              </svg>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4 pt-4 border-t border-white/10">
            {FLOW_STEPS.map((step) => (
              <div key={step.time} className="space-y-1">
                <span className="font-mono text-xs tabular-nums text-[#38BDF8]">{step.time}</span>
                <p className="text-xs font-medium text-[#F8FAFC]">{step.title}</p>
                <p className="text-[11px] text-[#94A3B8] leading-snug">{step.detail}</p>
              </div>
            ))}
          </div>
        </motion.div>
      </div>

      {/* Quiet Footer Metadata */}
      <div className="flex items-center gap-3 text-xs text-[#94A3B8]">
        <span>Time Architecture</span>
        <span aria-hidden="true">·</span>
        <span>Habit Continuity</span>
        <span aria-hidden="true">·</span>
        <span>Personal Focus</span>
      </div>
    </div>
  );
};
