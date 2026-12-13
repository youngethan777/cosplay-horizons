import { NextResponse } from 'next/server';
import { getAuthedAccount } from '@/lib/auth-server';

// Account deletion, with Ethan's choice built in:
//   mode 'leave': the account closes and its looks stay up as guest
//     entries (ownership cleared). Armory posts stay up the same way.
//   mode 'delete-all': the account closes and everything of theirs is
//     soft deleted with it.
// Either way the deletion is soft for 30 days. The profile row keeps
// deleted_at and deletion_mode so /api/account/restore can undo the
// whole thing inside the window. Articles and group photos belong to
// the profile page, so they are soft deleted in both modes and come
// back on restore.

export async function POST(req: Request) {
  const { account, error } = await getAuthedAccount(req);
  if (error) return error;
  const { admin, profile } = account;
  if (!profile) {
    return NextResponse.json(
      { error: 'There is no profile to delete.' },
      { status: 409 },
    );
  }
  if (profile.deletedAt) {
    return NextResponse.json(
      { error: 'This account is already scheduled for deletion.' },
      { status: 409 },
    );
  }
  let body: Record<string, unknown> = {};
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: 'Body must be JSON.' }, { status: 400 });
  }
  const mode = body.mode === 'delete-all' ? 'delete-all' : body.mode === 'leave' ? 'leave' : null;
  if (!mode) {
    return NextResponse.json(
      { error: 'Please choose: leave your looks as guest posts, or delete everything.' },
      { status: 400 },
    );
  }
  const now = new Date().toISOString();

  if (mode === 'leave') {
    await admin
      .from('cosplays')
      .update({ owner_id: null, flare_first: false, flare_favorite: false, pending_changes: null })
      .eq('owner_id', profile.id);
    await admin
      .from('armory_posts')
      .update({ profile_id: null })
      .eq('profile_id', profile.id);
  } else {
    await admin
      .from('cosplays')
      .update({ status: 'hidden', deleted_at: now })
      .eq('owner_id', profile.id);
    await admin
      .from('armory_posts')
      .update({ status: 'hidden', deleted_at: now })
      .eq('profile_id', profile.id);
  }
  await admin
    .from('articles')
    .update({ status: 'hidden', deleted_at: now })
    .eq('profile_id', profile.id);
  await admin
    .from('group_photos')
    .update({ deleted_at: now })
    .eq('profile_id', profile.id);

  const { error: updateError } = await admin
    .from('profiles')
    .update({ deleted_at: now, deletion_mode: mode })
    .eq('id', profile.id);
  if (updateError) {
    return NextResponse.json(
      { error: 'Could not delete your account. Please try again.' },
      { status: 500 },
    );
  }
  return NextResponse.json({
    ok: true,
    message:
      'Your account is scheduled for deletion. You can restore it within 30 days by logging in and choosing Restore on your account page.',
  });
}
