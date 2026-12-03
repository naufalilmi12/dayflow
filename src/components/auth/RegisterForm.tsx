import React, { useState } from 'react';
import { AlertCircle, ArrowRight, Eye, EyeOff, Loader2, Lock, Mail, User } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

interface RegisterFormProps {
  onSwitchMode: (mode: 'login') => void;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const RegisterForm: React.FC<RegisterFormProps> = ({ onSwitchMode }) => {
  const { signUp } = useAuth();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<{
    fullName?: string;
    email?: string;
    password?: string;
    confirmPassword?: string;
  }>({});
  const [formError, setFormError] = useState('');

  const passwordStrength =
    password.length === 0
      ? 0
      : password.length < 8
        ? 1
        : /[A-Z]/.test(password) && /[0-9]/.test(password)
          ? 3
          : 2;

  const validate = (): boolean => {
    const next: typeof errors = {};
    if (fullName.trim().length < 2) {
      next.fullName = 'Please enter your full name.';
    }
    if (!email.trim()) {
      next.email = 'Email address is required.';
    } else if (!EMAIL_REGEX.test(email.trim())) {
      next.email = 'Enter a valid email address.';
    }
    if (password.length < 8) {
      next.password = 'Use at least 8 characters.';
    }
    if (!confirmPassword) {
      next.confirmPassword = 'Confirm your password.';
    } else if (confirmPassword !== password) {
      next.confirmPassword = 'Passwords do not match.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (!validate()) return;

    setSubmitting(true);
    try {
      const res = await signUp({
        fullName: fullName.trim(),
        email: email.trim(),
        password,
      });
      if (!res.session) {
        setFormError(res.message || 'Unable to create local profile.');
        setSubmitting(false);
      }
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to create account.');
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <div>
        <h2 className="font-display text-2xl font-semibold tracking-tight text-[#F8FAFC]">
          Create your account
        </h2>
        <p className="mt-1.5 text-sm text-[#94A3B8]">
          Set up your personal local DAYFLOW profile in seconds.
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

      {/* Full Name */}
      <div className="space-y-1.5">
        <label htmlFor="auth-reg-name" className="block text-xs font-medium text-[#F8FAFC]">
          Full name
        </label>
        <div className="relative group">
          <User className="w-4 h-4 text-[#94A3B8] group-focus-within:text-[#38BDF8] transition-colors absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            id="auth-reg-name"
            type="text"
            autoComplete="name"
            placeholder="Alex Jordan"
            value={fullName}
            onChange={(e) => {
              setFullName(e.target.value);
              if (errors.fullName) setErrors((prev) => ({ ...prev, fullName: undefined }));
            }}
            aria-invalid={Boolean(errors.fullName)}
            className={`w-full min-h-[44px] pl-10 pr-3.5 py-2.5 text-sm rounded-xl bg-[#071426]/90 border text-[#F8FAFC] placeholder:text-[#94A3B8]/60 transition-all duration-200 focus:outline-none focus:ring-2 ${
              errors.fullName
                ? 'border-red-400/60 focus:border-red-400 focus:ring-red-400/20'
                : 'border-white/15 focus:border-[#38BDF8] focus:ring-[#38BDF8]/20'
            }`}
          />
        </div>
        {errors.fullName && <p className="text-xs text-red-300">{errors.fullName}</p>}
      </div>

      {/* Email */}
      <div className="space-y-1.5">
        <label htmlFor="auth-reg-email" className="block text-xs font-medium text-[#F8FAFC]">
          Email address
        </label>
        <div className="relative group">
          <Mail className="w-4 h-4 text-[#94A3B8] group-focus-within:text-[#38BDF8] transition-colors absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            id="auth-reg-email"
            type="email"
            autoComplete="email"
            placeholder="name@example.com"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (errors.email) setErrors((prev) => ({ ...prev, email: undefined }));
            }}
            aria-invalid={Boolean(errors.email)}
            className={`w-full min-h-[44px] pl-10 pr-3.5 py-2.5 text-sm rounded-xl bg-[#071426]/90 border text-[#F8FAFC] placeholder:text-[#94A3B8]/60 transition-all duration-200 focus:outline-none focus:ring-2 ${
              errors.email
                ? 'border-red-400/60 focus:border-red-400 focus:ring-red-400/20'
                : 'border-white/15 focus:border-[#38BDF8] focus:ring-[#38BDF8]/20'
            }`}
          />
        </div>
        {errors.email && <p className="text-xs text-red-300">{errors.email}</p>}
      </div>

      {/* Password */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <label htmlFor="auth-reg-password" className="block text-xs font-medium text-[#F8FAFC]">
            Password
          </label>
          <span className="text-[11px] font-mono text-[#94A3B8]">
            {passwordStrength === 0
              ? 'Min 8 characters'
              : passwordStrength === 1
                ? 'Too short'
                : passwordStrength === 2
                  ? 'Good'
                  : 'Strong'}
          </span>
        </div>
        <div className="relative group">
          <Lock className="w-4 h-4 text-[#94A3B8] group-focus-within:text-[#38BDF8] transition-colors absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            id="auth-reg-password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="new-password"
            placeholder="At least 8 characters"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              if (errors.password) setErrors((prev) => ({ ...prev, password: undefined }));
            }}
            aria-invalid={Boolean(errors.password)}
            className={`w-full min-h-[44px] pl-10 pr-12 py-2.5 text-sm rounded-xl bg-[#071426]/90 border text-[#F8FAFC] placeholder:text-[#94A3B8]/60 transition-all duration-200 focus:outline-none focus:ring-2 ${
              errors.password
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
        <div className="grid grid-cols-3 gap-1.5 pt-0.5">
          {[1, 2, 3].map((step) => (
            <div
              key={step}
              className={`h-1 rounded-full transition-colors ${
                passwordStrength >= step
                  ? passwordStrength === 1
                    ? 'bg-amber-400'
                    : passwordStrength === 2
                      ? 'bg-[#2563EB]'
                      : 'bg-[#38BDF8]'
                  : 'bg-white/10'
              }`}
            />
          ))}
        </div>
        {errors.password && <p className="text-xs text-red-300">{errors.password}</p>}
      </div>

      {/* Confirm Password */}
      <div className="space-y-1.5">
        <label htmlFor="auth-reg-confirm" className="block text-xs font-medium text-[#F8FAFC]">
          Confirm password
        </label>
        <div className="relative group">
          <Lock className="w-4 h-4 text-[#94A3B8] group-focus-within:text-[#38BDF8] transition-colors absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            id="auth-reg-confirm"
            type={showConfirm ? 'text' : 'password'}
            autoComplete="new-password"
            placeholder="Re-enter your password"
            value={confirmPassword}
            onChange={(e) => {
              setConfirmPassword(e.target.value);
              if (errors.confirmPassword) {
                setErrors((prev) => ({ ...prev, confirmPassword: undefined }));
              }
            }}
            aria-invalid={Boolean(errors.confirmPassword)}
            className={`w-full min-h-[44px] pl-10 pr-12 py-2.5 text-sm rounded-xl bg-[#071426]/90 border text-[#F8FAFC] placeholder:text-[#94A3B8]/60 transition-all duration-200 focus:outline-none focus:ring-2 ${
              errors.confirmPassword
                ? 'border-red-400/60 focus:border-red-400 focus:ring-red-400/20'
                : 'border-white/15 focus:border-[#38BDF8] focus:ring-[#38BDF8]/20'
            }`}
          />
          <button
            type="button"
            onClick={() => setShowConfirm((prev) => !prev)}
            aria-label={showConfirm ? 'Hide confirm password' : 'Show confirm password'}
            className="absolute right-1 top-1/2 -translate-y-1/2 min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg text-[#94A3B8] hover:text-[#F8FAFC] transition-colors cursor-pointer"
          >
            {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
        </div>
        {errors.confirmPassword && <p className="text-xs text-red-300">{errors.confirmPassword}</p>}
      </div>

      {/* Create Account CTA */}
      <button
        type="submit"
        disabled={submitting}
        className="w-full min-h-[46px] px-5 py-3 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] active:scale-[0.99] disabled:opacity-50 disabled:cursor-not-allowed text-sm font-medium text-[#F8FAFC] inline-flex items-center justify-center gap-2 transition-all duration-200 shadow-lg shadow-[#2563EB]/20 hover:shadow-[#2563EB]/35 cursor-pointer"
      >
        {submitting ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>Creating account...</span>
          </>
        ) : (
          <>
            <span>Create Account</span>
            <ArrowRight className="w-4 h-4" />
          </>
        )}
      </button>

      <p className="text-center text-xs text-[#94A3B8] pt-1">
        Already have an account?{' '}
        <button
          type="button"
          onClick={() => onSwitchMode('login')}
          className="text-[#38BDF8] hover:text-[#F8FAFC] font-medium transition-colors cursor-pointer py-1"
        >
          Return to sign in
        </button>
      </p>
    </form>
  );
};
