import { NextResponse } from 'next/server';
import { requireProfile } from '@/lib/auth-server';
import { isPropType } from '@/lib/types';
import { DESCRIPTION_MAX_LENGTH } from '@/lib/uploads';

type OwnResult =
  | {
      ok: true;
      account: Awaited<ReturnType<typeof requireProfile>>['account'] & {
        profile: import('@/lib/types').Profile;
      };
    }
  | { ok: false; error: NextResponse };

async function loadOwn(
  req: Request,
  idParam: string,
): Promise<OwnResult> {
  const { account, error } = await requireProfile(req);
  if (error) return { ok: false, error };
  const id = Number(idParam);
  if (!Number.isInteger(id)) {
    return {
      ok: false,
      error: NextResponse.json({ error: 'That Armory post was not found.' }, { status: 404 }),
    };
  }
  const { data } = await account.admin
    .from('armory_posts')
    .select('id')
    .eq('id', id)
    .eq('profile_id', account.profile.id)
    .maybeSingle();
  if (!data) {
    return {
      ok: false,
      error: NextResponse.json({ error: 'That Armory post was not found.' }, { status: 404 }),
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
  const updates: Record<string, unknown> = {};
  const str = (v: unknown) => (typeof v === 'string' ? v.trim() : undefined);
  if (str(body.propName) !== undefined) {
    if (!str(body.propName)) return NextResponse.json({ error: 'Please name the prop.' }, { status: 400 });
    updates.prop_name = str(body.propName);
  }
  if ('propType' in body) {
    if (!isPropType(body.propType)) {
      return NextResponse.json({ error: 'Prop type must be weapon, armor, mask, or accessory.' }, { status: 400 });
    }
    updates.prop_type = body.propType;
  }
  if ('character' in body) updates.character = str(body.character) || null;
  if ('series' in body) updates.series = str(body.series) || null;
  if ('description' in body) {
    const description = str(body.description) || null;
    if (description && description.length > DESCRIPTION_MAX_LENGTH) {
      return NextResponse.json(
        { error: `Please keep the description to ${DESCRIPTION_MAX_LENGTH} characters or fewer.` },
        { status: 400 },
      );
    }
    updates.description = description;
  }
  if (Object.keys(updates).length === 0) {
    return NextResponse.json({ error: 'Nothing to update.' }, { status: 400 });
  }
  const { error: updateError } = await account.admin
    .from('armory_posts')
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
    .from('armory_posts')
    .update({ deleted_at: new Date().toISOString(), status: 'hidden' })
    .eq('id', Number(params.id))
    .eq('profile_id', account.profile.id);
  if (updateError) {
    return NextResponse.json({ error: 'Could not remove that post.' }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
