import { NextResponse } from 'next/server';
import { getSupabaseAdminClient } from '@/lib/supabase';
import { notifyNewSubmission } from '@/lib/notify';
import { normalizeSocialUrl } from '@/lib/social-url';
import { parseCosplayForm, uploadPhotos, validatePhotos } from '@/lib/uploads';
import { checkRateLimit, clientIp, honeypotTripped } from '@/lib/rate-limit';

export async function POST(req: Request) {
  const form = await req.formData();
  if (honeypotTripped(form.get('website'))) {
    // Bot. Answer like a success and save nothing.
    return NextResponse.json({ ok: true, photoCount: 0 });
  }
  if (!checkRateLimit(`submissions:${clientIp(req)}`, 10, 60 * 60 * 1000)) {
    return NextResponse.json(
      { error: 'Too many submissions from this connection. Please wait a while and try again.' },
      { status: 429 },
    );
  }
  // Multiple photos, first = cover. Accept the legacy single 'photo' too.
  const photos = form
    .getAll('photo')
    .filter((p): p is File => p instanceof File && p.size > 0);
  const photoError = validatePhotos(photos);
  if (photoError) {
    return NextResponse.json({ error: photoError }, { status: 400 });
  }
  const cosplayer = String(form.get('cosplayer') || '').trim();
  const consent = form.get('consent') === 'on' || form.get('consent') === 'true';
  const { fields, error: fieldError } = parseCosplayForm(form);
  if (fieldError || !fields) {
    return NextResponse.json({ error: fieldError }, { status: 400 });
  }
  if (!cosplayer) {
    return NextResponse.json(
      { error: 'Please add your cosplayer display name.' },
      { status: 400 },
    );
  }
  if (!consent) {
    return NextResponse.json({ error: 'Consent is required.' }, { status: 400 });
  }

  const admin = getSupabaseAdminClient();
  if (!admin) {
    // Preview mode: Supabase is not connected yet. Validate fully, but do
    // not pretend the submission was saved. The UI tells Ethan this.
    return NextResponse.json({ ok: true, preview: true });
  }

  const uploaded = await uploadPhotos(admin, photos, 'submissions', fields.character);
  if (!uploaded.ok) {
    return NextResponse.json({ error: uploaded.error }, { status: 500 });
  }

  const { error: insertError } = await admin.from('submissions').insert({
    character: fields.character,
    main_series: fields.mainSeries,
    series: fields.series,
    cosplayer,
    // Credit links are normalized before storing, so a doubled address
    // (a platform base URL stuck in front of a pasted full link) can
    // never be saved. Clean single URLs pass through unchanged.
    instagram_url:
      normalizeSocialUrl(String(form.get('instagramUrl') || '')) || null,
    event: fields.event,
    date: fields.date,
    photographer: fields.photographer,
    photographer_url: fields.photographerUrl,
    // Legacy single-photo columns kept in sync with the cover (first photo).
    photo_path: uploaded.paths[0],
    photo_file_name: uploaded.fileNames[0],
    photo_paths: uploaded.paths,
    photo_file_names: uploaded.fileNames,
    variant_type: fields.variantType,
    variant_label: fields.variantLabel,
    no_last_name: fields.noLastName,
    description: fields.description,
    is_oc: fields.isOc,
    owner_id: null,
    consent: true,
    status: 'pending',
  });
  if (insertError) {
    return NextResponse.json({ error: 'Could not save the submission. Please try again.' }, { status: 500 });
  }
  // Owner-side notification only. The helper never throws, so a
  // notification failure cannot fail the submission.
  await notifyNewSubmission({
    character: fields.character,
    series: fields.series,
    cosplayer,
    photoCount: uploaded.paths.length,
    variantType: fields.variantType,
    variantLabel: fields.variantLabel,
  });
  return NextResponse.json({ ok: true, photoCount: uploaded.paths.length });
}
