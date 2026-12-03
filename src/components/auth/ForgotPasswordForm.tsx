import React, { useState } from 'react';
import { AlertCircle, ArrowLeft, CheckCircle2, Eye, EyeOff, Loader2, Lock, Mail } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

interface ForgotPasswordFormProps {
  onSwitchMode: (mode: 'login') => void;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const ForgotPasswordForm: React.FC<ForgotPasswordFormProps> = ({ onSwitchMode }) => {
  const { resetLocalPassword } = useAuth();
  const [email, setEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMessage('');

    const trimmed = email.trim();
    if (!trimmed) {
      setError('Please enter your email address.');
      return;
    }
    if (!EMAIL_REGEX.test(trimmed)) {
      setError('Enter a valid email address.');
      return;
    }
    if (newPassword.length < 8) {
      setError('New password must be at least 8 characters long.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Password confirmation does not match.');
      return;
    }

    setSubmitting(true);
    try {
      const result = await resetLocalPassword(trimmed, newPassword);
      setSuccessMessage(result.message);
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reset local password.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <div>
        <h2 className="font-display text-2xl font-semibold tracking-tight text-[#F8FAFC]">
          Reset local password
        </h2>
        <p className="mt-1.5 text-sm text-[#94A3B8]">
          Update the password for a local profile saved in this browser.
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-red-400/30 bg-red-500/10 px-3.5 py-3 text-xs text-red-200"
        >
          <AlertCircle className="w-4 h-4 text-red-300 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {successMessage && (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-xl border border-[#38BDF8]/35 bg-[#38BDF8]/10 px-3.5 py-3 text-xs text-[#F8FAFC] leading-relaxed"
        >
          <CheckCircle2 className="w-4 h-4 text-[#38BDF8] shrink-0 mt-0.5" />
          <span>{successMessage}</span>
        </div>
      )}

      <div className="space-y-1.5">
        <label htmlFor="auth-reset-email" className="block text-xs font-medium text-[#F8FAFC]">
          Local profile email
        </label>
        <div className="relative group">
          <Mail className="w-4 h-4 text-[#94A3B8] group-focus-within:text-[#38BDF8] transition-colors absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            id="auth-reset-email"
            type="email"
            autoComplete="email"
            placeholder="name@example.com"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (error) setError('');
            }}
            aria-invalid={Boolean(error)}
            className="w-full min-h-[44px] pl-10 pr-3.5 py-2.5 text-sm rounded-xl bg-[#071426]/90 border border-white/15 text-[#F8FAFC] placeholder:text-[#94A3B8]/60 transition-all duration-200 focus:outline-none focus:ring-2 focus:border-[#38BDF8] focus:ring-[#38BDF8]/20"
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <label htmlFor="auth-reset-new-pw" className="block text-xs font-medium text-[#F8FAFC]">
          New password
        </label>
        <div className="relative group">
          <Lock className="w-4 h-4 text-[#94A3B8] group-focus-within:text-[#38BDF8] transition-colors absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            id="auth-reset-new-pw"
            type={showPassword ? 'text' : 'password'}
            autoComplete="new-password"
            placeholder="At least 8 characters"
            value={newPassword}
            onChange={(e) => {
              setNewPassword(e.target.value);
              if (error) setError('');
            }}
            className="w-full min-h-[44px] pl-10 pr-12 py-2.5 text-sm rounded-xl bg-[#071426]/90 border border-white/15 text-[#F8FAFC] placeholder:text-[#94A3B8]/60 transition-all duration-200 focus:outline-none focus:ring-2 focus:border-[#38BDF8] focus:ring-[#38BDF8]/20"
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
      </div>

      <div className="space-y-1.5">
        <label htmlFor="auth-reset-confirm-pw" className="block text-xs font-medium text-[#F8FAFC]">
          Confirm new password
        </label>
        <div className="relative group">
          <Lock className="w-4 h-4 text-[#94A3B8] group-focus-within:text-[#38BDF8] transition-colors absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            id="auth-reset-confirm-pw"
            type={showPassword ? 'text' : 'password'}
            autoComplete="new-password"
            placeholder="Re-enter new password"
            value={confirmPassword}
            onChange={(e) => {
              setConfirmPassword(e.target.value);
              if (error) setError('');
            }}
            className="w-full min-h-[44px] pl-10 pr-3.5 py-2.5 text-sm rounded-xl bg-[#071426]/90 border border-white/15 text-[#F8FAFC] placeholder:text-[#94A3B8]/60 transition-all duration-200 focus:outline-none focus:ring-2 focus:border-[#38BDF8] focus:ring-[#38BDF8]/20"
          />
        </div>
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="w-full min-h-[46px] px-5 py-3 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] active:scale-[0.99] disabled:opacity-50 disabled:cursor-not-allowed text-sm font-medium text-[#F8FAFC] inline-flex items-center justify-center gap-2 transition-all duration-200 shadow-lg shadow-[#2563EB]/20 hover:shadow-[#2563EB]/35 cursor-pointer"
      >
        {submitting ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>Updating password...</span>
          </>
        ) : (
          <span>Update Local Password</span>
        )}
      </button>

      <div className="pt-1 text-center">
        <button
          type="button"
          onClick={() => onSwitchMode('login')}
          className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3 text-xs font-medium text-[#94A3B8] hover:text-[#F8FAFC] transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to sign in</span>
        </button>
      </div>
    </form>
  );
};
