'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import SubmitForm from '@/components/SubmitForm';
import { accountFetch, getBrowserSupabase } from '@/lib/auth-client';

// The Submission page starts with a choice (Ethan, Dec 2026): post as
// a guest, with review before it appears, or post with an account,
// which goes live right away. Signed in holders with a finished
// profile get the account form inline; everyone else gets pointed to
// log in or create an account first.

type State =
  | { kind: 'loading' }
  | { kind: 'choice' }
  | { kind: 'guest' }
  | { kind: 'account-ready'; profileName: string; socialUrl: string | null }
  | { kind: 'needs-login' }
  | { kind: 'needs-profile' };

export default function SubmitChoice() {
  const [state, setState] = useState<State>({ kind: 'loading' });

  useEffect(() => {
    let active = true;
    (async () => {
      const client = getBrowserSupabase();
      if (!client) {
        if (active) setState({ kind: 'choice' });
        return;
      }
      const { data } = await client.auth.getSession();
      if (!active) return;
      if (!data.session) {
        setState({ kind: 'choice' });
        return;
      }
      const res = await accountFetch('/api/account/me');
      const json = await res.json().catch(() => ({}));
      if (!active) return;
      if (json.profile) {
        setState({
          kind: 'account-ready',
          profileName: json.profile.displayName,
          socialUrl: json.profile.socialUrl ?? null,
        });
      } else {
        setState({ kind: 'needs-profile' });
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  if (state.kind === 'loading') {
    return <p className="count">Loading…</p>;
  }

  if (state.kind === 'guest') {
    return (
      <>
        <p>
          <button type="button" className="btn secondary" onClick={() => setState({ kind: 'choice' })}>
            ← Back to the choice
          </button>
        </p>
        <h3>Post as a guest</h3>
        <p style={{ maxWidth: '68ch' }}>
          Guest submissions are reviewed before they appear in the gallery.
          Thank you for your patience.
        </p>
        <SubmitForm mode="guest" />
      </>
    );
  }

  if (state.kind === 'account-ready') {
    const s = state;
    return (
      <>
        <p>
          <button type="button" className="btn secondary" onClick={() => setState({ kind: 'choice' })}>
            ← Back to the choice
          </button>
        </p>
        <h3>Post with your account</h3>
        <p style={{ maxWidth: '68ch' }}>
          Account posts go live right away. They still go through the
          regular check after posting.
        </p>
        <SubmitForm
          mode="account"
          profileName={s.profileName}
          profileSocialUrl={s.socialUrl}
        />
      </>
    );
  }

  return (
    <div className="choice-grid">
      <div className="choice-card">
        <h3>Post as a guest</h3>
        <p>
          No account needed. Your submission is reviewed before it appears
          in the gallery.
        </p>
        <button type="button" className="btn" onClick={() => setState({ kind: 'guest' })}>
          Post as a guest
        </button>
      </div>
      <div className="choice-card">
        <h3>Post with an account</h3>
        <p>
          Account posts go live right away, and you can edit, hide, or
          delete your looks yourself, earn badges, and post in the Armory.
        </p>
        {state.kind === 'needs-profile' ? (
          <>
            <p>You are logged in. Finish your profile first, then you can post with your account.</p>
            <Link className="btn" href="/account">Finish my profile</Link>
          </>
        ) : state.kind === 'needs-login' ? (
          <Link className="btn" href="/login">Log in</Link>
        ) : (
          <div className="confirmation-actions">
            <Link className="btn" href="/signup">Create an account</Link>
            <Link className="btn secondary" href="/login">Log in</Link>
          </div>
        )}
      </div>
    </div>
  );
}
