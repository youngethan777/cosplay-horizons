import { NextResponse } from 'next/server';
import { requireProfile, sendAccountMessage } from '@/lib/auth-server';
import { extractHandle, normalizeSocialUrl } from '@/lib/social-url';
import { notifyContestedClaim } from '@/lib/notify';

// Claiming guest looks with a one time claim code (Ethan, Dec 2026).
// POST with no body: generate a fresh code for the signed in profile.
// POST with { action: 'verify', socialUrl, platform }: the holder
// claims the social account, and the looks credited to that social
// account are linked. We never ask for, and never receive, a social
// media password.
//
// The code is the holder's proof of claim: they are told to save it
// somewhere safe, and it stays stored on the profile after a
// successful claim so it can be checked if the claim is ever
// disputed. If another verified account already claims the same
// social account, the claim is contested: the claiming profile and
// its looks are hidden right away and the claim waits for manual
// review, the same hide first rule as removals.

const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const CODE_TTL_MS = 48 * 60 * 60 * 1000;

function newCode(): string {
  let code = 'CH-';
  for (let i = 0; i < 6; i++) {
    code += CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)];
  }
  return code;
}

function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '').toLowerCase();
  } catch {
    return '';
  }
}

function sameSocialAccount(a: string, b: string): boolean {
  const handleA = extractHandle(a).toLowerCase();
  const handleB = extractHandle(b).toLowerCase();
  if (!handleA || handleA !== handleB) return false;
  const hostA = hostOf(a);
  const hostB = hostOf(b);
  if (hostA && hostB && hostA !== hostB) return false;
  return true;
}

export async function POST(req: Request) {
  const { account, error } = await requireProfile(req);
  if (error) return error;
  const { admin, profile } = account;

  let body: Record<string, unknown> = {};
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    body = {};
  }

  if (body.action !== 'verify') {
    const code = newCode();
    const expires = new Date(Date.now() + CODE_TTL_MS).toISOString();
    const { error: updateError } = await admin
      .from('profiles')
      .update({ claim_code: code, claim_code_expires_at: expires })
      .eq('id', profile.id);
    if (updateError) {
      return NextResponse.json(
        { error: 'Could not create a claim code. Please try again.' },
        { status: 500 },
      );
    }
    return NextResponse.json({ ok: true, code, expiresAt: expires });
  }

  // ---- verify and link
  const socialUrl = normalizeSocialUrl(String(body.socialUrl ?? ''));
  const platform = String(body.platform ?? '').trim() || null;
  if (!socialUrl || !extractHandle(socialUrl)) {
    return NextResponse.json(
      { error: 'Please add the social link you want to claim.' },
      { status: 400 },
    );
  }
  const { data: fresh } = await admin
    .from('profiles')
    .select('claim_code, claim_code_expires_at')
    .eq('id', profile.id)
    .maybeSingle();
  if (!fresh?.claim_code) {
    return NextResponse.json(
      { error: 'Please get your claim code first, then claim.' },
      { status: 400 },
    );
  }
  if (
    fresh.claim_code_expires_at &&
    new Date(fresh.claim_code_expires_at as string).getTime() < Date.now()
  ) {
    return NextResponse.json(
      { error: 'That claim code has expired. Please get a fresh one.' },
      { status: 400 },
    );
  }

  // Contested check: another verified profile claiming the same account.
  const { data: others } = await admin
    .from('profiles')
    .select('id, social_url, claim_verified_at')
    .neq('id', profile.id)
    .not('claim_verified_at', 'is', null)
    .not('social_url', 'is', null);
  const contested = (others ?? []).some((p) =>
    sameSocialAccount(String(p.social_url), socialUrl),
  );

  if (contested) {
    await admin.from('claim_requests').insert({
      profile_id: profile.id,
      social_url: socialUrl,
      status: 'contested',
      note: 'Another verified account already claims this social account.',
    });
    // Hide first, then manual review: profile off, its looks hidden.
    await admin
      .from('profiles')
      .update({ profile_public: false })
      .eq('id', profile.id);
    await admin
      .from('cosplays')
      .update({ status: 'hidden' })
      .eq('owner_id', profile.id)
      .eq('status', 'approved');
    await sendAccountMessage(
      admin,
      profile.id,
      'claim',
      'Your claim needs a review',
      'Another account already claims that social account, so your profile and its looks are hidden while it is reviewed. Nothing is deleted. The review is done by hand and we will message you here when it is settled.',
    );
    await notifyContestedClaim({ socialUrl, profileId: profile.id });
    return NextResponse.json({
      ok: true,
      contested: true,
      message:
        'That social account is already claimed by another account, so this claim was flagged for a manual review. Your profile and its looks are hidden while it is reviewed.',
    });
  }

  // Link every unclaimed look credited to this social account.
  const { data: candidates } = await admin
    .from('cosplays')
    .select('id, instagram_url, cosplayer_handle')
    .is('owner_id', null)
    .not('instagram_url', 'is', null);
  const matches = (candidates ?? []).filter((row) =>
    sameSocialAccount(String(row.instagram_url), socialUrl),
  );
  const handle = extractHandle(socialUrl);
  for (const row of matches) {
    const updates: Record<string, unknown> = { owner_id: profile.id };
    if (!row.cosplayer_handle && platform === 'instagram' && handle) {
      updates.cosplayer_handle = `@${handle}`;
    }
    await admin.from('cosplays').update(updates).eq('id', row.id);
  }

  await admin.from('claim_requests').insert({
    profile_id: profile.id,
    social_url: socialUrl,
    status: 'approved',
    note: `Linked ${matches.length} look(s).`,
    resolved_at: new Date().toISOString(),
  });
  // The claim code stays on the profile after a successful claim:
  // it is the holder's proof that the claim is theirs if it is ever
  // disputed, so it is not cleared here.
  const { error: updateError } = await admin
    .from('profiles')
    .update({
      social_url: socialUrl,
      social_platform: platform,
      claim_verified_at: new Date().toISOString(),
    })
    .eq('id', profile.id);
  if (updateError) {
    return NextResponse.json(
      { error: 'Could not finish the claim. Please try again.' },
      { status: 500 },
    );
  }
  return NextResponse.json({
    ok: true,
    contested: false,
    linkedCount: matches.length,
    message:
      matches.length > 0
        ? `Done. ${matches.length} look(s) are now linked to your account.`
        : 'Done. Your social account is linked. No guest looks matched it yet, so nothing needed linking.',
  });
}
