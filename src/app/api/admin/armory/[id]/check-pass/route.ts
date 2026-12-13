import { NextResponse } from 'next/server';
import { requireAdmin, adminClientOr503 } from '@/lib/admin-auth';

// Mark an Armory post as having passed the post check.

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
  const { error: updateError } = await client
    .from('armory_posts')
    .update({ post_check_status: 'passed' })
    .eq('id', armoryId);
  if (updateError) {
    return NextResponse.json({ error: 'Could not save the check result.' }, { status: 500 });
  }
  return NextResponse.json({ ok: true, armoryId, postCheckStatus: 'passed' });
}
