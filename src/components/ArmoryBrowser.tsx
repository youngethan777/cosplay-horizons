'use client';

import { useMemo, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import type { ArmoryPost } from '@/lib/types';
import { PROP_TYPES, propTypeLabel } from '@/lib/types';

// Browse and search the Armory. Anyone can use this; posting is
// account only and handled by the page around this component.

export default function ArmoryBrowser({ posts }: { posts: ArmoryPost[] }) {
  const [query, setQuery] = useState('');
  const [type, setType] = useState<string>('all');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return posts.filter((p) => {
      if (type !== 'all' && p.propType !== type) return false;
      if (!q) return true;
      return (
        p.propName.toLowerCase().includes(q) ||
        (p.character ?? '').toLowerCase().includes(q) ||
        (p.series ?? '').toLowerCase().includes(q) ||
        p.cosplayer.toLowerCase().includes(q)
      );
    });
  }, [posts, query, type]);

  return (
    <>
      <div className="controls">
        <label>
          <span className="count">Search by prop, character, series, or cosplayer</span>
          <input
            type="search"
            placeholder="Try “shield”, “sword”, or a cosplayer name…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search the Armory"
          />
        </label>
        <div className="filters" role="group" aria-label="Filter by prop type">
          <button
            type="button"
            aria-pressed={type === 'all'}
            onClick={() => setType('all')}
          >
            All props
          </button>
          {PROP_TYPES.map((t) => (
            <button
              key={t}
              type="button"
              aria-pressed={type === t}
              onClick={() => setType(t)}
            >
              {propTypeLabel(t)}
            </button>
          ))}
        </div>
        <p className="count" aria-live="polite">
          {filtered.length} of {posts.length} props
        </p>
      </div>

      {filtered.length === 0 ? (
        <p>No props match that search yet.</p>
      ) : (
        <div className="masonry">
          {filtered.map((post) => (
            <Link
              key={post.id}
              href={`/armory/${post.id}`}
              className="card"
              aria-label={`${post.propName} by ${post.cosplayer}`}
            >
              {post.photoUrls[0] ? (
                <div className="card-photo">
                  <Image
                    src={post.photoUrls[0]}
                    alt={`${post.propName} by ${post.cosplayer}`}
                    width={900}
                    height={1200}
                    sizes="(max-width: 700px) 50vw, (max-width: 1000px) 33vw, 25vw"
                    loading="lazy"
                  />
                  {post.photoUrls.length > 1 && (
                    <span className="photo-count">
                      {post.photoUrls.length} photos
                    </span>
                  )}
                </div>
              ) : (
                <div className="placeholder" role="img" aria-label={`No photo yet for ${post.propName}`}>
                  <span className="big" aria-hidden="true">🛡️</span>
                  <strong>Photo coming soon</strong>
                  <span>{post.propName}</span>
                </div>
              )}
              <div className="body">
                <h3>{post.propName}</h3>
                <p className="series">
                  {propTypeLabel(post.propType)}
                  {post.character ? ` · ${post.character}` : ''}
                </p>
                <p className="who">{post.cosplayer}</p>
              </div>
            </Link>
          ))}
        </div>
      )}
    </>
  );
}
