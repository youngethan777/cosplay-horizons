import { NextResponse } from 'next/server';
import { requireProfile } from '@/lib/auth-server';
import {
  nextCosplayId,
  parseCosplayForm,
  uploadPhotos,
  validatePhotos,
} from '@/lib/uploads';
import { cosplayPath } from '@/lib/urls';

// Account posting: the look goes live right away (Ethan, Dec 2026).
// It is marked post_check_status 'pending' so the regular check can
// still review it after posting. If that check flat out fails, an
// admin hides it and the reason lands in the account messages (see
// the admin check-fail route).

export async function POST(req: Request) {
  const { account, error } = await requireProfile(req);
  if (error) return error;
  const { admin, profile } = account;

  const form = await req.formData();
  const photos = form
    .getAll('photo')
    .filter((p): p is File => p instanceof File && p.size > 0);
  const photoError = validatePhotos(photos);
  if (photoError) {
    return NextResponse.json({ error: photoError }, { status: 400 });
  }
  const consent = form.get('consent') === 'on' || form.get('consent') === 'true';
  if (!consent) {
    return NextResponse.json({ error: 'Consent is required.' }, { status: 400 });
  }
  const { fields, error: fieldError } = parseCosplayForm(form);
  if (fieldError || !fields) {
    return NextResponse.json({ error: fieldError }, { status: 400 });
  }

  const uploaded = await uploadPhotos(admin, photos, 'submissions');
  if (!uploaded.ok) {
    return NextResponse.json({ error: uploaded.error }, { status: 500 });
  }
  const nextId = await nextCosplayId(admin);
  if (nextId === null) {
    return NextResponse.json(
      { error: 'Could not publish your cosplay. Please try again.' },
      { status: 500 },
    );
  }

  const { data: inserted, error: insertError } = await admin
    .from('cosplays')
    .insert({
      id: nextId,
      character: fields.character,
      main_series: fields.mainSeries,
      series: fields.series,
      cosplayer: profile.displayName,
      cosplayer_handle: '',
      instagram_url: profile.socialUrl ?? '',
      event: fields.event,
      date: fields.date,
      photographer: fields.photographer,
      photographer_url: fields.photographerUrl,
      photo_url: uploaded.publicUrls[0] ?? null,
      photo_urls: uploaded.publicUrls,
      variant_type: fields.variantType,
      variant_label: fields.variantLabel,
      has_photo: uploaded.publicUrls.length > 0,
      is_favorite: false,
      is_first_cosplay: false,
      notes: null,
      description: fields.description,
      is_oc: fields.isOc,
      owner_id: profile.id,
      post_check_status: 'pending',
      status: 'approved',
    })
    .select('id')
    .single();
  if (insertError || !inserted) {
    return NextResponse.json(
      { error: 'Could not publish your cosplay. Please try again.' },
      { status: 500 },
    );
  }
  return NextResponse.json({
    ok: true,
    live: true,
    cosplayId: inserted.id,
    cosplayPath: cosplayPath({
      id: inserted.id,
      character: fields.character,
    }),
    photoCount: uploaded.publicUrls.length,
  });
}
