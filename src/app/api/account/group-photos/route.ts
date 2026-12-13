import { NextResponse } from 'next/server';
import { requireProfile } from '@/lib/auth-server';
import { uploadPhotos, validatePhotos } from '@/lib/uploads';

// Group photo album: a standalone album on the profile. These photos
// never appear on the homepage, in the carousel, or in search.

export async function POST(req: Request) {
  const { account, error } = await requireProfile(req);
  if (error) return error;
  const { admin, profile } = account;
  const form = await req.formData();
  const file = form.get('photo');
  if (!(file instanceof File) || file.size === 0) {
    return NextResponse.json({ error: 'Please choose a photo.' }, { status: 400 });
  }
  const photoError = validatePhotos([file]);
  if (photoError) return NextResponse.json({ error: photoError }, { status: 400 });
  const uploaded = await uploadPhotos(admin, [file], 'group-photos');
  if (!uploaded.ok) {
    return NextResponse.json({ error: uploaded.error }, { status: 500 });
  }
  const caption = String(form.get('caption') || '').trim() || null;
  const { data, error: insertError } = await admin
    .from('group_photos')
    .insert({
      profile_id: profile.id,
      photo_url: uploaded.publicUrls[0],
      caption,
    })
    .select('*')
    .single();
  if (insertError || !data) {
    return NextResponse.json(
      { error: 'Could not save that photo. Please try again.' },
      { status: 500 },
    );
  }
  return NextResponse.json({ ok: true, photo: data });
}
