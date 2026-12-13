import { NextResponse } from 'next/server';
import { requireAdmin, adminClientOr503 } from '@/lib/admin-auth';

// Mark an account posted look as having passed the post check.
// The look stays live exactly as it is.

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
  const { error: updateError } = await client
    .from('cosplays')
    .update({ post_check_status: 'passed' })
    .eq('id', cosplayId);
  if (updateError) {
    return NextResponse.json({ error: 'Could not save the check result.' }, { status: 500 });
  }
  return NextResponse.json({ ok: true, cosplayId, postCheckStatus: 'passed' });
}
