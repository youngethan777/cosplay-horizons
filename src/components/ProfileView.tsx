'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import type { ArmoryPost, Article, Cosplay, GroupPhoto, Profile } from '@/lib/types';
import { FLARE_LABELS, type Badge, type FlareKind } from '@/lib/badges';
import { CosplayCard } from '@/components/CosplayCard';
import BadgeList from '@/components/BadgeList';
import { propTypeLabel } from '@/lib/types';

// Public profile page body: header (picture flush left, banner to the
// right, bio below), then tabs for looks, group photos, articles, and
// Armory posts, plus the badge section. Flares show on the look cards
// here and on the look pages, never in the main gallery.

const TABS = ['Looks', 'Group Photos', 'Articles', 'Armory'] as const;
type Tab = (typeof TABS)[number];

export default function ProfileView({
  profile,
  looks,
  flareMap,
  badges,
  groupPhotos,
  articles,
  armoryPosts,
}: {
  profile: Profile;
  looks: Cosplay[];
  flareMap: Record<number, FlareKind[]>;
  badges: Badge[];
  groupPhotos: GroupPhoto[];
  articles: Article[];
  armoryPosts: ArmoryPost[];
}) {
  const [tab, setTab] = useState<Tab>('Looks');

  return (
    <>
      <div className="profile-banner-row">
        <div className="profile-identity">
          {profile.avatarUrl ? (
            <img className="avatar large" src={profile.avatarUrl} alt={`${profile.displayName} profile picture`} width={144} height={144} />
          ) : (
            <span className="profile-hit-initial big-initial" aria-hidden="true">
              {profile.displayName.slice(0, 1).toUpperCase()}
            </span>
          )}
          <h1>{profile.displayName}</h1>
          {profile.socialUrl && (
            <p className="count">
              <a href={profile.socialUrl} target="_blank" rel="noreferrer">
                {profile.socialUrl.replace(/^https?:\/\/(www\.)?/i, '')}
              </a>
            </p>
          )}
        </div>
        {profile.bannerUrl && (
          <div className="profile-banner">
            <img src={profile.bannerUrl} alt="" />
          </div>
        )}
      </div>
      {profile.bio && <p className="profile-bio">{profile.bio}</p>}

      <div className="filters" role="tablist" aria-label="Profile sections">
        {TABS.map((t) => (
          <button
            key={t}
            type="button"
            role="tab"
            aria-selected={tab === t}
            aria-pressed={tab === t}
            onClick={() => setTab(t)}
          >
            {t}
            {t === 'Looks' ? ` (${looks.length})` : ''}
            {t === 'Group Photos' ? ` (${groupPhotos.length})` : ''}
            {t === 'Articles' ? ` (${articles.length})` : ''}
            {t === 'Armory' ? ` (${armoryPosts.length})` : ''}
          </button>
        ))}
      </div>

      {tab === 'Looks' && (
        <>
          {looks.length === 0 ? (
            <p className="count">No looks yet.</p>
          ) : (
            <div className="masonry">
              {looks.map((look) => (
                <div key={look.id} className="card-wrap">
                  <CosplayCard cosplay={look} />
                  {(flareMap[look.id] ?? []).length > 0 && (
                    <p className="flare-row">
                      {(flareMap[look.id] ?? []).map((kind) => (
                        <span key={kind} className="badge flare">
                          {FLARE_LABELS[kind]}
                        </span>
                      ))}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {tab === 'Group Photos' && (
        <>
          {groupPhotos.length === 0 ? (
            <p className="count">No group photos yet.</p>
          ) : (
            <div className="group-grid">
              {groupPhotos.map((photo) => (
                <figure key={photo.id} className="group-photo">
                  <img src={photo.photoUrl} alt={photo.caption ?? 'Group photo'} />
                  {photo.caption && <figcaption>{photo.caption}</figcaption>}
                </figure>
              ))}
            </div>
          )}
        </>
      )}

      {tab === 'Articles' && (
        <>
          {articles.length === 0 ? (
            <p className="count">No articles yet.</p>
          ) : (
            <div className="article-list">
              {articles.map((article) => (
                <article key={article.id} className="prose article">
                  <h3 style={{ marginTop: 0 }}>{article.title}</h3>
                  {article.body.split(/\n{2,}/).map((para, i) => (
                    <p key={i}>{para}</p>
                  ))}
                </article>
              ))}
            </div>
          )}
        </>
      )}

      {tab === 'Armory' && (
        <>
          {armoryPosts.length === 0 ? (
            <p className="count">No Armory posts yet.</p>
          ) : (
            <div className="masonry">
              {armoryPosts.map((post) => (
                <Link key={post.id} href={`/armory/${post.id}`} className="card">
                  {post.photoUrls[0] && (
                    <Image
                      src={post.photoUrls[0]}
                      alt={`${post.propName} by ${post.cosplayer}`}
                      width={900}
                      height={1200}
                      sizes="(max-width: 700px) 50vw, (max-width: 1000px) 33vw, 25vw"
                      loading="lazy"
                    />
                  )}
                  <div className="body">
                    <h3>{post.propName}</h3>
                    <p className="series">{propTypeLabel(post.propType)}</p>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </>
      )}

      <section className="badge-section">
        <h3>Badges</h3>
        <BadgeList badges={badges} showLocked={false} />
        <p>
          <Link href="/badges">See all badges</Link>
        </p>
      </section>
    </>
  );
}
