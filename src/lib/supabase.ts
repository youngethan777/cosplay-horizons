import { unstable_noStore as noStore } from 'next/cache';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type {
  ArmoryPost,
  Article,
  Cosplay,
  GroupPhoto,
  Profile,
  PublicProfile,
  VariantType,
} from './types';
import { isPropType, isVariantType } from './types';
import { SEEDED_COSPLAYS } from './data';

export const isSupabaseConfigured =
  Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL) &&
  Boolean(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);

/** Browser / server client (anon key only, safe to expose). */
export function getSupabaseClient(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) return null;
  return createClient(url, anonKey);
}

/** Server-only client. Never import this into a client component. */
export function getSupabaseAdminClient(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) return null;
  return createClient(url, serviceKey, { auth: { persistSession: false } });
}

function rowToCosplay(row: Record<string, unknown>): Cosplay {
  // photo_urls is the source of truth; fall back to the legacy photo_url
  // for rows written before the v1.1 migration.
  const photoUrl = (row.photo_url as string | null) ?? null;
  const rawUrls = row.photo_urls;
  const photoUrls: string[] = Array.isArray(rawUrls)
    ? rawUrls.filter((u): u is string => typeof u === 'string' && u.length > 0)
    : photoUrl
      ? [photoUrl]
      : [];
  const variantType: VariantType = isVariantType(row.variant_type)
    ? row.variant_type
    : 'traditional';
  return {
    id: Number(row.id),
    character: String(row.character ?? ''),
    mainSeries: (row.main_series as string | null) ?? null,
    series: String(row.series ?? ''),
    cosplayer: String(row.cosplayer ?? ''),
    cosplayerHandle: String(row.cosplayer_handle ?? ''),
    instagramUrl: String(row.instagram_url ?? ''),
    event: (row.event as string | null) ?? null,
    date: (row.date as string | null) ?? null,
    photographer: (row.photographer as string | null) ?? null,
    photographerUrl: (row.photographer_url as string | null) ?? null,
    photoUrl: photoUrls[0] ?? photoUrl,
    photoUrls,
    hasPhoto: Boolean(row.has_photo) || photoUrls.length > 0,
    variantType,
    variantLabel: (row.variant_label as string | null) ?? null,
    isFavorite: Boolean(row.is_favorite),
    isFirstCosplay: Boolean(row.is_first_cosplay),
    notes: (row.notes as string | null) ?? null,
    // V2 columns. Absent until the V2 migration runs, so default safely.
    description: (row.description as string | null) ?? null,
    isOc: Boolean(row.is_oc),
    ownerId: (row.owner_id as string | null) ?? null,
    flareFirst: Boolean(row.flare_first),
    flareFavorite: Boolean(row.flare_favorite),
  };
}

/**
 * Load approved cosplays. Uses Supabase when configured, otherwise falls
 * back to the seeded local data so Ethan can preview the site before
 * connecting Supabase. When Supabase is configured but the query fails,
 * the result is empty on purpose: the live site must never show seeded
 * preview entries as if they were real.
 */
export async function loadCosplays(): Promise<Cosplay[]> {
  noStore();
  const client = getSupabaseClient();
  if (!client) return SEEDED_COSPLAYS;
  const { data, error } = await client
    .from('cosplays')
    .select('*')
    .eq('status', 'approved')
    .order('id', { ascending: true });
  if (error) {
    // Live site: a database problem must not resurrect the seeded
    // preview entries (some were deleted on purpose). Show an empty
    // result instead and let the pages render their empty states.
    console.error('loadCosplays failed', error.message);
    return [];
  }
  if (!data) return [];
  return data.map(rowToCosplay);
}

export async function loadCosplayById(id: number): Promise<Cosplay | null> {
  const list = await loadCosplays();
  return list.find((c) => c.id === id) ?? null;
}

// ------------------------------------------------------------------ V2 profiles

export function rowToProfile(row: Record<string, unknown>): Profile {
  return {
    id: String(row.id),
    authUserId: (row.auth_user_id as string | null) ?? null,
    slug: String(row.slug ?? ''),
    displayName: String(row.display_name ?? ''),
    socialUrl: (row.social_url as string | null) ?? null,
    socialPlatform: (row.social_platform as string | null) ?? null,
    bio: (row.bio as string | null) ?? null,
    avatarUrl: (row.avatar_url as string | null) ?? null,
    bannerUrl: (row.banner_url as string | null) ?? null,
    profilePublic: row.profile_public !== false,
    claimVerifiedAt: (row.claim_verified_at as string | null) ?? null,
    mostCosplayedOff: Boolean(row.most_cosplayed_off),
    mostRecentOff: Boolean(row.most_recent_off),
    deletedAt: (row.deleted_at as string | null) ?? null,
    deletionMode:
      row.deletion_mode === 'leave' || row.deletion_mode === 'delete-all'
        ? row.deletion_mode
        : null,
    createdAt: (row.created_at as string | null) ?? null,
  };
}

/** Preview fallback profile for Ethan's seeded looks. */
export const SEEDED_PROFILE: Profile = {
  id: 'seed-camel438',
  authUserId: null,
  slug: 'camel438',
  displayName: 'Camel438',
  socialUrl: 'https://www.instagram.com/camelcosplays',
  socialPlatform: 'instagram',
  bio: null,
  avatarUrl: null,
  bannerUrl: null,
  profilePublic: true,
  claimVerifiedAt: null,
  mostCosplayedOff: false,
  mostRecentOff: false,
  deletedAt: null,
  deletionMode: null,
  createdAt: null,
};

function seededPublicProfiles(): PublicProfile[] {
  return [
    {
      slug: SEEDED_PROFILE.slug,
      displayName: SEEDED_PROFILE.displayName,
      socialUrl: SEEDED_PROFILE.socialUrl,
      avatarUrl: null,
      lookCount: SEEDED_COSPLAYS.length,
    },
  ];
}

/**
 * Public profiles for search results and the Cosplayers A to Z index.
 * Only profiles the holder left public, with at least one live look
 * (profiles turn on after the first claimed live look).
 */
export async function loadPublicProfiles(): Promise<PublicProfile[]> {
  noStore();
  const client = getSupabaseClient();
  if (!client) return seededPublicProfiles();
  const { data, error } = await client
    .from('profiles')
    .select('id, slug, display_name, social_url, avatar_url')
    .eq('profile_public', true)
    .is('deleted_at', null)
    .order('display_name', { ascending: true });
  if (error || !data) return seededPublicProfiles();
  const cosplays = await loadCosplays();
  const counts = new Map<string, number>();
  for (const c of cosplays) {
    if (c.ownerId) counts.set(c.ownerId, (counts.get(c.ownerId) ?? 0) + 1);
  }
  const profiles: PublicProfile[] = [];
  for (const row of data as Record<string, unknown>[]) {
    const lookCount = counts.get(String(row.id)) ?? 0;
    if (lookCount === 0) continue;
    profiles.push({
      slug: String(row.slug),
      displayName: String(row.display_name),
      socialUrl: (row.social_url as string | null) ?? null,
      avatarUrl: (row.avatar_url as string | null) ?? null,
      lookCount,
    });
  }
  return profiles;
}

/** One public profile by slug, or null. */
export async function loadProfileBySlug(slug: string): Promise<Profile | null> {
  noStore();
  const client = getSupabaseClient();
  if (!client) return slug === SEEDED_PROFILE.slug ? SEEDED_PROFILE : null;
  const { data, error } = await client
    .from('profiles')
    .select('*')
    .eq('slug', slug)
    .eq('profile_public', true)
    .is('deleted_at', null)
    .maybeSingle();
  if (error || !data) {
    return slug === SEEDED_PROFILE.slug && !isSupabaseConfigured
      ? SEEDED_PROFILE
      : null;
  }
  return rowToProfile(data as Record<string, unknown>);
}

/**
 * A profile by its row id, using the admin client so flare toggles can
 * be read even when the holder turned the public profile off.
 * Server-side only.
 */
export async function loadProfileById(id: string): Promise<Profile | null> {
  noStore();
  if (id === SEEDED_PROFILE.id) return SEEDED_PROFILE;
  const client = getSupabaseAdminClient() ?? getSupabaseClient();
  if (!client) return null;
  const { data, error } = await client
    .from('profiles')
    .select('*')
    .eq('id', id)
    .maybeSingle();
  if (error || !data) return null;
  return rowToProfile(data as Record<string, unknown>);
}

/** Live looks that belong to a profile. */
export async function loadProfileLooks(profile: Profile): Promise<Cosplay[]> {
  const all = await loadCosplays();
  if (profile.id === SEEDED_PROFILE.id) {
    return all.filter((c) => c.cosplayer === SEEDED_PROFILE.displayName);
  }
  return all.filter((c) => c.ownerId === profile.id);
}

// ------------------------------------------------------------------ V2 Armory

function rowToArmoryPost(
  row: Record<string, unknown>,
  ownerSlug: string | null,
): ArmoryPost {
  const rawUrls = row.photo_urls;
  const photoUrls: string[] = Array.isArray(rawUrls)
    ? rawUrls.filter((u): u is string => typeof u === 'string' && u.length > 0)
    : [];
  return {
    id: Number(row.id),
    profileId: (row.profile_id as string | null) ?? null,
    cosplayer: String(row.cosplayer ?? ''),
    ownerSlug,
    propName: String(row.prop_name ?? ''),
    propType: isPropType(row.prop_type) ? row.prop_type : 'accessory',
    character: (row.character as string | null) ?? null,
    series: (row.series as string | null) ?? null,
    cosplayId: row.cosplay_id != null ? Number(row.cosplay_id) : null,
    photoUrls,
    description: (row.description as string | null) ?? null,
    createdAt: (row.created_at as string | null) ?? null,
  };
}

export async function loadArmoryPosts(): Promise<ArmoryPost[]> {
  noStore();
  const client = getSupabaseClient();
  if (!client) return [];
  const { data, error } = await client
    .from('armory_posts')
    .select('*')
    .eq('status', 'approved')
    .is('deleted_at', null)
    .order('id', { ascending: false });
  if (error || !data) return [];
  // Resolve owner slugs for linking, best effort.
  const slugs = new Map<string, string>();
  const profileIds = Array.from(
    new Set(
      (data as Record<string, unknown>[])
        .map((r) => r.profile_id)
        .filter((v): v is string => typeof v === 'string'),
    ),
  );
  if (profileIds.length > 0) {
    const { data: profiles } = await client
      .from('profiles')
      .select('id, slug')
      .in('id', profileIds)
      .eq('profile_public', true)
      .is('deleted_at', null);
    for (const p of (profiles ?? []) as Record<string, unknown>[]) {
      slugs.set(String(p.id), String(p.slug));
    }
  }
  return (data as Record<string, unknown>[]).map((row) =>
    rowToArmoryPost(
      row,
      row.profile_id ? (slugs.get(String(row.profile_id)) ?? null) : null,
    ),
  );
}

export async function loadArmoryPostById(id: number): Promise<ArmoryPost | null> {
  const list = await loadArmoryPosts();
  return list.find((p) => p.id === id) ?? null;
}

export async function loadArmoryPostsForProfile(
  profile: Profile,
): Promise<ArmoryPost[]> {
  const all = await loadArmoryPosts();
  if (profile.id === SEEDED_PROFILE.id) return [];
  return all.filter((p) => p.profileId === profile.id);
}

// ------------------------------------------------------------------ V2 articles and group photos

export async function loadArticlesForProfile(profile: Profile): Promise<Article[]> {
  noStore();
  const client = getSupabaseClient();
  if (!client || profile.id === SEEDED_PROFILE.id) return [];
  const { data, error } = await client
    .from('articles')
    .select('*')
    .eq('profile_id', profile.id)
    .eq('status', 'published')
    .is('deleted_at', null)
    .order('created_at', { ascending: false });
  if (error || !data) return [];
  return (data as Record<string, unknown>[]).map((row) => ({
    id: Number(row.id),
    profileId: (row.profile_id as string | null) ?? null,
    title: String(row.title ?? ''),
    body: String(row.body ?? ''),
    createdAt: (row.created_at as string | null) ?? null,
    updatedAt: (row.updated_at as string | null) ?? null,
  }));
}

export async function loadGroupPhotosForProfile(
  profile: Profile,
): Promise<GroupPhoto[]> {
  noStore();
  const client = getSupabaseClient();
  if (!client || profile.id === SEEDED_PROFILE.id) return [];
  const { data, error } = await client
    .from('group_photos')
    .select('*')
    .eq('profile_id', profile.id)
    .is('deleted_at', null)
    .order('created_at', { ascending: true });
  if (error || !data) return [];
  return (data as Record<string, unknown>[]).map((row) => ({
    id: Number(row.id),
    profileId: (row.profile_id as string | null) ?? null,
    photoUrl: String(row.photo_url ?? ''),
    caption: (row.caption as string | null) ?? null,
    createdAt: (row.created_at as string | null) ?? null,
  }));
}
