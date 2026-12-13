import { NextResponse } from 'next/server';
import { getAuthedAccount } from '@/lib/auth-server';

// Restore a soft deleted account within 30 days. Works while logged
// in even though the profile is deleted, because deletion here is a
// state on the profile, not a removed login. If the deletion mode was
// 'delete-all', the looks, Armory posts, articles, and group photos
// that were deleted at the same time come back too. In 'leave' mode
// the looks and Armory posts stayed public as guest entries and are
// not reattached; only the profile features come back.

const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;

export async function POST(req: Request) {
  const { account, error } = await getAuthedAccount(req);
  if (error) return error;
  const { admin, profile } = account;
  if (!profile || !profile.deletedAt) {
    return NextResponse.json(
      { error: 'This account is not scheduled for deletion.' },
      { status: 409 },
    );
  }
  const deletedTime = new Date(profile.deletedAt).getTime();
  if (Date.now() - deletedTime > THIRTY_DAYS_MS) {
    return NextResponse.json(
      { error: 'The 30 day recovery window for this account has passed.' },
      { status: 410 },
    );
  }
  // Rows deleted in the same action carry a deleted_at within a
  // minute of the profile's.
  const windowStart = new Date(deletedTime - 60_000).toISOString();
  const windowEnd = new Date(deletedTime + 60_000).toISOString();

  if (profile.deletionMode === 'delete-all') {
    await admin
      .from('cosplays')
      .update({ status: 'approved', deleted_at: null })
      .eq('owner_id', profile.id)
      .gte('deleted_at', windowStart)
      .lte('deleted_at', windowEnd);
    await admin
      .from('armory_posts')
      .update({ status: 'approved', deleted_at: null })
      .eq('profile_id', profile.id)
      .gte('deleted_at', windowStart)
      .lte('deleted_at', windowEnd);
  }
  await admin
    .from('articles')
    .update({ status: 'published', deleted_at: null })
    .eq('profile_id', profile.id)
    .gte('deleted_at', windowStart)
    .lte('deleted_at', windowEnd);
  await admin
    .from('group_photos')
    .update({ deleted_at: null })
    .eq('profile_id', profile.id)
    .gte('deleted_at', windowStart)
    .lte('deleted_at', windowEnd);

  const { error: updateError } = await admin
    .from('profiles')
    .update({ deleted_at: null, deletion_mode: null })
    .eq('id', profile.id);
  if (updateError) {
    return NextResponse.json(
      { error: 'Could not restore your account. Please try again.' },
      { status: 500 },
    );
  }
  return NextResponse.json({
    ok: true,
    message: 'Welcome back. Your account has been restored.',
  });
}
