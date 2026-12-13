import { NextResponse } from 'next/server';
import { requireProfile } from '@/lib/auth-server';

const BODY_MAX_LENGTH = 20000;

type OwnResult =
  | {
      ok: true;
      account: Awaited<ReturnType<typeof requireProfile>>['account'] & {
        profile: import('@/lib/types').Profile;
      };
    }
  | { ok: false; error: NextResponse };

async function loadOwn(req: Request, idParam: string): Promise<OwnResult> {
  const { account, error } = await requireProfile(req);
  if (error) return { ok: false, error };
  const id = Number(idParam);
  if (!Number.isInteger(id)) {
    return {
      ok: false,
      error: NextResponse.json({ error: 'That article was not found.' }, { status: 404 }),
    };
  }
  const { data } = await account.admin
    .from('articles')
    .select('id')
    .eq('id', id)
    .eq('profile_id', account.profile.id)
    .maybeSingle();
  if (!data) {
    return {
      ok: false,
      error: NextResponse.json({ error: 'That article was not found.' }, { status: 404 }),
    };
  }
  return { ok: true, account };
}

export async function PATCH(
  req: Request,
  { params }: { params: { id: string } },
) {
  const own = await loadOwn(req, params.id);
  if (!own.ok) return own.error;
  const { account } = own;
  let body: Record<string, unknown> = {};
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: 'Body must be JSON.' }, { status: 400 });
  }
  const updates: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (typeof body.title === 'string') {
    if (!body.title.trim()) {
      return NextResponse.json({ error: 'Please give your article a title.' }, { status: 400 });
    }
    updates.title = body.title.trim();
  }
  if (typeof body.body === 'string') {
    if (!body.body.trim()) {
      return NextResponse.json({ error: 'Please write some text.' }, { status: 400 });
    }
    if (body.body.length > BODY_MAX_LENGTH) {
      return NextResponse.json(
        { error: `Please keep articles to ${BODY_MAX_LENGTH} characters or fewer.` },
        { status: 400 },
      );
    }
    updates.body = body.body.trim();
  }
  const { error: updateError } = await account.admin
    .from('articles')
    .update(updates)
    .eq('id', Number(params.id))
    .eq('profile_id', account.profile.id);
  if (updateError) {
    return NextResponse.json({ error: 'Could not save your changes.' }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}

export async function DELETE(
  req: Request,
  { params }: { params: { id: string } },
) {
  const own = await loadOwn(req, params.id);
  if (!own.ok) return own.error;
  const { account } = own;
  const { error: updateError } = await account.admin
    .from('articles')
    .update({ deleted_at: new Date().toISOString(), status: 'hidden' })
    .eq('id', Number(params.id))
    .eq('profile_id', account.profile.id);
  if (updateError) {
    return NextResponse.json({ error: 'Could not remove that article.' }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
