import { NextResponse } from 'next/server';
import { requireProfile } from '@/lib/auth-server';
import { uploadPhotos, validatePhotos } from '@/lib/uploads';

// Profile picture and banner uploads. Files go to the same public
// bucket as the cosplay photos, under avatars/ and banners/.

export async function POST(req: Request) {
  const { account, error } = await requireProfile(req);
  if (error) return error;
  const { admin, profile } = account;

  const form = await req.formData();
  const kind = String(form.get('kind') || '');
  if (kind !== 'avatar' && kind !== 'banner') {
    return NextResponse.json(
      { error: 'Please say whether this is a profile picture or a banner.' },
      { status: 400 },
    );
  }
  const file = form.get('photo');
  if (!(file instanceof File) || file.size === 0) {
    return NextResponse.json({ error: 'Please choose a photo.' }, { status: 400 });
  }
  const photoError = validatePhotos([file]);
  if (photoError) return NextResponse.json({ error: photoError }, { status: 400 });

  const uploaded = await uploadPhotos(
    admin,
    [file],
    kind === 'avatar' ? 'avatars' : 'banners',
  );
  if (!uploaded.ok) {
    return NextResponse.json({ error: uploaded.error }, { status: 500 });
  }
  const url = uploaded.publicUrls[0];
  const column = kind === 'avatar' ? 'avatar_url' : 'banner_url';
  const { error: updateError } = await admin
    .from('profiles')
    .update({ [column]: url })
    .eq('id', profile.id);
  if (updateError) {
    return NextResponse.json(
      { error: 'The photo was saved but could not be attached to your profile. Please try again.' },
      { status: 500 },
    );
  }
  return NextResponse.json({ ok: true, url });
}
