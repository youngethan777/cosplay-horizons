import { NextResponse } from 'next/server';
import { requireAdmin, adminClientOr503 } from '@/lib/admin-auth';
import { sendAccountMessage } from '@/lib/auth-server';

// Reject a look's pending cover or credit changes: clear them without
// applying, and tell the account why. Body: { reason } (optional but
// recommended).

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
  let reason = '';
  try {
    const body = (await req.json()) as Record<string, unknown>;
    reason = typeof body.reason === 'string' ? body.reason.trim() : '';
  } catch {
    reason = '';
  }
  const { data: cosplay } = await client
    .from('cosplays')
    .select('id, character, owner_id, pending_changes')
    .eq('id', cosplayId)
    .maybeSingle();
  if (!cosplay) {
    return NextResponse.json({ error: 'Cosplay not found.' }, { status: 404 });
  }
  if (!cosplay.pending_changes) {
    return NextResponse.json({
      ok: true,
      cosplayId,
      note: 'There were no pending changes to reject.',
    });
  }
  const { error: updateError } = await client
    .from('cosplays')
    .update({ pending_changes: null })
    .eq('id', cosplayId);
  if (updateError) {
    return NextResponse.json({ error: 'Could not clear the pending changes.' }, { status: 500 });
  }
  if (cosplay.owner_id) {
    await sendAccountMessage(
      client,
      String(cosplay.owner_id),
      'edit_rejected',
      `Your edit to ${cosplay.character} was not approved`,
      `The cover or credit change you made to "${cosplay.character}" was not approved, so the look stays as it was.${reason ? ` Reason: ${reason}.` : ''}`,
      cosplayId,
    );
  }
  return NextResponse.json({ ok: true, cosplayId });
}
