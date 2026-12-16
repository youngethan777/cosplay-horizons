import { NextResponse } from 'next/server';
import { requireAdmin, adminClientOr503 } from '@/lib/admin-auth';

// Full data export for backups (Dec 15, 2026). Returns every row of
// every application table plus a photo inventory, as one JSON document.
// The weekly backup job saves this file off site. Protected by the
// admin secret like every other admin route; never linked publicly.

const TABLES = [
  'cosplays',
  'submissions',
  'takedown_requests',
  'contact_messages',
  'profiles',
  'account_messages',
  'claim_requests',
  'group_photos',
  'armory_posts',
  'articles',
] as const;

const PHOTO_FOLDERS = ['submissions', 'avatars', 'banners', 'group-photos', 'armory'];

export async function GET(req: Request) {
  const denied = requireAdmin(req);
  if (denied) return denied;
  const { client, error } = adminClientOr503();
  if (error) return error;

  const tables: Record<string, unknown[]> = {};
  const counts: Record<string, number> = {};
  for (const table of TABLES) {
    const { data, error: tableError } = await client
      .from(table)
      .select('*');
    if (tableError) {
      return NextResponse.json(
        { error: `Export failed at table ${table}: ${tableError.message}` },
        { status: 500 },
      );
    }
    tables[table] = data ?? [];
    counts[table] = (data ?? []).length;
  }

  // Photo inventory: file names per storage folder, so a backup can
  // fetch any photo that is not already saved locally.
  const storage: Record<string, string[]> = {};
  for (const folder of PHOTO_FOLDERS) {
    const { data, error: listError } = await client.storage
      .from('cosplay-photos')
      .list(folder, { limit: 1000 });
    storage[folder] = listError
      ? []
      : (data ?? []).map((entry) => `${folder}/${entry.name}`);
  }

  // Every public photo URL referenced by a row, for cross checking.
  const photoUrls = new Set<string>();
  for (const row of tables.cosplays as Record<string, unknown>[]) {
    const urls = row.photo_urls;
    if (Array.isArray(urls)) {
      for (const u of urls) if (typeof u === 'string') photoUrls.add(u);
    }
    if (typeof row.photo_url === 'string') photoUrls.add(row.photo_url);
  }
  for (const row of tables.armory_posts as Record<string, unknown>[]) {
    const urls = row.photo_urls;
    if (Array.isArray(urls)) {
      for (const u of urls) if (typeof u === 'string') photoUrls.add(u);
    }
  }

  return NextResponse.json({
    ok: true,
    exportedAt: new Date().toISOString(),
    counts,
    tables,
    storage,
    photoUrls: Array.from(photoUrls).sort(),
  });
}
