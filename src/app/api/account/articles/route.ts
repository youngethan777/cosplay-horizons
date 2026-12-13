import { NextResponse } from 'next/server';
import { requireProfile } from '@/lib/auth-server';

const BODY_MAX_LENGTH = 20000;

export async function POST(req: Request) {
  const { account, error } = await requireProfile(req);
  if (error) return error;
  let body: Record<string, unknown> = {};
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: 'Body must be JSON.' }, { status: 400 });
  }
  const title = typeof body.title === 'string' ? body.title.trim() : '';
  const text = typeof body.body === 'string' ? body.body.trim() : '';
  if (!title || !text) {
    return NextResponse.json(
      { error: 'Please give your article a title and some text.' },
      { status: 400 },
    );
  }
  if (text.length > BODY_MAX_LENGTH) {
    return NextResponse.json(
      { error: `Please keep articles to ${BODY_MAX_LENGTH} characters or fewer.` },
      { status: 400 },
    );
  }
  const { data, error: insertError } = await account.admin
    .from('articles')
    .insert({ profile_id: account.profile.id, title, body: text })
    .select('*')
    .single();
  if (insertError || !data) {
    return NextResponse.json(
      { error: 'Could not publish your article. Please try again.' },
      { status: 500 },
    );
  }
  return NextResponse.json({ ok: true, article: data });
}
