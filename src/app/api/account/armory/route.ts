import { NextResponse } from 'next/server';
import { requireProfile } from '@/lib/auth-server';
import { isPropType } from '@/lib/types';
import {
  DESCRIPTION_MAX_LENGTH,
  uploadPhotos,
  validatePhotos,
} from '@/lib/uploads';

// Armory posting, account holders only. Posts go live right away,
// like account cosplay posts, and are marked for the regular check.
// The cover photo rule (cover shows only the prop) is stated on the
// form and is part of that check; it cannot be verified automatically.

export async function POST(req: Request) {
  const { account, error } = await requireProfile(req);
  if (error) return error;
  const { admin, profile } = account;

  const form = await req.formData();
  const propName = String(form.get('propName') || '').trim();
  const propType = form.get('propType');
  if (!propName) {
    return NextResponse.json({ error: 'Please name the prop.' }, { status: 400 });
  }
  if (!isPropType(propType)) {
    return NextResponse.json(
      { error: 'Please pick a prop type: weapon, armor, mask, or accessory.' },
      { status: 400 },
    );
  }
  const photos = form
    .getAll('photo')
    .filter((p): p is File => p instanceof File && p.size > 0);
  const photoError = validatePhotos(photos);
  if (photoError) return NextResponse.json({ error: photoError }, { status: 400 });
  const description = String(form.get('description') || '').trim() || null;
  if (description && description.length > DESCRIPTION_MAX_LENGTH) {
    return NextResponse.json(
      { error: `Please keep the description to ${DESCRIPTION_MAX_LENGTH} characters or fewer.` },
      { status: 400 },
    );
  }
  const consent = form.get('consent') === 'on' || form.get('consent') === 'true';
  if (!consent) {
    return NextResponse.json({ error: 'Consent is required.' }, { status: 400 });
  }
  let cosplayId: number | null = null;
  const cosplayRaw = String(form.get('cosplayId') || '').trim();
  if (cosplayRaw) {
    const parsed = Number(cosplayRaw);
    if (!Number.isInteger(parsed)) {
      return NextResponse.json({ error: 'That linked look was not found.' }, { status: 400 });
    }
    const { data: linked } = await admin
      .from('cosplays')
      .select('id')
      .eq('id', parsed)
      .maybeSingle();
    if (!linked) {
      return NextResponse.json({ error: 'That linked look was not found.' }, { status: 400 });
    }
    cosplayId = parsed;
  }

  const uploaded = await uploadPhotos(admin, photos, 'armory', propName);
  if (!uploaded.ok) {
    return NextResponse.json({ error: uploaded.error }, { status: 500 });
  }
  const { data: inserted, error: insertError } = await admin
    .from('armory_posts')
    .insert({
      profile_id: profile.id,
      cosplayer: profile.displayName,
      prop_name: propName,
      prop_type: propType,
      character: String(form.get('character') || '').trim() || null,
      series: String(form.get('series') || '').trim() || null,
      cosplay_id: cosplayId,
      photo_urls: uploaded.publicUrls,
      description,
      status: 'approved',
      post_check_status: 'pending',
    })
    .select('id')
    .single();
  if (insertError || !inserted) {
    return NextResponse.json(
      { error: 'Could not publish your Armory post. Please try again.' },
      { status: 500 },
    );
  }
  return NextResponse.json({ ok: true, live: true, armoryId: inserted.id });
}
