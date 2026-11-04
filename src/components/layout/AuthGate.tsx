import { useEffect, useState, type ReactNode } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';
import { Button, Label } from '@/components/ui';

/** Mock Mode: renders children directly. Supabase Mode: requires a session (RLS needs auth.uid()). */
export function AuthGate({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null | undefined>(supabase ? undefined : null);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);

  if (!supabase) return <>{children}</>;
  if (session === undefined) return <div className="grid min-h-dvh place-items-center text-[13px] text-neutral-500">Connecting…</div>;
  if (!session) return <SignIn />;
  return <>{children}</>;
}

function SignIn() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [mode, setMode] = useState<'in' | 'up'>('in');
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    const fn = mode === 'in' ? supabase!.auth.signInWithPassword : supabase!.auth.signUp;
    const { error } = await fn.call(supabase!.auth, { email, password });
    setBusy(false);
    if (error) setMsg(error.message);
    else if (mode === 'up') setMsg('Check your inbox to confirm your email, then sign in.');
  };

  return (
    <div className="grid min-h-dvh grid-cols-1 lg:grid-cols-2">
      <div className="hidden flex-col justify-between bg-neutral-900 p-10 text-neutral-100 lg:flex">
        <div className="relative size-8 bg-neutral-100">
          <span className="absolute top-1.5 left-1.5 h-5 w-2 bg-accent" />
        </div>
        <div>
          <p className="text-[56px] leading-[0.95] font-semibold tracking-[-0.04em]">
            Brief.<br />Make.<br /><span className="text-accent">Deliver.</span>
          </p>
          <p className="mt-6 max-w-sm text-[14px] text-neutral-400">Production management for design, motion and video studios.</p>
        </div>
        <p className="eyebrow">CreativeFlow</p>
      </div>
      <div className="flex items-center justify-center p-6">
        <form onSubmit={submit} className="w-full max-w-[340px] space-y-4">
          <div>
            <p className="eyebrow mb-2">{mode === 'in' ? '01 — Sign in' : '01 — Create account'}</p>
            <h1 className="text-[26px] font-semibold tracking-tight">{mode === 'in' ? 'Welcome back' : 'Set up your studio'}</h1>
            {mode === 'up' && <p className="mt-1 text-[12.5px] text-neutral-500">The first account becomes the studio owner.</p>}
          </div>
          <div>
            <Label htmlFor="email">Email</Label>
            <input id="email" type="email" required className="field h-9" value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <div>
            <Label htmlFor="pw">Password</Label>
            <input id="pw" type="password" required minLength={6} className="field h-9" value={password} onChange={(e) => setPassword(e.target.value)} />
          </div>
          {msg && <p className="text-[12.5px] text-neutral-600 dark:text-neutral-400">{msg}</p>}
          <Button variant="primary" className="h-9 w-full" disabled={busy}>
            {busy ? 'Working…' : mode === 'in' ? 'Sign in' : 'Create account'}
          </Button>
          <button type="button" onClick={() => setMode(mode === 'in' ? 'up' : 'in')} className="w-full text-center text-[12.5px] text-neutral-500 hover:text-accent">
            {mode === 'in' ? 'New studio? Create an account' : 'Have an account? Sign in'}
          </button>
        </form>
      </div>
    </div>
  );
}
