import type { FormEventHandler } from 'react';
import { motion } from 'framer-motion';
import { ShieldCheck } from 'lucide-react';

interface AdminSignInProps {
  email: string;
  password: string;
  error: string;
  busy: boolean;
  onEmailChange: (email: string) => void;
  onPasswordChange: (password: string) => void;
  onSubmit: FormEventHandler<HTMLFormElement>;
}

export default function AdminSignIn({
  email,
  password,
  error,
  busy,
  onEmailChange,
  onPasswordChange,
  onSubmit,
}: AdminSignInProps) {
  return (
    <main className="admin-shell flex min-h-screen items-center justify-center px-4 py-12">
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="w-full max-w-md rounded-3xl border border-cyan-200/10 bg-[#101827]/95 p-8 shadow-2xl shadow-cyan-950/20 backdrop-blur-xl"
      >
        <div className="mb-8 flex items-center gap-3">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-cyan-300 text-slate-950">
            <ShieldCheck size={23} />
          </span>
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-cyan-200">Nexus Topup</p>
            <h1 className="text-xl font-black text-white">Admin sign in</h1>
          </div>
        </div>

        <p className="mb-6 text-sm leading-6 text-slate-400">
          Use an administrator account provisioned by the backend operator.
        </p>

        <form onSubmit={onSubmit} className="space-y-4">
          <label className="admin-field-label">
            Email
            <input
              required
              type="email"
              autoComplete="username"
              value={email}
              onChange={(event) => onEmailChange(event.target.value)}
              className="admin-input"
            />
          </label>
          <label className="admin-field-label">
            Password
            <input
              required
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => onPasswordChange(event.target.value)}
              className="admin-input"
            />
          </label>
          {error && (
            <p role="alert" className="rounded-xl border border-rose-400/20 bg-rose-400/[0.08] p-3 text-sm text-rose-200">
              {error}
            </p>
          )}
          <button disabled={busy} className="admin-primary-button w-full">
            {busy ? 'Signing in...' : 'Sign in securely'}
          </button>
        </form>

        <p className="mt-5 text-center text-[11px] leading-5 text-slate-600">
          API token expires after 8 hours and is held only in this browser session.
        </p>
      </motion.div>
    </main>
  );
}
