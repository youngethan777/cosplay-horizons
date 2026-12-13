import { NextResponse } from 'next/server';
import { requireProfile } from '@/lib/auth-server';

// Hide, unhide, soft delete, restore, and Photo Flare toggles for one
// of your own looks. Deletes are soft: the row stays for 30 days with
// deleted_at set, and Restore brings it back inside that window.

const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;

export async function POST(
  req: Request,
  { params }: { params: { id: string } },
) {
  const { account, error } = await requireProfile(req);
  if (error) return error;
  const { admin, profile } = account;
  const id = Number(params.id);
  if (!Number.isInteger(id)) {
    return NextResponse.json({ error: 'That look was not found.' }, { status: 404 });
  }
  const { data: row } = await admin
    .from('cosplays')
    .select('id, status, deleted_at')
    .eq('id', id)
    .eq('owner_id', profile.id)
    .maybeSingle();
  if (!row) {
    return NextResponse.json({ error: 'That look was not found.' }, { status: 404 });
  }

  let body: Record<string, unknown> = {};
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: 'Body must be JSON.' }, { status: 400 });
  }
  const action = String(body.action ?? '');

  if (action === 'flare') {
    const kind = body.kind === 'favorite' ? 'flare_favorite' : 'flare_first';
    const on = body.on === true;
    if (on) {
      // One First and one Favorite per account: clear it elsewhere first.
      await admin
        .from('cosplays')
        .update({ [kind]: false })
        .eq('owner_id', profile.id)
        .neq('id', id);
    }
    const { error: flareError } = await admin
      .from('cosplays')
      .update({ [kind]: on })
      .eq('id', id)
      .eq('owner_id', profile.id);
    if (flareError) {
      return NextResponse.json({ error: 'Could not save that flare.' }, { status: 500 });
    }
    return NextResponse.json({ ok: true });
  }

  const updates: Record<string, unknown> = {};
  if (action === 'hide') {
    if (row.deleted_at) return NextResponse.json({ error: 'That look is deleted. Restore it first.' }, { status: 409 });
    updates.status = 'hidden';
  } else if (action === 'unhide') {
    if (row.deleted_at) return NextResponse.json({ error: 'That look is deleted. Restore it first.' }, { status: 409 });
    updates.status = 'approved';
  } else if (action === 'delete') {
    updates.status = 'hidden';
    updates.deleted_at = new Date().toISOString();
  } else if (action === 'restore') {
    if (!row.deleted_at) {
      return NextResponse.json({ error: 'That look is not deleted.' }, { status: 409 });
    }
    if (Date.now() - new Date(row.deleted_at as string).getTime() > THIRTY_DAYS_MS) {
      return NextResponse.json(
        { error: 'The 30 day recovery window for that look has passed.' },
        { status: 410 },
      );
    }
    updates.status = 'approved';
    updates.deleted_at = null;
  } else {
    return NextResponse.json({ error: 'Unknown action.' }, { status: 400 });
  }

  const { error: updateError } = await admin
    .from('cosplays')
    .update(updates)
    .eq('id', id)
    .eq('owner_id', profile.id);
  if (updateError) {
    return NextResponse.json(
      { error: 'Could not make that change. Please try again.' },
      { status: 500 },
    );
  }
  return NextResponse.json({ ok: true });
}
