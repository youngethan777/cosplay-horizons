import { NextResponse } from 'next/server';
import { requireAdmin, adminClientOr503 } from '@/lib/admin-auth';
import { sendAccountMessage } from '@/lib/auth-server';

// Apply a look's pending cover or credit changes and clear them.

const ALLOWED_PENDING_KEYS = [
  'cosplayer',
  'instagram_url',
  'photo_urls',
  'photo_url',
] as const;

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
  const { data: cosplay } = await client
    .from('cosplays')
    .select('id, character, owner_id, pending_changes')
    .eq('id', cosplayId)
    .maybeSingle();
  if (!cosplay) {
    return NextResponse.json({ error: 'Cosplay not found.' }, { status: 404 });
  }
  const pending = (cosplay.pending_changes ?? {}) as Record<string, unknown>;
  const updates: Record<string, unknown> = { pending_changes: null };
  for (const key of ALLOWED_PENDING_KEYS) {
    if (key in pending) updates[key] = pending[key];
  }
  if (Array.isArray(updates.photo_urls)) {
    updates.has_photo = (updates.photo_urls as unknown[]).length > 0;
  }
  const { error: updateError } = await client
    .from('cosplays')
    .update(updates)
    .eq('id', cosplayId);
  if (updateError) {
    return NextResponse.json({ error: 'Could not apply the edit.' }, { status: 500 });
  }
  if (cosplay.owner_id) {
    await sendAccountMessage(
      client,
      String(cosplay.owner_id),
      'edit_approved',
      `Your edit to ${cosplay.character} is live`,
      `The cover or credit change you made to "${cosplay.character}" passed the check and is live now.`,
      cosplayId,
    );
  }
  return NextResponse.json({ ok: true, cosplayId, applied: Object.keys(updates) });
}
