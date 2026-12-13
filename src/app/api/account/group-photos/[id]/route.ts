import { NextResponse } from 'next/server';
import { requireProfile } from '@/lib/auth-server';

export async function DELETE(
  req: Request,
  { params }: { params: { id: string } },
) {
  const { account, error } = await requireProfile(req);
  if (error) return error;
  const id = Number(params.id);
  if (!Number.isInteger(id)) {
    return NextResponse.json({ error: 'That photo was not found.' }, { status: 404 });
  }
  const { error: updateError } = await account.admin
    .from('group_photos')
    .update({ deleted_at: new Date().toISOString() })
    .eq('id', id)
    .eq('profile_id', account.profile.id);
  if (updateError) {
    return NextResponse.json(
      { error: 'Could not remove that photo.' },
      { status: 500 },
    );
  }
  return NextResponse.json({ ok: true });
}
