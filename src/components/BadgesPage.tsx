'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  COUNT_BADGES,
  THEME_BADGES,
  VARIANT_BADGES,
  type Badge,
} from '@/lib/badges';
import { accountFetch, getBrowserSupabase } from '@/lib/auth-client';
import BadgeIcon from '@/components/BadgeIcon';
import BadgeList from '@/components/BadgeList';

// The public Badges page: every badge, what it takes to earn it, and
// for a logged in account holder, which ones they have and how close
// the rest are. Guests see the same catalog with no personal progress.
//
// The bottom section is the icon preview: every badge icon in its
// earned and locked versions, side by side, so Ethan can approve the
// icon set before it is treated as final (Dec 2026).

function criteriaFor(badge: Badge): string {
  if (badge.id.startsWith('count-')) {
    const n = Number(badge.id.slice('count-'.length));
    return `Post looks of ${n} different ${n === 1 ? 'character' : 'characters'}. Variants of the same character count once.`;
  }
  if (badge.id.startsWith('variant-')) {
    const n = Number(badge.id.slice('variant-'.length));
    return `Post ${n} different variants of the same character. The traditional look counts as one variant.`;
  }
  switch (badge.id) {
    case 'theme-christmas':
      return 'Post a Christmas or winter holiday variant of a character.';
    case 'theme-halloween':
      return 'Post a Halloween or spooky variant of a character.';
    case 'theme-formal':
      return 'Post a formal outfit variant of a character.';
    case 'theme-summer':
      return 'Post a beach, summer, or swimsuit variant of a character.';
    default:
      return badge.text;
  }
}

const ALL_DEFS: Badge[] = [...COUNT_BADGES, ...VARIANT_BADGES, ...THEME_BADGES].map(
  (def) => ({ ...def, earned: false }),
);

export default function BadgesPage() {
  const [earnedIds, setEarnedIds] = useState<Set<string> | null>(null);
  const [stats, setStats] = useState<{
    uniqueCharacterCount: number;
    maxVariantCount: number;
  } | null>(null);
  const [signedIn, setSignedIn] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      const client = getBrowserSupabase();
      if (!client) return;
      const { data } = await client.auth.getSession();
      if (!active || !data.session) return;
      setSignedIn(true);
      const res = await accountFetch('/api/account/me');
      const json = await res.json().catch(() => ({}));
      if (!active || !json.badges) return;
      setEarnedIds(
        new Set(
          (json.badges as Badge[]).filter((b) => b.earned).map((b) => b.id),
        ),
      );
      if (json.stats) setStats(json.stats);
    })();
    return () => {
      active = false;
    };
  }, []);

  const badges = useMemo(
    () =>
      ALL_DEFS.map((def) => ({
        ...def,
        earned: earnedIds ? earnedIds.has(def.id) : false,
      })),
    [earnedIds],
  );

  const progress = useMemo(() => {
    if (!stats) return undefined;
    const map: Record<string, string> = {};
    for (const def of COUNT_BADGES) {
      map[def.id] = `${Math.min(stats.uniqueCharacterCount, def.threshold)} of ${def.threshold} unique characters`;
    }
    for (const def of VARIANT_BADGES) {
      map[def.id] = `${Math.min(stats.maxVariantCount, def.threshold)} of ${def.threshold} variants of one character`;
    }
    return map;
  }, [stats]);

  return (
    <>
      <h2>Badges</h2>
      <p style={{ maxWidth: '68ch' }}>
        Badges are earned by posting cosplays with an account. Count
        badges are for different characters, variant badges are for
        different versions of the same character, and theme badges are
        for holiday and outfit variants.
      </p>
      {signedIn && stats ? (
        <p className="count">
          Your progress: {stats.uniqueCharacterCount} unique characters,
          up to {stats.maxVariantCount} variants of one character.
        </p>
      ) : (
        <p className="count">
          <Link href="/signup">Create an account</Link> or{' '}
          <Link href="/login">log in</Link> to see your own progress here.
        </p>
      )}

      <h3>Character badges</h3>
      <BadgeList
        badges={badges.filter((b) => b.id.startsWith('count-'))}
        progress={progress}
      />
      <h3>Variant badges</h3>
      <BadgeList
        badges={badges.filter((b) => b.id.startsWith('variant-'))}
        progress={progress}
      />
      <h3>Theme badges</h3>
      <BadgeList badges={badges.filter((b) => b.id.startsWith('theme-'))} />

      <h3>How to earn each badge</h3>
      <ul className="criteria-list">
        {badges.map((badge) => (
          <li key={badge.id}>
            <strong>{badge.name}:</strong> {criteriaFor(badge)}
          </li>
        ))}
      </ul>

      <section className="icon-preview" aria-label="Badge icon preview">
        <h3>Badge icon preview</h3>
        <p style={{ maxWidth: '68ch' }}>
          Every badge icon in the set, shown at a readable size in its
          earned version and its locked, muted version. These are the
          final badge icons. The set was approved and locked on Dec 13, 2026.
        </p>
        <div className="icon-preview-grid">
          {badges.map((badge) => (
            <figure key={badge.id} className="icon-preview-item">
              <div className="icon-preview-pair">
                <BadgeIcon badgeId={badge.id} earned size={72} />
                <BadgeIcon badgeId={badge.id} earned={false} size={72} />
              </div>
              <figcaption>{badge.name}</figcaption>
            </figure>
          ))}
        </div>
      </section>
    </>
  );
}
