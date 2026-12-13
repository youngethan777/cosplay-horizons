'use client';

import { useState } from 'react';
import { getBrowserSupabase, accountFetch } from '@/lib/auth-client';
import {
  PASSWORD_RULE_TEXT,
  passwordErrorMessage,
  passwordProblems,
} from '@/lib/password';

export function SignUpForm() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const problems = password ? passwordProblems(password) : [];

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const pwError = passwordErrorMessage(password);
    if (pwError) {
      setError(pwError);
      return;
    }
    if (displayName.trim().length < 2) {
      setError('Please pick a display name of at least 2 characters.');
      return;
    }
    const client = getBrowserSupabase();
    if (!client) {
      setError('Accounts are not available yet. Please try again later.');
      return;
    }
    setBusy(true);
    try {
      const { data, error: signUpError } = await client.auth.signUp({
        email: email.trim(),
        password,
      });
      if (signUpError) {
        setError(signUpError.message);
        return;
      }
      if (data.session) {
        // Signed in right away: create the profile row, then go to the
        // account page to add a picture, a bio, and a social link.
        const res = await accountFetch('/api/account/me', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ displayName: displayName.trim() }),
        });
        const json = await res.json().catch(() => ({}));
        if (!res.ok) {
          setError(json.error || 'Your account was created, but the profile could not be set up. Log in and finish it from your account page.');
          return;
        }
        window.location.href = '/account';
        return;
      }
      setNotice(
        'Your account was created. Check your email to confirm it, then log in and finish setting up your profile.',
      );
    } catch {
      setError('Something went wrong. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  if (notice) {
    return (
      <div className="confirmation" role="status">
        <h2>Account created</h2>
        <p>{notice}</p>
        <div className="confirmation-actions">
          <a className="btn" href="/login">Log in</a>
        </div>
      </div>
    );
  }

  return (
    <form className="stack" onSubmit={onSubmit}>
      {error && <p className="error" role="alert">{error}</p>}
      <label>
        Email
        <span className="hint">Used to log in and to recover your account. It is never shown on the site.</span>
        <input
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
        />
      </label>
      <label>
        Password
        <span className="hint">{PASSWORD_RULE_TEXT}</span>
        <input
          type="password"
          required
          autoComplete="new-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        {password && problems.length > 0 && (
          <span className="hint">Still needs: {problems.join(', ')}.</span>
        )}
        {password && problems.length === 0 && (
          <span className="hint">That password works.</span>
        )}
      </label>
      <label>
        Cosplayer display name
        <span className="hint">This is the name shown publicly with your photos. Use your cosplay name, not your real name, if you prefer. For example, Camel Cosplays or XXX Cosplays.</span>
        <input
          required
          value={displayName}
          onChange={(e) => setDisplayName(e.target.value)}
          placeholder="e.g. Camel Cosplays"
        />
      </label>
      <button className="btn" type="submit" disabled={busy}>
        {busy ? 'Creating…' : 'Create my account'}
      </button>
      <p className="count">
        Already have an account? <a href="/login">Log in</a>.
      </p>
    </form>
  );
}

export function LoginForm() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const client = getBrowserSupabase();
    if (!client) {
      setError('Accounts are not available yet. Please try again later.');
      return;
    }
    setBusy(true);
    try {
      const { error: signInError } = await client.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (signInError) {
        setError('That email and password did not match. Please check them and try again.');
        return;
      }
      window.location.href = '/account';
    } catch {
      setError('Something went wrong. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="stack" onSubmit={onSubmit}>
      {error && <p className="error" role="alert">{error}</p>}
      <label>
        Email
        <input
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
        />
      </label>
      <label>
        Password
        <input
          type="password"
          required
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
      </label>
      <button className="btn" type="submit" disabled={busy}>
        {busy ? 'Logging in…' : 'Log in'}
      </button>
      <p className="count">
        New here? <a href="/signup">Create an account</a>.
      </p>
    </form>
  );
}
