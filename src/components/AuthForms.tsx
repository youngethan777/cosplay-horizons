'use client';

import { useEffect, useState } from 'react';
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
      <p className="count">
        <a href="/forgot-password">Forgot your password?</a>
      </p>
      <button className="btn" type="submit" disabled={busy}>
        {busy ? 'Logging in…' : 'Log in'}
      </button>
      <p className="count">
        New here? <a href="/signup">Create an account</a>.
      </p>
    </form>
  );
}

export function ForgotPasswordForm() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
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
      const { error: resetError } = await client.auth.resetPasswordForEmail(
        email.trim(),
        { redirectTo: `${window.location.origin}/reset-password` },
      );
      if (resetError) {
        const message = resetError.message.toLowerCase();
        if (resetError.status === 429 || message.includes('rate limit')) {
          setError('Too many reset requests. Please wait a little while and try again.');
        } else {
          setError('Something went wrong while sending the reset email. Please try again.');
        }
        return;
      }
      setSent(true);
    } catch {
      setError('Something went wrong while sending the reset email. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  if (sent) {
    return (
      <div className="confirmation" role="status">
        <h2>Check your email</h2>
        <p>
          If an account uses that email, a password reset email is on its
          way. Check your inbox.
        </p>
        <div className="confirmation-actions">
          <a className="btn" href="/login">Back to Log in</a>
        </div>
      </div>
    );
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
      <button className="btn" type="submit" disabled={busy}>
        {busy ? 'Sending…' : 'Send reset email'}
      </button>
      <p className="count">
        Remembered it? <a href="/login">Log in</a>.
      </p>
    </form>
  );
}

type ResetLinkState = 'checking' | 'ready' | 'invalid';

export function ResetPasswordForm() {
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [linkState, setLinkState] = useState<ResetLinkState>('checking');
  const [changed, setChanged] = useState(false);
  const [busy, setBusy] = useState(false);
  const problems = password ? passwordProblems(password) : [];

  useEffect(() => {
    const client = getBrowserSupabase();
    if (!client) {
      setLinkState('invalid');
      return;
    }
    const auth = client.auth;

    let active = true;
    let recoveryReady = false;
    let timeoutId: number | undefined;

    const markReady = () => {
      recoveryReady = true;
      if (timeoutId !== undefined) window.clearTimeout(timeoutId);
      if (active) setLinkState('ready');
    };
    const markInvalid = () => {
      if (active && !recoveryReady) setLinkState('invalid');
    };

    const { data: subscription } = auth.onAuthStateChange(
      (event, session) => {
        if (event === 'PASSWORD_RECOVERY' && session) markReady();
      },
    );

    async function establishRecoverySession() {
      const url = new URL(window.location.href);
      const hashParams = new URLSearchParams(url.hash.replace(/^#/, ''));
      const urlError =
        url.searchParams.get('error_description') ||
        url.searchParams.get('error') ||
        hashParams.get('error_description') ||
        hashParams.get('error');
      if (urlError) {
        markInvalid();
        return;
      }

      const code = url.searchParams.get('code');
      const tokenHash =
        url.searchParams.get('token_hash') || hashParams.get('token_hash');
      const accessToken = hashParams.get('access_token');
      const refreshToken = hashParams.get('refresh_token');
      const isRecoveryHash = hashParams.get('type') === 'recovery';

      try {
        if (code) {
          const { data, error: exchangeError } =
            await auth.exchangeCodeForSession(code);
          if (!exchangeError && data.session) {
            markReady();
            return;
          }
          const { data: existing } = await auth.getSession();
          if (existing.session) markReady();
          else markInvalid();
          return;
        }

        if (tokenHash) {
          const { data, error: verifyError } = await auth.verifyOtp({
            token_hash: tokenHash,
            type: 'recovery',
          });
          if (!verifyError && data.session) {
            markReady();
            return;
          }
          const { data: existing } = await auth.getSession();
          if (existing.session) markReady();
          else markInvalid();
          return;
        }

        if (isRecoveryHash && accessToken && refreshToken) {
          const { data, error: sessionError } = await auth.setSession({
            access_token: accessToken,
            refresh_token: refreshToken,
          });
          if (!sessionError && data.session) {
            markReady();
            return;
          }
          const { data: existing } = await auth.getSession();
          if (existing.session) markReady();
          else markInvalid();
          return;
        }

        // The browser client also detects a recovery session in the URL.
        // Give its PASSWORD_RECOVERY event a brief chance to arrive before
        // deciding that this page was opened without a valid link.
        timeoutId = window.setTimeout(markInvalid, 1500);
      } catch {
        markInvalid();
      }
    }

    void establishRecoverySession();

    return () => {
      active = false;
      if (timeoutId !== undefined) window.clearTimeout(timeoutId);
      subscription.subscription.unsubscribe();
    };
  }, []);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const pwError = passwordErrorMessage(password);
    if (pwError) {
      setError(pwError);
      return;
    }
    if (password !== confirmPassword) {
      setError('The two passwords do not match. Please check them and try again.');
      return;
    }
    const client = getBrowserSupabase();
    if (!client) {
      setError('Accounts are not available yet. Please try again later.');
      return;
    }
    setBusy(true);
    try {
      const { error: updateError } = await client.auth.updateUser({ password });
      if (updateError) {
        setError(updateError.message);
        return;
      }
      await client.auth.signOut().catch(() => undefined);
      setChanged(true);
    } catch {
      setError('Something went wrong. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  if (changed) {
    return (
      <div className="confirmation" role="status">
        <h2>Your password has been changed</h2>
        <p>Log in with your new password to continue.</p>
        <div className="confirmation-actions">
          <a className="btn" href="/login">Log in</a>
        </div>
      </div>
    );
  }

  if (linkState === 'checking') {
    return <p className="count">Checking your reset link…</p>;
  }

  if (linkState === 'invalid') {
    return (
      <>
        <p className="error" role="alert">
          This password reset link is not valid or has expired.
        </p>
        <p className="count">
          <a href="/forgot-password">Request a new password reset email</a>.
        </p>
      </>
    );
  }

  return (
    <form className="stack" onSubmit={onSubmit}>
      {error && <p className="error" role="alert">{error}</p>}
      <label>
        New password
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
        Confirm new password
        <span className="hint">Enter the same password again.</span>
        <input
          type="password"
          required
          autoComplete="new-password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
        />
        {confirmPassword && confirmPassword !== password && (
          <span className="hint">Those passwords do not match yet.</span>
        )}
        {confirmPassword && confirmPassword === password && password && (
          <span className="hint">Those passwords match.</span>
        )}
      </label>
      <button className="btn" type="submit" disabled={busy}>
        {busy ? 'Saving…' : 'Save new password'}
      </button>
    </form>
  );
}
