import { NextResponse } from 'next/server';
import { requireAdmin, adminClientOr503 } from '@/lib/admin-auth';

// Restore a soft deleted account by profile id, inside the 30 day
// window. Mirrors /api/account/restore for the case where the holder
// cannot log in. Body is ignored.

const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;

export async function POST(
  req: Request,
  { params }: { params: { id: string } },
) {
  const denied = requireAdmin(req);
  if (denied) return denied;
  const { client, error } = adminClientOr503();
  if (error) return error;

  const { data: profile } = await client
    .from('profiles')
    .select('id, deleted_at, deletion_mode')
    .eq('id', params.id)
    .maybeSingle();
  if (!profile) {
    return NextResponse.json({ error: 'Account not found.' }, { status: 404 });
  }
  if (!profile.deleted_at) {
    return NextResponse.json({
      ok: true,
      note: 'This account is not deleted, nothing to restore.',
    });
  }
  const deletedTime = new Date(profile.deleted_at as string).getTime();
  if (Date.now() - deletedTime > THIRTY_DAYS_MS) {
    return NextResponse.json(
      { error: 'The 30 day recovery window for this account has passed.' },
      { status: 410 },
    );
  }
  const windowStart = new Date(deletedTime - 60_000).toISOString();
  const windowEnd = new Date(deletedTime + 60_000).toISOString();
  if (profile.deletion_mode === 'delete-all') {
    await client
      .from('cosplays')
      .update({ status: 'approved', deleted_at: null })
      .eq('owner_id', params.id)
      .gte('deleted_at', windowStart)
      .lte('deleted_at', windowEnd);
    await client
      .from('armory_posts')
      .update({ status: 'approved', deleted_at: null })
      .eq('profile_id', params.id)
      .gte('deleted_at', windowStart)
      .lte('deleted_at', windowEnd);
  }
  await client
    .from('articles')
    .update({ status: 'published', deleted_at: null })
    .eq('profile_id', params.id)
    .gte('deleted_at', windowStart)
    .lte('deleted_at', windowEnd);
  await client
    .from('group_photos')
    .update({ deleted_at: null })
    .eq('profile_id', params.id)
    .gte('deleted_at', windowStart)
    .lte('deleted_at', windowEnd);
  const { error: updateError } = await client
    .from('profiles')
    .update({ deleted_at: null, deletion_mode: null })
    .eq('id', params.id);
  if (updateError) {
    return NextResponse.json({ error: 'Could not restore the account.' }, { status: 500 });
  }
  return NextResponse.json({ ok: true, profileId: params.id, restored: true });
}
