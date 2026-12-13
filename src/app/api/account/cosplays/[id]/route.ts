import { NextResponse } from 'next/server';
import { requireProfile } from '@/lib/auth-server';
import { isVariantType } from '@/lib/types';
import { DESCRIPTION_MAX_LENGTH } from '@/lib/uploads';

// Editing one of your own looks.
// Small edits go live at once: character, series, event, date,
// photographer credit, variant, description, OC flag, and reordering
// photos when the cover stays the same.
// Cover photo changes (a different first photo) and credit changes
// (display name on the look, social link) go into pending_changes and
// wait for the regular check, per Ethan's V2 decisions.

type OwnResult =
  | {
      ok: true;
      account: Awaited<ReturnType<typeof requireProfile>>['account'] & {
        profile: import('@/lib/types').Profile;
      };
      row: Record<string, unknown>;
    }
  | { ok: false; error: NextResponse };

async function loadOwnCosplay(
  req: Request,
  idParam: string,
): Promise<OwnResult> {
  const { account, error } = await requireProfile(req);
  if (error) return { ok: false, error };
  const id = Number(idParam);
  if (!Number.isInteger(id)) {
    return {
      ok: false,
      error: NextResponse.json({ error: 'That look was not found.' }, { status: 404 }),
    };
  }
  const { data } = await account.admin
    .from('cosplays')
    .select('*')
    .eq('id', id)
    .eq('owner_id', account.profile.id)
    .maybeSingle();
  if (!data) {
    return {
      ok: false,
      error: NextResponse.json({ error: 'That look was not found.' }, { status: 404 }),
    };
  }
  return { ok: true, account, row: data as Record<string, unknown> };
}

export async function PATCH(
  req: Request,
  { params }: { params: { id: string } },
) {
  const own = await loadOwnCosplay(req, params.id);
  if (!own.ok) return own.error;
  const { account, row } = own;
  let body: Record<string, unknown> = {};
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: 'Body must be JSON.' }, { status: 400 });
  }

  const live: Record<string, unknown> = {};
  const str = (v: unknown) => (typeof v === 'string' ? v.trim() : undefined);
  const character = str(body.character);
  if (character !== undefined) {
    if (!character) return NextResponse.json({ error: 'Character cannot be empty.' }, { status: 400 });
    live.character = character;
  }
  const series = str(body.series);
  if (series !== undefined) {
    if (!series) return NextResponse.json({ error: 'Series cannot be empty.' }, { status: 400 });
    live.series = series;
  }
  if ('mainSeries' in body) live.main_series = str(body.mainSeries) || null;
  if ('event' in body) live.event = str(body.event) || null;
  if ('date' in body) live.date = str(body.date) || null;
  if ('photographer' in body) live.photographer = str(body.photographer) || null;
  if ('photographerUrl' in body) live.photographer_url = str(body.photographerUrl) || null;
  if ('description' in body) {
    const description = str(body.description) || null;
    if (description && description.length > DESCRIPTION_MAX_LENGTH) {
      return NextResponse.json(
        { error: `Please keep the description to ${DESCRIPTION_MAX_LENGTH} characters or fewer.` },
        { status: 400 },
      );
    }
    live.description = description;
  }
  if (typeof body.isOc === 'boolean') live.is_oc = body.isOc;
  if ('variantType' in body) {
    if (!isVariantType(body.variantType)) {
      return NextResponse.json(
        { error: 'Variant must be traditional, christmas, halloween, or other.' },
        { status: 400 },
      );
    }
    live.variant_type = body.variantType;
  }
  if ('variantLabel' in body) live.variant_label = str(body.variantLabel) || null;

  const existingPending =
    (row.pending_changes as Record<string, unknown> | null) ?? {};
  const pending: Record<string, unknown> = { ...existingPending };
  let pendingChanged = false;

  // Credit changes wait for review.
  const credit: Record<string, unknown> = {};
  if ('cosplayer' in body && str(body.cosplayer) !== undefined && str(body.cosplayer) !== row.cosplayer) {
    credit.cosplayer = str(body.cosplayer);
  }
  if ('instagramUrl' in body && str(body.instagramUrl) !== undefined && str(body.instagramUrl) !== row.instagram_url) {
    credit.instagram_url = str(body.instagramUrl);
  }
  if (Object.keys(credit).length > 0) {
    Object.assign(pending, credit);
    pendingChanged = true;
  }

  // Photo order: a new cover waits for review, other reorders are live.
  if (Array.isArray(body.photoUrls)) {
    const current: string[] = Array.isArray(row.photo_urls)
      ? (row.photo_urls as unknown[]).filter((u): u is string => typeof u === 'string')
      : [];
    const requested = (body.photoUrls as unknown[]).filter(
      (u): u is string => typeof u === 'string',
    );
    const sameSet =
      requested.length === current.length &&
      requested.every((u) => current.includes(u));
    if (!sameSet) {
      return NextResponse.json(
        { error: 'Photo order must use the photos already on this look. Add or remove photos with the photo tools.' },
        { status: 400 },
      );
    }
    if (requested[0] !== current[0]) {
      pending.photo_urls = requested;
      pending.photo_url = requested[0] ?? null;
      pendingChanged = true;
    } else {
      live.photo_urls = requested;
    }
  }

  if (Object.keys(live).length === 0 && !pendingChanged) {
    return NextResponse.json({ error: 'Nothing to update.' }, { status: 400 });
  }
  const updates: Record<string, unknown> = { ...live };
  if (pendingChanged) updates.pending_changes = pending;
  const { error: updateError } = await account.admin
    .from('cosplays')
    .update(updates)
    .eq('id', row.id)
    .eq('owner_id', account.profile.id);
  if (updateError) {
    return NextResponse.json(
      { error: 'Could not save your changes. Please try again.' },
      { status: 500 },
    );
  }
  return NextResponse.json({
    ok: true,
    pendingReview: pendingChanged,
    message: pendingChanged
      ? 'Saved. The cover or credit change will go live after the regular check.'
      : 'Saved. Your changes are live now.',
  });
}
