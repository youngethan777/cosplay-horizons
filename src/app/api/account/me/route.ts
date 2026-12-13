import { NextResponse } from 'next/server';
import { getAuthedAccount, uniqueSlug } from '@/lib/auth-server';
import { computeBadges, normalizeName } from '@/lib/badges';
import { rowToProfile } from '@/lib/supabase';
import type { Cosplay } from '@/lib/types';
import { isVariantType } from '@/lib/types';

// The account hub: profile creation, the "me" payload the dashboard
// and badges page run on, and profile settings updates.

export async function POST(req: Request) {
  const { account, error } = await getAuthedAccount(req);
  if (error) return error;
  if (account.profile) {
    return NextResponse.json({ ok: true, profile: account.profile, note: 'Profile already exists.' });
  }
  let body: Record<string, unknown> = {};
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: 'Body must be JSON.' }, { status: 400 });
  }
  const displayName = String(body.displayName ?? '').trim();
  if (displayName.length < 2 || displayName.length > 60) {
    return NextResponse.json(
      { error: 'Please pick a display name between 2 and 60 characters.' },
      { status: 400 },
    );
  }
  const slug = await uniqueSlug(account.admin, displayName);
  const { data, error: insertError } = await account.admin
    .from('profiles')
    .insert({
      auth_user_id: account.user.id,
      slug,
      display_name: displayName,
    })
    .select('*')
    .single();
  if (insertError || !data) {
    return NextResponse.json(
      { error: 'Could not create your profile. Please try again.' },
      { status: 500 },
    );
  }
  return NextResponse.json({ ok: true, profile: rowToProfile(data as Record<string, unknown>) });
}

function rowToOwnCosplay(row: Record<string, unknown>) {
  return {
    id: Number(row.id),
    character: String(row.character ?? ''),
    series: String(row.series ?? ''),
    mainSeries: (row.main_series as string | null) ?? null,
    event: (row.event as string | null) ?? null,
    date: (row.date as string | null) ?? null,
    status: String(row.status ?? ''),
    photoUrls: Array.isArray(row.photo_urls)
      ? (row.photo_urls as unknown[]).filter(
          (u): u is string => typeof u === 'string' && u.length > 0,
        )
      : [],
    variantType: isVariantType(row.variant_type) ? row.variant_type : 'traditional',
    variantLabel: (row.variant_label as string | null) ?? null,
    description: (row.description as string | null) ?? null,
    isOc: Boolean(row.is_oc),
    flareFirst: Boolean(row.flare_first),
    flareFavorite: Boolean(row.flare_favorite),
    pendingChanges: (row.pending_changes as Record<string, unknown> | null) ?? null,
    postCheckStatus: String(row.post_check_status ?? 'not_required'),
    deletedAt: (row.deleted_at as string | null) ?? null,
  };
}

export async function GET(req: Request) {
  const { account, error } = await getAuthedAccount(req);
  if (error) return error;
  const { admin, profile } = account;
  if (!profile) {
    return NextResponse.json({ ok: true, profile: null });
  }

  const [looksRes, messagesRes, armoryRes, articlesRes, groupRes] =
    await Promise.all([
      admin
        .from('cosplays')
        .select('*')
        .eq('owner_id', profile.id)
        .order('id', { ascending: true }),
      admin
        .from('account_messages')
        .select('*')
        .eq('profile_id', profile.id)
        .order('created_at', { ascending: false })
        .limit(50),
      admin
        .from('armory_posts')
        .select('*')
        .eq('profile_id', profile.id)
        .is('deleted_at', null)
        .order('id', { ascending: false }),
      admin
        .from('articles')
        .select('*')
        .eq('profile_id', profile.id)
        .is('deleted_at', null)
        .order('created_at', { ascending: false }),
      admin
        .from('group_photos')
        .select('*')
        .eq('profile_id', profile.id)
        .is('deleted_at', null)
        .order('created_at', { ascending: true }),
    ]);

  const ownRows = (looksRes.data ?? []) as Record<string, unknown>[];
  const liveLooks = ownRows
    .filter((r) => r.status === 'approved' && !r.deleted_at)
    .map((r) => rowToOwnCosplay(r)) as unknown as Cosplay[];
  const uniqueCharacters = new Set(
    liveLooks.map((l) => normalizeName(l.character)),
  ).size;
  const variantCounts = new Map<string, Set<string>>();
  for (const look of liveLooks) {
    const key = normalizeName(look.character);
    if (!variantCounts.has(key)) variantCounts.set(key, new Set());
    variantCounts
      .get(key)!
      .add(`${look.variantType}|${normalizeName(look.variantLabel ?? '')}`);
  }
  const maxVariantCount = Math.max(
    0,
    ...Array.from(variantCounts.values()).map((s) => s.size),
  );

  return NextResponse.json({
    ok: true,
    profile,
    looks: ownRows.map(rowToOwnCosplay),
    messages: (messagesRes.data ?? []).map((m) => ({
      id: String(m.id),
      kind: String(m.kind ?? 'system'),
      subject: String(m.subject ?? ''),
      body: String(m.body ?? ''),
      relatedCosplayId:
        m.related_cosplay_id != null ? Number(m.related_cosplay_id) : null,
      readAt: (m.read_at as string | null) ?? null,
      createdAt: (m.created_at as string | null) ?? null,
    })),
    armoryPosts: armoryRes.data ?? [],
    articles: articlesRes.data ?? [],
    groupPhotos: groupRes.data ?? [],
    badges: computeBadges(liveLooks),
    stats: { uniqueCharacterCount: uniqueCharacters, maxVariantCount, liveLookCount: liveLooks.length },
  });
}

export async function PATCH(req: Request) {
  const { account, error } = await getAuthedAccount(req);
  if (error) return error;
  const profile = account.profile;
  if (!profile) {
    return NextResponse.json(
      { error: 'Please finish setting up your profile first.' },
      { status: 409 },
    );
  }
  let body: Record<string, unknown> = {};
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: 'Body must be JSON.' }, { status: 400 });
  }
  const updates: Record<string, unknown> = {};
  if (typeof body.displayName === 'string') {
    const name = body.displayName.trim();
    if (name.length < 2 || name.length > 60) {
      return NextResponse.json(
        { error: 'Please pick a display name between 2 and 60 characters.' },
        { status: 400 },
      );
    }
    updates.display_name = name;
  }
  if (body.bio === null || typeof body.bio === 'string') {
    const bio = (body.bio ?? '').toString().trim();
    if (bio.length > 500) {
      return NextResponse.json(
        { error: 'Please keep your bio to 500 characters or fewer.' },
        { status: 400 },
      );
    }
    updates.bio = bio || null;
  }
  if (typeof body.profilePublic === 'boolean') {
    updates.profile_public = body.profilePublic;
  }
  if (typeof body.mostCosplayedOff === 'boolean') {
    updates.most_cosplayed_off = body.mostCosplayedOff;
  }
  if (typeof body.mostRecentOff === 'boolean') {
    updates.most_recent_off = body.mostRecentOff;
  }
  if (Object.keys(updates).length === 0) {
    return NextResponse.json(
      { error: 'Nothing to update.' },
      { status: 400 },
    );
  }
  const { data, error: updateError } = await account.admin
    .from('profiles')
    .update(updates)
    .eq('id', profile.id)
    .select('*')
    .single();
  if (updateError || !data) {
    return NextResponse.json(
      { error: 'Could not save your changes. Please try again.' },
      { status: 500 },
    );
  }
  return NextResponse.json({ ok: true, profile: rowToProfile(data as Record<string, unknown>) });
}
