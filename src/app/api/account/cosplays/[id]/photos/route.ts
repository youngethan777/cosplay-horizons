import { NextResponse } from 'next/server';
import { requireProfile } from '@/lib/auth-server';
import { MAX_PHOTOS, uploadPhotos, validatePhotos } from '@/lib/uploads';

// Add photos to one of your own looks. New photos are appended after
// the existing ones, so the cover does not change and the edit goes
// live at once. If the look somehow has no photos yet, the new set
// becomes the cover, so it waits in pending_changes for the check.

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
    .select('id, character, photo_urls, pending_changes')
    .eq('id', id)
    .eq('owner_id', profile.id)
    .maybeSingle();
  if (!row) {
    return NextResponse.json({ error: 'That look was not found.' }, { status: 404 });
  }
  const current: string[] = Array.isArray(row.photo_urls)
    ? (row.photo_urls as unknown[]).filter((u): u is string => typeof u === 'string')
    : [];

  const form = await req.formData();
  const photos = form
    .getAll('photo')
    .filter((p): p is File => p instanceof File && p.size > 0);
  const photoError = validatePhotos(photos);
  if (photoError) return NextResponse.json({ error: photoError }, { status: 400 });
  if (current.length + photos.length > MAX_PHOTOS) {
    return NextResponse.json(
      { error: `A look can have up to ${MAX_PHOTOS} photos.` },
      { status: 400 },
    );
  }
  const uploaded = await uploadPhotos(
    admin,
    photos,
    'submissions',
    typeof row.character === 'string' ? row.character : undefined,
  );
  if (!uploaded.ok) {
    return NextResponse.json({ error: uploaded.error }, { status: 500 });
  }
  const merged = [...current, ...uploaded.publicUrls];

  if (current.length === 0) {
    const pending = {
      ...((row.pending_changes as Record<string, unknown> | null) ?? {}),
      photo_urls: merged,
      photo_url: merged[0] ?? null,
    };
    const { error: updateError } = await admin
      .from('cosplays')
      .update({ pending_changes: pending })
      .eq('id', id);
    if (updateError) {
      return NextResponse.json({ error: 'Could not save the photos.' }, { status: 500 });
    }
    return NextResponse.json({
      ok: true,
      pendingReview: true,
      message: 'Saved. The new cover photo will go live after the regular check.',
    });
  }

  const { error: updateError } = await admin
    .from('cosplays')
    .update({ photo_urls: merged, has_photo: true })
    .eq('id', id);
  if (updateError) {
    return NextResponse.json({ error: 'Could not save the photos.' }, { status: 500 });
  }
  return NextResponse.json({ ok: true, pendingReview: false, photoCount: merged.length });
}
