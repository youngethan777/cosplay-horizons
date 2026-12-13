import { NextResponse } from 'next/server';
import { requireAdmin, adminClientOr503 } from '@/lib/admin-auth';
import { sendAccountMessage } from '@/lib/auth-server';

// Resolve a claim by hand.
//   action 'approve': the claim stands. The claimant profile goes
//     public again and any of its looks that were hidden by the
//     contest go back up.
//   action 'reject': the claim does not stand. Looks linked by the
//     claim go back to being guest entries and are restored, the
//     profile loses its claimed social link, and the profile goes
//     public again (the account itself is not deleted).

export async function POST(
  req: Request,
  { params }: { params: { id: string } },
) {
  const denied = requireAdmin(req);
  if (denied) return denied;
  const { client, error } = adminClientOr503();
  if (error) return error;

  let body: Record<string, unknown> = {};
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: 'Body must be JSON.' }, { status: 400 });
  }
  const action = body.action === 'reject' ? 'reject' : body.action === 'approve' ? 'approve' : null;
  if (!action) {
    return NextResponse.json(
      { error: 'Action must be approve or reject.' },
      { status: 400 },
    );
  }

  const { data: claim } = await client
    .from('claim_requests')
    .select('*')
    .eq('id', params.id)
    .maybeSingle();
  if (!claim) {
    return NextResponse.json({ error: 'Claim not found.' }, { status: 404 });
  }
  const profileId = String(claim.profile_id);

  if (action === 'approve') {
    await client
      .from('profiles')
      .update({ profile_public: true })
      .eq('id', profileId);
    await client
      .from('cosplays')
      .update({ status: 'approved' })
      .eq('owner_id', profileId)
      .eq('status', 'hidden')
      .is('deleted_at', null);
    await sendAccountMessage(
      client,
      profileId,
      'claim',
      'Your claim was approved',
      'Your claim was reviewed and approved. Your profile and its looks are public again.',
    );
  } else {
    await client
      .from('cosplays')
      .update({ owner_id: null, status: 'approved' })
      .eq('owner_id', profileId)
      .is('deleted_at', null);
    await client
      .from('profiles')
      .update({
        profile_public: true,
        social_url: null,
        social_platform: null,
        claim_verified_at: null,
      })
      .eq('id', profileId);
    await sendAccountMessage(
      client,
      profileId,
      'claim',
      'Your claim was not approved',
      'Your claim was reviewed and was not approved, so the looks went back to being guest entries. Your account is still yours. If you think this was a mistake, use the Contact page.',
    );
  }

  const { error: updateError } = await client
    .from('claim_requests')
    .update({
      status: action === 'approve' ? 'approved' : 'rejected',
      note: typeof body.note === 'string' ? body.note : claim.note,
      resolved_at: new Date().toISOString(),
    })
    .eq('id', params.id);
  if (updateError) {
    return NextResponse.json(
      { error: 'The claim was resolved but its status could not be saved.' },
      { status: 500 },
    );
  }
  return NextResponse.json({ ok: true, claimId: params.id, action });
}
