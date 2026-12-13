'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { getBrowserSupabase } from '@/lib/auth-client';

// Auth aware nav links: Log in when signed out, My Account and
// Log out when signed in. Renders the signed out state first so the
// server markup and first paint agree.

export default function NavAccount() {
  const [signedIn, setSignedIn] = useState(false);

  useEffect(() => {
    const client = getBrowserSupabase();
    if (!client) return;
    let active = true;
    client.auth.getSession().then(({ data }) => {
      if (active) setSignedIn(Boolean(data.session));
    });
    const { data: sub } = client.auth.onAuthStateChange((_event, session) => {
      setSignedIn(Boolean(session));
    });
    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  async function logOut() {
    const client = getBrowserSupabase();
    if (client) await client.auth.signOut();
    window.location.href = '/';
  }

  if (!signedIn) {
    return <Link href="/login">Log in</Link>;
  }
  return (
    <>
      <Link href="/account">My Account</Link>
      <button type="button" className="nav-button" onClick={logOut}>
        Log out
      </button>
    </>
  );
}
