import Link from 'next/link';
import { notFound } from 'next/navigation';
import { loadArmoryPostById, loadCosplayById } from '@/lib/supabase';
import { propTypeLabel } from '@/lib/types';
import { cosplayPath } from '@/lib/urls';
import PhotoViewer from '@/components/PhotoViewer';

export const dynamic = 'force-dynamic';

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
          <h2 style={{ marginTop: 0 }}>{post.propName}</h2>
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
