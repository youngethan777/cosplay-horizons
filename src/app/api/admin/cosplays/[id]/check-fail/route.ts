import { NextResponse } from 'next/server';
import { requireAdmin, adminClientOr503 } from '@/lib/admin-auth';
import { sendAccountMessage } from '@/lib/auth-server';

// Fail an account posted look in the post check: hide it right away
// and send the account a message with the reason. Body: { reason }.
// The reason is required, because the account holder is told exactly
// why, per Ethan's V2 decisions.

export async function POST(
  req: Request,
  { params }: { params: { id: string } },
) {
  const denied = requireAdmin(req);
  if (denied) return denied;
  const { client, error } = adminClientOr503();
  if (error) return error;

  const cosplayId = Number(params.id);
  if (!Number.isInteger(cosplayId)) {
    return NextResponse.json({ error: 'Cosplay id must be a number.' }, { status: 400 });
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

  const { data: cosplay } = await client
    .from('cosplays')
    .select('id, character, owner_id')
    .eq('id', cosplayId)
    .maybeSingle();
  if (!cosplay) {
    return NextResponse.json({ error: 'Cosplay not found.' }, { status: 404 });
  }
  const { error: updateError } = await client
    .from('cosplays')
    .update({ status: 'hidden', post_check_status: 'failed' })
    .eq('id', cosplayId);
  if (updateError) {
    return NextResponse.json({ error: 'Could not hide the cosplay.' }, { status: 500 });
  }
  if (cosplay.owner_id) {
    await sendAccountMessage(
      client,
      String(cosplay.owner_id),
      'check_failed',
      `Your ${cosplay.character} look was hidden after a check`,
      `Your look "${cosplay.character}" did not pass the regular check and has been hidden. Reason: ${reason}. You can fix the problem and post again, or use the Contact page if you think this was a mistake.`,
      cosplayId,
    );
  }
  return NextResponse.json({ ok: true, cosplayId, postCheckStatus: 'failed' });
}
