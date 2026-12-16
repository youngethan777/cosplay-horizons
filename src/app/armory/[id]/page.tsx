import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { loadArmoryPostById, loadCosplayById } from '@/lib/supabase';
import { propTypeLabel } from '@/lib/types';
import { cosplayPath } from '@/lib/urls';
import PhotoViewer from '@/components/PhotoViewer';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: { id: string };
}): Promise<Metadata> {
  const post = await loadArmoryPostById(Number(params.id));
  if (!post) {
    return { title: 'Armory post not found | Cosplay Horizons' };
  }
  const title = `${post.propName} by ${post.cosplayer} | Cosplay Horizons`;
  const forCharacter = post.character
    ? ` for ${post.character}${post.series ? ` from ${post.series}` : ''}`
    : '';
  const description = `See the ${post.propName}, a ${propTypeLabel(post.propType).toLowerCase()} made by ${post.cosplayer}${forCharacter}, in the Armory on Cosplay Horizons.`;
  const cover = post.photoUrls[0] ?? null;
  const canonical = `/armory/${post.id}`;
  return {
    title,
    description,
    alternates: { canonical },
    openGraph: {
      title: `${post.propName} by ${post.cosplayer}`,
      description,
      url: canonical,
      type: 'website',
      ...(cover
        ? { images: [{ url: cover, alt: `${post.propName} by ${post.cosplayer}` }] }
        : {}),
    },
    twitter: {
      card: cover ? 'summary_large_image' : 'summary',
      title: `${post.propName} by ${post.cosplayer}`,
      description,
      ...(cover ? { images: [cover] } : {}),
    },
  };
}

export default async function ArmoryDetailPage({
  params,
}: {
  params: { id: string };
}) {
  const id = Number(params.id);
  const post = await loadArmoryPostById(id);
  if (!post) notFound();
  const linkedCosplay =
    post.cosplayId !== null ? await loadCosplayById(post.cosplayId) : null;
  const linkedCosplayHref = linkedCosplay
    ? cosplayPath(linkedCosplay)
    : post.cosplayId !== null
      ? `/cosplay/${post.cosplayId}`
      : null;

  return (
    <article>
      <p>
        <Link href="/armory">← Back to the Armory</Link>
      </p>
      <div className="detail">
        <div>
          {post.photoUrls.length > 0 ? (
            <PhotoViewer
              photos={post.photoUrls}
              alt={`${post.propName} by ${post.cosplayer}`}
            />
          ) : (
            <div
              className="placeholder"
              style={{ borderRadius: 14, border: '1px solid var(--line)' }}
              role="img"
              aria-label={`No photo yet for ${post.propName}`}
            >
              <span className="big" aria-hidden="true">🛡️</span>
              <strong>Photo coming soon</strong>
              <span>{post.propName}</span>
            </div>
          )}
        </div>
        <div className="meta">
          <h1 style={{ marginTop: 0 }}>{post.propName}</h1>
          <p style={{ color: 'var(--muted)' }}>{propTypeLabel(post.propType)}</p>
          <dl>
            <dt>Cosplayer</dt>
            <dd>
              {post.ownerSlug ? (
                <Link href={`/cosplayer/${post.ownerSlug}`}>{post.cosplayer}</Link>
              ) : (
                post.cosplayer
              )}
            </dd>
            {post.character && (
              <>
                <dt>Character</dt>
                <dd>{post.character}</dd>
              </>
            )}
            {post.series && (
              <>
                <dt>Series</dt>
                <dd>{post.series}</dd>
              </>
            )}
            {post.cosplayId !== null && linkedCosplayHref && (
              <>
                <dt>From the look</dt>
                <dd>
                  <Link href={linkedCosplayHref}>See the cosplay</Link>
                </dd>
              </>
            )}
          </dl>
          {post.description && (
            <div className="description">
              <h3>About this prop</h3>
              <p>{post.description}</p>
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
