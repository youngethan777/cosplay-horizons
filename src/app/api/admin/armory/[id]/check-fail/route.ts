import { NextResponse } from 'next/server';
import { requireAdmin, adminClientOr503 } from '@/lib/admin-auth';
import { sendAccountMessage } from '@/lib/auth-server';

// Fail an Armory post in the post check: hide it and message the
// account with the reason. Body: { reason }. The most common reason
// will be the cover photo rule: the cover must show only the prop.

export async function POST(
  req: Request,
  { params }: { params: { id: string } },
) {
  const denied = requireAdmin(req);
  if (denied) return denied;
  const { client, error } = adminClientOr503();
  if (error) return error;

  const armoryId = Number(params.id);
  if (!Number.isInteger(armoryId)) {
    return NextResponse.json({ error: 'Armory id must be a number.' }, { status: 400 });
  }
  let body: Record<string, unknown> = {};
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: 'Body must be JSON.' }, { status: 400 });
  }
  const reason = typeof body.reason === 'string' ? body.reason.trim() : '';
  if (!reason) {
    return NextResponse.json(
      { error: 'A reason is required. It is sent to the account.' },
      { status: 400 },
    );
  }
  const { data: post } = await client
    .from('armory_posts')
    .select('id, prop_name, profile_id')
    .eq('id', armoryId)
    .maybeSingle();
  if (!post) {
    return NextResponse.json({ error: 'Armory post not found.' }, { status: 404 });
  }
  const { error: updateError } = await client
    .from('armory_posts')
    .update({ status: 'hidden', post_check_status: 'failed' })
    .eq('id', armoryId);
  if (updateError) {
    return NextResponse.json({ error: 'Could not hide the Armory post.' }, { status: 500 });
  }
  if (post.profile_id) {
    await sendAccountMessage(
      client,
      String(post.profile_id),
      'check_failed',
      `Your Armory post "${post.prop_name}" was hidden after a check`,
      `Your Armory post "${post.prop_name}" did not pass the regular check and has been hidden. Reason: ${reason}. You can fix the problem and post again, or use the Contact page if you think this was a mistake.`,
    );
  }
  return NextResponse.json({ ok: true, armoryId, postCheckStatus: 'failed' });
}
