import React, { useState } from 'react';
import { Activity, CheckCircle2, Eye, EyeOff, Lock, ShieldCheck, UserPlus } from 'lucide-react';
import { api } from '../api/client';
import { User } from '../types';

interface LoginPageProps {
  onAuthenticated: (user: User) => void;
}

export const LoginPage: React.FC<LoginPageProps> = ({ onAuthenticated }) => {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [totpCode, setTotpCode] = useState('');
  const [requires2fa, setRequires2fa] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const switchMode = (next: 'login' | 'register') => {
    setMode(next);
    setError('');
    setRequires2fa(false);
    setTotpCode('');
    setConfirmPassword('');
  };

  const passwordLongEnough = password.length >= 8;
  const passwordsMatch = confirmPassword.length > 0 && password === confirmPassword;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const cleanEmail = email.trim().toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(cleanEmail)) {
      setError('Please enter a valid email address.');
      return;
    }

    if (mode === 'register') {
      if (name.trim().length < 2) {
        setError('Please enter your name (at least 2 characters).');
        return;
      }
      if (password.length < 8) {
        setError('Password must be at least 8 characters long.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match. Please re-enter your password.');
        return;
      }
    }

    setLoading(true);
    try {
      if (mode === 'login') {
        const res = await api.login(cleanEmail, password, requires2fa ? totpCode.trim() : '');
        if (res?.requires_2fa) {
          setRequires2fa(true);
          setError('');
          return;
        }
        if (res?.ok && res?.user) {
          onAuthenticated(res.user);
        } else {
          setError(res?.detail || 'Sign in failed. Please check your credentials.');
        }
      } else {
        const res = await api.register(cleanEmail, name.trim(), password);
        if (res?.ok && res?.user) {
          onAuthenticated(res.user);
        } else {
          setError(res?.detail || 'Could not create account.');
        }
      }
    } catch (err: any) {
      setError(err?.message || 'Authentication failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#090C10] p-4">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center space-y-2.5">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-emerald-500/30 bg-emerald-500/15 text-emerald-400">
            <Activity className="h-6 w-6" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-white">AI Trading Intelligence</h1>
          <p className="text-sm text-slate-400">
            Sign in to your account or create a new private trading workspace.
          </p>
        </div>

        <div className="rounded-2xl border border-[#232C3B] bg-[#11161E] p-6 shadow-2xl space-y-5">
          {/* Strictly Account-Only Tabs: Sign In / Create Account */}
          <div className="flex rounded-lg border border-[#232C3B] bg-[#0D1117] p-1 text-xs font-semibold">
            <button
              type="button"
              onClick={() => switchMode('login')}
              className={`flex-1 rounded-md py-2 transition ${
                mode === 'login' ? 'bg-emerald-600/20 text-emerald-300 border border-emerald-500/30' : 'text-slate-400 hover:text-white'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => switchMode('register')}
              className={`flex-1 rounded-md py-2 transition ${
                mode === 'register' ? 'bg-emerald-600/20 text-emerald-300 border border-emerald-500/30' : 'text-slate-400 hover:text-white'
              }`}
            >
              Create Account
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5" noValidate>
            {mode === 'register' && (
              <div>
                <label htmlFor="auth-name" className="mb-1 block text-xs font-medium text-slate-400">
                  Full Name
                </label>
                <input
                  id="auth-name"
                  type="text"
                  required
                  autoComplete="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Enter your name"
                  className="w-full rounded-lg border border-[#232C3B] bg-[#0D1117] px-3 py-2.5 text-sm text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
                />
              </div>
            )}

            <div>
              <label htmlFor="auth-email" className="mb-1 block text-xs font-medium text-slate-400">
                Email Address
              </label>
              <input
                id="auth-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (requires2fa) setRequires2fa(false);
                }}
                placeholder="you@example.com"
                className="w-full rounded-lg border border-[#232C3B] bg-[#0D1117] px-3 py-2.5 text-sm text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="auth-password" className="mb-1 block text-xs font-medium text-slate-400">
                Password
              </label>
              <div className="relative">
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={mode === 'register' ? 'At least 8 characters' : 'Enter your password'}
                  className="w-full rounded-lg border border-[#232C3B] bg-[#0D1117] py-2.5 pl-3 pr-10 text-sm text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-2.5 top-2.5 text-slate-400 hover:text-white"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {mode === 'register' && password.length > 0 && (
                <div className={`mt-1 flex items-center gap-1.5 text-[11px] ${passwordLongEnough ? 'text-emerald-400' : 'text-amber-400'}`}>
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>{passwordLongEnough ? 'Password length meets security requirement (8+ chars)' : 'Must be at least 8 characters'}</span>
                </div>
              )}
            </div>

            {mode === 'register' && (
              <div>
                <label htmlFor="auth-confirm-password" className="mb-1 block text-xs font-medium text-slate-400">
                  Confirm Password
                </label>
                <div className="relative">
                  <input
                    id="auth-confirm-password"
                    type={showConfirmPassword ? 'text' : 'password'}
                    required
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter your password"
                    className="w-full rounded-lg border border-[#232C3B] bg-[#0D1117] py-2.5 pl-3 pr-10 text-sm text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword((v) => !v)}
                    className="absolute right-2.5 top-2.5 text-slate-400 hover:text-white"
                    aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                  >
                    {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                {confirmPassword.length > 0 && (
                  <div className={`mt-1 text-[11px] ${passwordsMatch ? 'text-emerald-400' : 'text-red-400'}`}>
                    {passwordsMatch ? 'Passwords match' : 'Passwords do not match'}
                  </div>
                )}
              </div>
            )}

            {mode === 'login' && requires2fa && (
              <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/5 p-3 space-y-2">
                <label htmlFor="auth-totp" className="block text-xs font-semibold text-emerald-300">
                  Two-Factor Authenticator Code (6 digits)
                </label>
                <input
                  id="auth-totp"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  required
                  value={totpCode}
                  onChange={(e) => setTotpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="000000"
                  className="w-full rounded-lg border border-[#232C3B] bg-[#0D1117] px-3 py-2 text-center font-mono text-base tracking-[0.35em] text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
                />
                <p className="text-[11px] text-slate-400">
                  Open Google Authenticator or Authy and enter the current 6-digit code.
                </p>
              </div>
            )}

            {error && (
              <div className="rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-300">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-600 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-500 disabled:opacity-50"
            >
              {mode === 'register' ? <UserPlus className="h-4 w-4" /> : <Lock className="h-4 w-4" />}
              {loading
                ? mode === 'register'
                  ? 'Creating Account...'
                  : 'Signing In...'
                : mode === 'register'
                ? 'Create Account'
                : requires2fa
                ? 'Verify 2FA & Sign In'
                : 'Sign In'}
            </button>
          </form>

          <div className="flex items-start gap-2 rounded-lg border border-[#232C3B] bg-[#0D1117] p-3 text-[11px] text-slate-400">
            <ShieldCheck className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
            <span>
              Account-only access with Argon2id password encryption, isolated per-user portfolios &amp; settings, encrypted broker vaults, and Paper Trading enabled by default.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
