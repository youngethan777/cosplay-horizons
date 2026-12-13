import Link from 'next/link';
import { loadPublicProfiles } from '@/lib/supabase';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Cosplayers A to Z: Cosplay Horizons' };

export default async function CosplayersPage() {
  const profiles = await loadPublicProfiles();
  const byLetter = new Map<string, typeof profiles>();
  for (const profile of profiles) {
    const letter = (profile.displayName.trim()[0] ?? '#').toUpperCase();
    const key = /[A-Z]/.test(letter) ? letter : '#';
    if (!byLetter.has(key)) byLetter.set(key, []);
    byLetter.get(key)!.push(profile);
  }
  const letters = Array.from(byLetter.keys()).sort();

  return (
    <>
      <h2>Cosplayers A to Z</h2>
      <p style={{ maxWidth: '68ch' }}>
        Every cosplayer with a public profile and at least one live look,
        in alphabetical order. Pick a name to see their profile, their
        looks, and their badges.
      </p>
      {profiles.length === 0 && (
        <p className="count">No public profiles yet. Be the first: <Link href="/signup">create an account</Link>.</p>
      )}
      {letters.map((letter) => (
        <section key={letter} className="az-section">
          <h3>{letter}</h3>
          <ul className="az-list">
            {byLetter.get(letter)!.map((profile) => (
              <li key={profile.slug}>
                <Link href={`/cosplayer/${profile.slug}`} className="profile-hit">
                  {profile.avatarUrl ? (
                    <img src={profile.avatarUrl} alt="" width={44} height={44} />
                  ) : (
                    <span className="profile-hit-initial" aria-hidden="true">
                      {profile.displayName.slice(0, 1).toUpperCase()}
                    </span>
                  )}
                  <span>
                    <strong>{profile.displayName}</strong>
                    <span className="count"> {profile.lookCount} looks</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </>
  );
}
