import { NextResponse } from 'next/server';
import { requireAdmin, adminClientOr503 } from '@/lib/admin-auth';

// The post check queue: account posted looks and Armory posts that
// went live in real time and are waiting for the regular check.
// Guest submissions never appear here; they are reviewed before
// publishing through the submissions queue, as in V1.

export async function GET(req: Request) {
  const denied = requireAdmin(req);
  if (denied) return denied;
  const { client, error } = adminClientOr503();
  if (error) return error;

  const [cosplays, armory] = await Promise.all([
    client
      .from('cosplays')
      .select('*')
      .eq('post_check_status', 'pending')
      .order('id', { ascending: true })
      .limit(100),
    client
      .from('armory_posts')
      .select('*')
      .eq('post_check_status', 'pending')
      .order('id', { ascending: true })
      .limit(100),
  ]);
  if (cosplays.error || armory.error) {
    return NextResponse.json(
      { error: 'Could not load the check queue.' },
      { status: 500 },
    );
  }
  return NextResponse.json({
    ok: true,
    cosplays: cosplays.data ?? [],
    armoryPosts: armory.data ?? [],
  });
}
