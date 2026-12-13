import { NextResponse } from 'next/server';
import { requireAdmin, adminClientOr503 } from '@/lib/admin-auth';

// List account claim requests. Defaults to contested claims, the ones
// waiting for manual review. Pass ?status=pending, approved, or
// rejected for the other states.

export async function GET(req: Request) {
  const denied = requireAdmin(req);
  if (denied) return denied;
  const { client, error } = adminClientOr503();
  if (error) return error;

  const url = new URL(req.url);
  const status = url.searchParams.get('status') || 'contested';
  const { data, error: queryError } = await client
    .from('claim_requests')
    .select('*')
    .eq('status', status)
    .order('created_at', { ascending: false })
    .limit(100);
  if (queryError) {
    return NextResponse.json({ error: 'Could not list claims.' }, { status: 500 });
  }
  return NextResponse.json({ ok: true, status, claims: data ?? [] });
}
