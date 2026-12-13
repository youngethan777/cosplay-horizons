import { NextResponse } from 'next/server';
import type { SupabaseClient, User } from '@supabase/supabase-js';
import { getSupabaseAdminClient } from './supabase';
import { rowToProfile } from './supabase';
import type { Profile } from './types';

// Server-only account helpers for the /api/account routes.
// The browser sends its Supabase Auth access token as a Bearer token.
// The token is verified with the admin client, then the caller's
// profile row is loaded with the service role. Nothing here trusts a
// profile id sent by the client.

export type AuthedAccount = {
  user: User;
  profile: Profile | null;
  admin: SupabaseClient;
};

export async function getAuthedAccount(
  req: Request,
): Promise<
  | { account: AuthedAccount; error: null }
  | { account: null; error: NextResponse }
> {
  const admin = getSupabaseAdminClient();
  if (!admin) {
    return {
      account: null,
      error: NextResponse.json(
        { error: 'Accounts are not configured yet.' },
        { status: 503 },
      ),
    };
  }
  const auth = req.headers.get('authorization');
  const match = auth ? /^Bearer\s+(.+)$/i.exec(auth.trim()) : null;
  const token = match ? match[1].trim() : '';
  if (!token) {
    return {
      account: null,
      error: NextResponse.json(
        { error: 'Please log in first.' },
        { status: 401 },
      ),
    };
  }
  const { data, error } = await admin.auth.getUser(token);
  if (error || !data.user) {
    return {
      account: null,
      error: NextResponse.json(
        { error: 'That log in session is not valid. Please log in again.' },
        { status: 401 },
      ),
    };
  }
  const { data: profileRow } = await admin
    .from('profiles')
    .select('*')
    .eq('auth_user_id', data.user.id)
    .maybeSingle();
  return {
    account: {
      user: data.user,
      profile: profileRow ? rowToProfile(profileRow) : null,
      admin,
    },
    error: null,
  };
}

/** Like getAuthedAccount, but the caller must already have a profile. */
export async function requireProfile(
  req: Request,
): Promise<
  | { account: AuthedAccount & { profile: Profile }; error: null }
  | { account: null; error: NextResponse }
> {
  const { account, error } = await getAuthedAccount(req);
  if (error) return { account: null, error };
  if (!account.profile) {
    return {
      account: null,
      error: NextResponse.json(
        { error: 'Please finish setting up your profile first.' },
        { status: 409 },
      ),
    };
  }
  if (account.profile.deletedAt) {
    return {
      account: null,
      error: NextResponse.json(
        { error: 'This account is scheduled for deletion. Restore it from your account page to keep using it.' },
        { status: 403 },
      ),
    };
  }
  return {
    account: account as AuthedAccount & { profile: Profile },
    error: null,
  };
}

/** Insert a message into an account inbox. Never throws. */
export async function sendAccountMessage(
  admin: SupabaseClient,
  profileId: string,
  kind: string,
  subject: string,
  body: string,
  relatedCosplayId: number | null = null,
): Promise<void> {
  try {
    await admin.from('account_messages').insert({
      profile_id: profileId,
      kind,
      subject,
      body,
      related_cosplay_id: relatedCosplayId,
    });
  } catch {
    // A message failure must never fail the action that caused it.
  }
}

/** URL safe slug from a display name, with a numeric suffix if taken. */
export async function uniqueSlug(
  admin: SupabaseClient,
  displayName: string,
): Promise<string> {
  const base =
    displayName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'cosplayer';
  let slug = base;
  for (let i = 2; i < 100; i++) {
    const { data } = await admin
      .from('profiles')
      .select('id')
      .eq('slug', slug)
      .maybeSingle();
    if (!data) return slug;
    slug = `${base}-${i}`;
  }
  return `${base}-${Date.now()}`;
}
