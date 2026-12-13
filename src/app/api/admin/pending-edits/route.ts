import { NextResponse } from 'next/server';
import { requireAdmin, adminClientOr503 } from '@/lib/admin-auth';

// Looks with cover or credit changes waiting for review. Account
// holders put these into pending_changes; everything else about their
// edits went live at once. Approve or reject each one with the
// approve-edit and reject-edit routes.

export async function GET(req: Request) {
  const denied = requireAdmin(req);
  if (denied) return denied;
  const { client, error } = adminClientOr503();
  if (error) return error;

  const { data, error: queryError } = await client
    .from('cosplays')
    .select('*')
    .not('pending_changes', 'is', null)
    .order('id', { ascending: true })
    .limit(100);
  if (queryError) {
    return NextResponse.json(
      { error: 'Could not list pending edits.' },
      { status: 500 },
    );
  }
  return NextResponse.json({ ok: true, cosplays: data ?? [] });
}
