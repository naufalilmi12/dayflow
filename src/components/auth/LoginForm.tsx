import React, { useEffect, useState } from 'react';
import { AlertCircle, ArrowRight, Check, Eye, EyeOff, Loader2, Lock, Mail } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

interface LoginFormProps {
  onSwitchMode: (mode: 'register' | 'forgot') => void;
}

const REMEMBER_EMAIL_KEY = 'dayflow_remembered_email';
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const LoginForm: React.FC<LoginFormProps> = ({ onSwitchMode }) => {
  const { signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string }>({});
  const [formError, setFormError] = useState('');

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(REMEMBER_EMAIL_KEY);
      if (saved) {
        setEmail(saved);
        setRememberMe(true);
      }
    } catch {
      // Ignore storage access restrictions
    }
  }, []);

  const validate = (): boolean => {
    const nextErrors: { email?: string; password?: string } = {};
    const trimmedEmail = email.trim();

    if (!trimmedEmail) {
      nextErrors.email = 'Email address is required.';
    } else if (!EMAIL_REGEX.test(trimmedEmail)) {
      nextErrors.email = 'Enter a valid email address.';
    }

    if (!password) {
      nextErrors.password = 'Password is required.';
    } else if (password.length < 6) {
      nextErrors.password = 'Password must be at least 6 characters.';
    }

    setFieldErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (!validate()) return;

    setSubmitting(true);
    try {
      try {
        if (rememberMe) {
          window.localStorage.setItem(REMEMBER_EMAIL_KEY, email.trim());
        } else {
          window.localStorage.removeItem(REMEMBER_EMAIL_KEY);
        }
      } catch {
        // Ignore storage access restrictions
      }

      const result = await signIn({ email: email.trim(), password });
      if (!result.session) {
        setFormError(result.message || 'Unable to sign in. Please try again.');
        setSubmitting(false);
      }
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to sign in right now.');
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      <div>
        <h2 className="font-display text-2xl font-semibold tracking-tight text-[#F8FAFC]">
          Welcome back
        </h2>
        <p className="mt-1.5 text-sm text-[#94A3B8]">
          Sign in to your local DAYFLOW profile on this browser.
        </p>
      </div>

      {formError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-red-400/30 bg-red-500/10 px-3.5 py-3 text-xs text-red-200"
        >
          <AlertCircle className="w-4 h-4 text-red-300 shrink-0 mt-0.5" />
          <span>{formError}</span>
        </div>
      )}

      {/* Email Field */}
      <div className="space-y-1.5">
        <label htmlFor="auth-login-email" className="block text-xs font-medium text-[#F8FAFC]">
          Email address
        </label>
        <div className="relative group">
          <Mail className="w-4 h-4 text-[#94A3B8] group-focus-within:text-[#38BDF8] transition-colors absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            id="auth-login-email"
            type="email"
            autoComplete="email"
            placeholder="name@example.com"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (fieldErrors.email) setFieldErrors((prev) => ({ ...prev, email: undefined }));
            }}
            aria-invalid={Boolean(fieldErrors.email)}
            aria-describedby={fieldErrors.email ? 'login-email-error' : undefined}
            className={`w-full min-h-[44px] pl-10 pr-3.5 py-2.5 text-sm rounded-xl bg-[#071426]/90 border text-[#F8FAFC] placeholder:text-[#94A3B8]/60 transition-all duration-200 focus:outline-none focus:ring-2 ${
              fieldErrors.email
                ? 'border-red-400/60 focus:border-red-400 focus:ring-red-400/20'
                : 'border-white/15 focus:border-[#38BDF8] focus:ring-[#38BDF8]/20'
            }`}
          />
        </div>
        {fieldErrors.email && (
          <p id="login-email-error" className="text-xs text-red-300">
            {fieldErrors.email}
          </p>
        )}
      </div>

      {/* Password Field */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <label htmlFor="auth-login-password" className="block text-xs font-medium text-[#F8FAFC]">
            Password
          </label>
          <button
            type="button"
            onClick={() => onSwitchMode('forgot')}
            className="text-xs font-medium text-[#38BDF8] hover:text-[#F8FAFC] transition-colors cursor-pointer py-1"
          >
            Forgot password?
          </button>
        </div>
        <div className="relative group">
          <Lock className="w-4 h-4 text-[#94A3B8] group-focus-within:text-[#38BDF8] transition-colors absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            id="auth-login-password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="current-password"
            placeholder="Enter your password"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              if (fieldErrors.password) setFieldErrors((prev) => ({ ...prev, password: undefined }));
            }}
            aria-invalid={Boolean(fieldErrors.password)}
            aria-describedby={fieldErrors.password ? 'login-password-error' : undefined}
            className={`w-full min-h-[44px] pl-10 pr-12 py-2.5 text-sm rounded-xl bg-[#071426]/90 border text-[#F8FAFC] placeholder:text-[#94A3B8]/60 transition-all duration-200 focus:outline-none focus:ring-2 ${
              fieldErrors.password
                ? 'border-red-400/60 focus:border-red-400 focus:ring-red-400/20'
                : 'border-white/15 focus:border-[#38BDF8] focus:ring-[#38BDF8]/20'
            }`}
          />
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? 'Hide password' : 'Show password'}
            className="absolute right-1 top-1/2 -translate-y-1/2 min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg text-[#94A3B8] hover:text-[#F8FAFC] transition-colors cursor-pointer"
          >
            {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
        </div>
        {fieldErrors.password && (
          <p id="login-password-error" className="text-xs text-red-300">
            {fieldErrors.password}
          </p>
        )}
      </div>

      {/* Remember Me */}
      <div className="flex items-center justify-between">
        <label className="inline-flex items-center gap-2.5 cursor-pointer select-none min-h-[40px]">
          <input
            type="checkbox"
            checked={rememberMe}
            onChange={(e) => setRememberMe(e.target.checked)}
            className="sr-only peer"
          />
          <span
            aria-hidden="true"
            className={`w-4 h-4 rounded flex items-center justify-center border transition-colors ${
              rememberMe
                ? 'bg-[#2563EB] border-[#2563EB] text-[#F8FAFC]'
                : 'bg-[#071426] border-white/25 text-transparent'
            }`}
          >
            <Check className="w-3 h-3 stroke-[2.5]" />
          </span>
          <span className="text-xs text-[#94A3B8]">Remember email on this device</span>
        </label>
      </div>

      {/* Primary Submit */}
      <button
        type="submit"
        disabled={submitting}
        className="w-full min-h-[46px] px-5 py-3 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] active:scale-[0.99] disabled:opacity-50 disabled:cursor-not-allowed text-sm font-medium text-[#F8FAFC] inline-flex items-center justify-center gap-2 transition-all duration-200 shadow-lg shadow-[#2563EB]/20 hover:shadow-[#2563EB]/35 cursor-pointer"
      >
        {submitting ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>Signing in...</span>
          </>
        ) : (
          <>
            <span>Sign In</span>
            <ArrowRight className="w-4 h-4" />
          </>
        )}
      </button>

      {/* Create Account Navigation */}
      <p className="text-center text-xs text-[#94A3B8] pt-1">
        Don&apos;t have a local profile yet?{' '}
        <button
          type="button"
          onClick={() => onSwitchMode('register')}
          className="text-[#38BDF8] hover:text-[#F8FAFC] font-medium transition-colors cursor-pointer py-1"
        >
          Create account
        </button>
      </p>
    </form>
  );
};
