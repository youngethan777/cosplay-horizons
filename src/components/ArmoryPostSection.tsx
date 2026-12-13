'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import ArmoryForm from '@/components/ArmoryForm';
import { accountFetch, getBrowserSupabase } from '@/lib/auth-client';

// The posting side of the Armory page. Browsing is for everyone;
// posting needs an account with a finished profile.

type State =
  | { kind: 'loading' }
  | { kind: 'signed-out' }
  | { kind: 'needs-profile' }
  | { kind: 'ready'; looks: { id: number; character: string; series: string }[] };

export default function ArmoryPostSection() {
  const [state, setState] = useState<State>({ kind: 'loading' });
  const [open, setOpen] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      const client = getBrowserSupabase();
      if (!client) {
        if (active) setState({ kind: 'signed-out' });
        return;
      }
      const { data } = await client.auth.getSession();
      if (!active) return;
      if (!data.session) {
        setState({ kind: 'signed-out' });
        return;
      }
      const res = await accountFetch('/api/account/me');
      const json = await res.json().catch(() => ({}));
      if (!active) return;
      if (!json.profile) {
        setState({ kind: 'needs-profile' });
        return;
      }
      const looks = (json.looks ?? [])
        .filter((l: { deletedAt: string | null }) => !l.deletedAt)
        .map((l: { id: number; character: string; series: string }) => ({
          id: l.id,
          character: l.character,
          series: l.series,
        }));
      setState({ kind: 'ready', looks });
    })();
    return () => {
      active = false;
    };
  }, []);

  if (state.kind === 'loading') return null;

  if (state.kind === 'signed-out') {
    return (
      <p className="count">
        Want to post a prop? Posting in the Armory is for account
        holders. <Link href="/signup">Create an account</Link> or{' '}
        <Link href="/login">log in</Link>.
      </p>
    );
  }
  if (state.kind === 'needs-profile') {
    return (
      <p className="count">
        You are logged in. <Link href="/account">Finish your profile</Link>{' '}
        to post a prop.
      </p>
    );
  }
  if (!open) {
    return (
      <p>
        <button type="button" className="btn" onClick={() => setOpen(true)}>
          Post a prop
        </button>
      </p>
    );
  }
  return <ArmoryForm ownLooks={state.looks} />;
}
