'use client';

import { useState } from 'react';
import { createClient } from '@/lib/supabase/client';

type State = 'idle' | 'sending' | 'sent' | 'error';

/** Magic link and Google. No passwords anywhere in the product. */
export function LoginForm({ next }: { next: string }) {
  const [email, setEmail] = useState('');
  const [state, setState] = useState<State>('idle');
  const [message, setMessage] = useState<string | null>(null);

  const callbackUrl = () =>
    `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`;

  async function sendMagicLink(event: React.FormEvent) {
    event.preventDefault();
    setState('sending');
    setMessage(null);

    const supabase = createClient();
    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: { emailRedirectTo: callbackUrl() },
    });

    if (error) {
      setState('error');
      setMessage(error.message);
      return;
    }

    setState('sent');
  }

  async function signInWithGoogle() {
    setMessage(null);
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: callbackUrl() },
    });
    if (error) {
      setState('error');
      setMessage(error.message);
    }
  }

  if (state === 'sent') {
    return (
      <div className="border border-rb-line bg-white p-6">
        <p className="rb-caps mb-2 text-rb-gold">Check your email</p>
        <p className="text-sm text-rb-charcoal">
          We sent a sign-in link to <span className="font-medium">{email}</span>. It works once and expires in an
          hour.
        </p>
        <button
          type="button"
          onClick={() => setState('idle')}
          className="mt-4 text-xs text-rb-taupe underline underline-offset-4 hover:text-rb-charcoal"
        >
          Use a different email
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <button
        type="button"
        onClick={signInWithGoogle}
        className="flex w-full items-center justify-center gap-3 border border-rb-line bg-white px-5 py-3 text-sm text-rb-charcoal transition-colors hover:border-rb-gold"
      >
        <GoogleMark />
        Continue with Google
      </button>

      <div className="flex items-center gap-3" aria-hidden="true">
        <span className="h-px flex-1 bg-rb-line" />
        <span className="rb-caps text-rb-taupe">or</span>
        <span className="h-px flex-1 bg-rb-line" />
      </div>

      <form onSubmit={sendMagicLink} className="space-y-3">
        <label htmlFor="email" className="rb-caps block text-rb-taupe">
          Email
        </label>
        <input
          id="email"
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="you@yourstudio.com"
          className="w-full border border-rb-line bg-white px-3 py-2.5 text-sm text-rb-charcoal placeholder:text-rb-taupe/70 focus:border-rb-gold focus:outline-none"
        />
        <button
          type="submit"
          disabled={state === 'sending'}
          className="w-full bg-rb-charcoal px-5 py-3 text-sm font-medium text-rb-ivory transition-colors hover:bg-[#2a2a2e] disabled:opacity-60"
        >
          {state === 'sending' ? 'Sending…' : 'Email me a sign-in link'}
        </button>
      </form>

      {message && (
        <p role="alert" className="text-xs text-[#9B4A3C]">
          {message}
        </p>
      )}

      <p className="text-xs leading-relaxed text-rb-taupe">
        Free to use. No card, now or later.
      </p>
    </div>
  );
}

function GoogleMark() {
  return (
    <svg width="16" height="16" viewBox="0 0 18 18" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M17.64 9.2c0-.64-.06-1.25-.16-1.84H9v3.48h4.84a4.14 4.14 0 0 1-1.8 2.72v2.26h2.92c1.7-1.57 2.68-3.88 2.68-6.62z"
      />
      <path
        fill="#34A853"
        d="M9 18c2.43 0 4.47-.8 5.96-2.18l-2.92-2.26c-.8.54-1.84.86-3.04.86-2.34 0-4.32-1.58-5.03-3.7H.96v2.33A9 9 0 0 0 9 18z"
      />
      <path fill="#FBBC05" d="M3.97 10.71a5.4 5.4 0 0 1 0-3.42V4.96H.96a9 9 0 0 0 0 8.08l3.01-2.33z" />
      <path
        fill="#EA4335"
        d="M9 3.58c1.32 0 2.5.45 3.44 1.35l2.58-2.58C13.46.89 11.43 0 9 0A9 9 0 0 0 .96 4.96l3.01 2.33C4.68 5.16 6.66 3.58 9 3.58z"
      />
    </svg>
  );
}
