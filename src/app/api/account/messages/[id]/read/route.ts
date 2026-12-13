import { NextResponse } from 'next/server';
import { requireProfile } from '@/lib/auth-server';

export async function POST(
  req: Request,
  { params }: { params: { id: string } },
) {
  const { account, error } = await requireProfile(req);
  if (error) return error;
  const { error: updateError } = await account.admin
    .from('account_messages')
    .update({ read_at: new Date().toISOString() })
    .eq('id', params.id)
    .eq('profile_id', account.profile.id);
  if (updateError) {
    return NextResponse.json(
      { error: 'Could not mark that message as read.' },
      { status: 500 },
    );
  }
  return NextResponse.json({ ok: true });
}
