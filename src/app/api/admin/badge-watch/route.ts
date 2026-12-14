import { NextResponse } from 'next/server';
import { requireAdmin, adminClientOr503 } from '@/lib/admin-auth';
import { computeApproachNotes } from '@/lib/badges';
import type { Cosplay, Profile } from '@/lib/types';

// Badge watch: Ethan wants to know when accounts get close to new
// badge tiers so he can create them. This reports accounts that are
// one step away from 3 variants of one theme, and one step away from
// 3 or 5 unique characters from one series. See src/lib/badges.ts
// for the exact rule.

export async function GET(req: Request) {
  const denied = requireAdmin(req);
  if (denied) return denied;
  const { client, error } = adminClientOr503();
  if (error) return error;

  const { data: profiles, error: profileError } = await client
    .from('profiles')
    .select('id, slug, display_name')
    .is('deleted_at', null);
  if (profileError) {
    return NextResponse.json(
      { error: 'Could not load profiles.' },
      { status: 500 },
    );
  }
  const accounts: {
    profile: Pick<Profile, 'slug' | 'displayName'>;
    looks: Cosplay[];
  }[] = [];
  for (const p of (profiles ?? []) as Record<string, unknown>[]) {
    const { data: looks } = await client
      .from('cosplays')
      .select('*')
      .eq('owner_id', String(p.id))
      .eq('status', 'approved')
      .is('deleted_at', null);
    accounts.push({
      profile: {
        slug: String(p.slug),
        displayName: String(p.display_name),
      },
      looks: (looks ?? []) as unknown as Cosplay[],
    });
  }
  // computeApproachNotes reads camelCase fields (variantType,
  // variantLabel, character, mainSeries, series). The rows above are
  // database shaped, so map the few fields it uses.
  const mapped = accounts.map(({ profile, looks }) => ({
    profile,
    looks: looks.map((row) => {
      const r = row as unknown as Record<string, unknown>;
      return {
        character: String(r.character ?? ''),
        variantType: String(r.variant_type ?? 'traditional'),
        variantLabel: (r.variant_label as string | null) ?? null,
        mainSeries: (r.main_series as string | null) ?? null,
        series: String(r.series ?? ''),
      } as unknown as Cosplay;
    }),
  }));
  return NextResponse.json({
    ok: true,
    notes: computeApproachNotes(mapped),
  });
}
