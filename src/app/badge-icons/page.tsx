import Link from 'next/link';
import BadgeIcon from '@/components/BadgeIcon';
import { COUNT_BADGES, THEME_BADGES, VARIANT_BADGES } from '@/lib/badges';

export const metadata = { title: 'Badge Icons: Cosplay Horizons' };

// The Badge Icons page: the full badge set in one place, linked from
// the footer. Each badge is shown in color and in its muted version.
// The colored version is how a badge looks once earned; the muted
// version is how it looks before that. What each badge takes to earn
// lives on the Badges page.

const ALL_BADGES = [...COUNT_BADGES, ...VARIANT_BADGES, ...THEME_BADGES];

export default function BadgeIconsPage() {
  return (
    <div className="wrap">
      <div className="prose">
        <h2 style={{ marginTop: 0 }}>Badge Icons</h2>
        <p>
          Badges are earned by posting cosplays with an account. Character
          badges are for posting different characters, variant badges are
          for posting different versions of the same character, and theme
          badges are for holiday and outfit variants.
        </p>
        <p>
          Each badge below is shown twice: in color, the way it looks once
          earned, and muted, the way it looks before that. See the{' '}
          <Link href="/badges">Badges page</Link> for what each one takes
          to earn and, when you are logged in, your own progress.
        </p>
      </div>
      <section className="icon-preview" aria-label="Badge icons">
        <div className="icon-preview-grid">
          {ALL_BADGES.map((badge) => (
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
    </div>
  );
}
