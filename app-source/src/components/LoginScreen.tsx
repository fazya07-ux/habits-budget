import React, { useState } from 'react';
import { Eye, EyeOff, Loader2, ShieldCheck } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { BrandMark } from './BrandMark';
import { PWAInstallButton } from './PWAInstallButton';

interface LoginScreenProps {
  onSignedIn: (user: { id: string; email?: string }) => void;
  initialMessage?: string;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({ onSignedIn, initialMessage }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(initialMessage || '');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      setError('Enter your email and password.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const { data, error: authErr } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (authErr || !data.user) {
        setError(authErr?.message || 'Could not sign in. Check your credentials.');
        setLoading(false);
        return;
      }
      onSignedIn({ id: data.user.id, email: data.user.email });
    } catch {
      setError('Network error. Check your internet connection and try again.');
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col justify-center bg-[var(--bg)] px-4 py-10">
      <div className="mx-auto w-full max-w-md rounded-2xl border border-[var(--line)] bg-[var(--panel)] p-6 shadow-sm sm:p-8">
        <div className="flex items-center gap-3">
          <BrandMark size={38} />
          <div>
            <h1 className="font-display text-xl font-bold tracking-tight text-[var(--text)]">
              Habits &amp; Budget 2026
            </h1>
            <p className="text-xs text-[var(--muted)]">
              Synced with your Supabase account
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label
              htmlFor="login-email"
              className="mb-1.5 block text-xs font-semibold text-[var(--muted)]"
            >
              Email
            </label>
            <input
              id="login-email"
              type="email"
              autoComplete="username"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="min-h-[44px] w-full rounded-xl border border-[var(--line)] bg-[var(--panel-muted)] px-3.5 text-sm text-[var(--text)] placeholder:text-[var(--muted)] focus:border-[var(--budget)] focus:outline-none focus:ring-2 focus:ring-[var(--budget-soft)]"
            />
          </div>

          <div>
            <label
              htmlFor="login-pass"
              className="mb-1.5 block text-xs font-semibold text-[var(--muted)]"
            >
              Password
            </label>
            <div className="relative">
              <input
                id="login-pass"
                type={showPass ? 'text' : 'password'}
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Your account password"
                className="min-h-[44px] w-full rounded-xl border border-[var(--line)] bg-[var(--panel-muted)] px-3.5 pr-11 text-sm text-[var(--text)] placeholder:text-[var(--muted)] focus:border-[var(--budget)] focus:outline-none focus:ring-2 focus:ring-[var(--budget-soft)]"
              />
              <button
                type="button"
                onClick={() => setShowPass((v) => !v)}
                aria-label={showPass ? 'Hide password' : 'Show password'}
                className="absolute right-1.5 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-[var(--muted)] hover:text-[var(--text)]"
              >
                {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {error && (
            <div className="rounded-xl border border-[var(--danger)]/30 bg-[var(--danger)]/10 px-3.5 py-2.5 text-xs font-medium text-[var(--danger)]">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-[var(--text)] px-4 text-sm font-semibold text-[var(--bg)] transition-opacity hover:opacity-90 disabled:opacity-60"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>{loading ? 'Signing in...' : 'Sign in'}</span>
          </button>
        </form>

        <div className="mt-5 flex items-center gap-2 text-xs text-[var(--muted)]">
          <ShieldCheck className="h-4 w-4 shrink-0 text-[var(--pos)]" />
          <span>Same email, password, and data as your web hub.</span>
        </div>

        <div className="mt-5 border-t border-[var(--line-soft)] pt-4">
          <PWAInstallButton variant="full" />
          <p className="mt-2.5 text-center text-xs text-[var(--muted)]">
            Install to your phone home screen for full-screen access.
          </p>
        </div>
      </div>
    </div>
  );
};
