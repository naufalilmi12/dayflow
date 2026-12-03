import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { HardDrive, Laptop } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { DayflowHorizontalLogo } from '../brand/DayflowLogos';
import { AuthBrandStage } from './AuthBrandStage';
import { ForgotPasswordForm } from './ForgotPasswordForm';
import { LoginForm } from './LoginForm';
import { RegisterForm } from './RegisterForm';

export type AuthViewMode = 'login' | 'register' | 'forgot';

interface AuthExperienceProps {
  onOpenBrandKit: () => void;
}

export const AuthExperience: React.FC<AuthExperienceProps> = ({ onOpenBrandKit }) => {
  const { modeLabel, enterLocalWorkspace } = useAuth();
  const [mode, setMode] = useState<AuthViewMode>('login');

  return (
    <motion.div
      key="auth-experience"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.985, filter: 'blur(4px)' }}
      transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
      className="relative z-10 min-h-screen w-full overflow-x-hidden flex flex-col justify-center py-8 px-4 sm:px-6 lg:px-8"
    >
      <div className="max-w-6xl w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
        {/* Desktop Left Column: DAYFLOW Branding & Animated Illustration */}
        <div className="lg:col-span-7">
          <AuthBrandStage activeScreen={mode} />
        </div>

        {/* Right Column (Desktop) / Centered Single Column (Mobile) */}
        <div className="lg:col-span-5 w-full max-w-md mx-auto">
          {/* Compact Mobile Branding Header */}
          <div className="lg:hidden flex flex-col items-center text-center mb-7">
            <DayflowHorizontalLogo polarity="dark" size="sm" animated />
            <p className="mt-2.5 text-[11px] tracking-[0.2em] uppercase text-[#94A3B8]">
              Organize Your Day. Shape Your Life.
            </p>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
            className="rounded-2xl border border-white/10 bg-[#0D1B30]/90 backdrop-blur-xl p-6 sm:p-8 shadow-2xl shadow-black/40"
          >
            {/* Compact Desktop Card Header Lockup */}
            <div className="hidden lg:flex items-center justify-between pb-6 mb-6 border-b border-white/10">
              <DayflowHorizontalLogo polarity="dark" size="sm" />
              <span className="text-[11px] font-medium text-[#94A3B8]">{modeLabel}</span>
            </div>

            <AnimatePresence mode="wait">
              {mode === 'login' && (
                <motion.div
                  key="login"
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 10 }}
                  transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                >
                  <LoginForm onSwitchMode={(next) => setMode(next)} />
                </motion.div>
              )}

              {mode === 'register' && (
                <motion.div
                  key="register"
                  initial={{ opacity: 0, x: 10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -10 }}
                  transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                >
                  <RegisterForm onSwitchMode={(next) => setMode(next)} />
                </motion.div>
              )}

              {mode === 'forgot' && (
                <motion.div
                  key="forgot"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                >
                  <ForgotPasswordForm onSwitchMode={(next) => setMode(next)} />
                </motion.div>
              )}
            </AnimatePresence>

            {/* Local Storage Notice & Instant Workspace Access */}
            <div className="mt-6 pt-5 border-t border-white/10 space-y-3 text-[11px] leading-relaxed text-[#94A3B8]">
              <div className="flex items-start gap-2.5">
                <HardDrive className="w-3.5 h-3.5 text-[#38BDF8] shrink-0 mt-0.5" />
                <span>
                  Local Storage Only — Your profiles, tasks, schedules, habits, goals, and journals stay privately in this browser with zero external server uploads.
                </span>
              </div>

              <button
                type="button"
                onClick={enterLocalWorkspace}
                className="w-full min-h-[40px] px-3.5 py-2 rounded-xl border border-white/15 bg-white/[0.04] hover:bg-white/[0.08] text-xs font-medium text-[#F8FAFC] inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Laptop className="w-3.5 h-3.5 text-[#38BDF8]" />
                <span>Continue to Local Workspace</span>
              </button>
            </div>
          </motion.div>

          {/* Non-intrusive link to inspect the Stage 1 Brand & Vector Kit */}
          <div className="mt-5 text-center">
            <button
              type="button"
              onClick={onOpenBrandKit}
              className="text-xs text-[#94A3B8] hover:text-[#F8FAFC] transition-colors cursor-pointer py-1.5"
            >
              Inspect DAYFLOW Brand Identity &amp; SVG Assets
            </button>
          </div>
        </div>
      </div>
    </motion.div>
  );
};
