'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import type { Cosplay, PublicProfile } from '@/lib/types';
import {
  VARIANT_FILTERS,
  filterByEvent,
  filterByMainSeries,
  filterBySpecificSeries,
  filterByVariant,
  searchCosplays,
} from '@/lib/data';
import type { VariantFilter } from '@/lib/data';
import { suggestCharacterNames } from '@/lib/known-characters';
import { CosplayCard } from '@/components/CosplayCard';

export default function Gallery({
  cosplays,
  seriesList,
  mainSeriesList,
  profiles = [],
}: {
  cosplays: Cosplay[];
  seriesList: string[];
  mainSeriesList?: string[];
  specificSeriesByMain?: Record<string, string[]>;
  profiles?: PublicProfile[];
}) {
  const [query, setQuery] = useState('');
  // Series filters are plain text boxes (Ethan, Nov 18), not
  // dropdowns, selects, or checkboxes. Empty text means no filter.
  // The boxes are independent and all apply together.
  const [mainSeries, setMainSeries] = useState('');
  const [specificSeries, setSpecificSeries] = useState('');
  const [event, setEvent] = useState('');
  const [variant, setVariant] = useState<VariantFilter>('All looks');

  const mains = mainSeriesList ?? [];
  // Datalist suggestions only. The user can type anything.
  // Specific suggestions are the full list of specific series.
  const specificOptions = seriesList;
  const eventOptions = useMemo(
    () =>
      Array.from(
        new Set(cosplays.map((c) => c.event).filter((e): e is string => Boolean(e))),
      ).sort(),
    [cosplays],
  );

  const filtered = useMemo(() => {
    return filterByVariant(
      filterByEvent(
        filterBySpecificSeries(
          filterByMainSeries(searchCosplays(cosplays, query), mainSeries),
          specificSeries,
        ),
        event,
      ),
      variant,
    );
  }, [cosplays, query, mainSeries, specificSeries, event, variant]);

  // Cosplayer search surfaces the matching profile at the top.
  const matchedProfiles = useMemo(() => {
    const q = query.trim().toLowerCase().replace(/^@/, '');
    if (!q) return [];
    return profiles.filter(
      (p) =>
        p.displayName.toLowerCase().includes(q) ||
        (p.socialUrl ?? '').toLowerCase().includes(q),
    );
  }, [profiles, query]);

  // When a searched character name exists in more than one series,
  // group the results under character and series headings so the two
  // are never mixed up (the cosplay.com lesson).
  const groups = useMemo(() => {
    if (!query.trim()) return null;
    const byCharacter = new Map<string, Cosplay[]>();
    for (const c of filtered) {
      const key = c.character.toLowerCase();
      if (!byCharacter.has(key)) byCharacter.set(key, []);
      byCharacter.get(key)!.push(c);
    }
    for (const looks of byCharacter.values()) {
      const seriesSet = new Set(looks.map((l) => l.series));
      if (seriesSet.size > 1) {
        const grouped = new Map<string, Cosplay[]>();
        for (const look of filtered) {
          const key = `${look.character} · ${look.series}`;
          if (!grouped.has(key)) grouped.set(key, []);
          grouped.get(key)!.push(look);
        }
        return Array.from(grouped.entries()).map(([heading, looks]) => ({
          heading,
          looks,
        }));
      }
    }
    return null;
  }, [filtered, query]);

  const suggestions = useMemo(() => {
    if (filtered.length > 0 || !query.trim()) return [];
    return suggestCharacterNames(
      query,
      cosplays.map((c) => c.character),
    );
  }, [filtered, query, cosplays]);

  return (
    <>
      <div className="controls">
        <label>
          <span className="count">Search by character or cosplayer</span>
          <input
            type="search"
            placeholder="Try “Agate”, “Leon”, or “@camelcosplays”…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search by character or cosplayer"
          />
        </label>
        <div className="series-filters">
          <label>
            <span className="count">Main series</span>
            <input
              type="text"
              placeholder="e.g. Trails or Fire Emblem"
              value={mainSeries}
              onChange={(e) => setMainSeries(e.target.value)}
              list="main-series-filter"
              aria-label="Filter by main series"
            />
            <datalist id="main-series-filter">
              {mains.map((s) => (
                <option key={s} value={s} />
              ))}
            </datalist>
          </label>
          <label>
            <span className="count">Specific series (optional)</span>
            <input
              type="text"
              placeholder="e.g. Fire Emblem Three Houses"
              value={specificSeries}
              onChange={(e) => setSpecificSeries(e.target.value)}
              list="specific-series-filter"
              aria-label="Filter by specific series"
            />
            <datalist id="specific-series-filter">
              {specificOptions.map((s) => (
                <option key={s} value={s} />
              ))}
            </datalist>
          </label>
          <label>
            <span className="count">Event or convention</span>
            <input
              type="text"
              placeholder="e.g. Anime Expo"
              value={event}
              onChange={(e) => setEvent(e.target.value)}
              list="event-filter"
              aria-label="Filter by event or convention"
            />
            <datalist id="event-filter">
              {eventOptions.map((s) => (
                <option key={s} value={s} />
              ))}
            </datalist>
          </label>
        </div>
        <div
          className="filters"
          role="group"
          aria-label="Filter by variant"
        >
          {VARIANT_FILTERS.map((v) => (
            <button
              key={v}
              type="button"
              aria-pressed={variant === v}
              onClick={() => setVariant(v)}
            >
              {v}
            </button>
          ))}
        </div>
        <p className="count" aria-live="polite">
          {filtered.length} of {cosplays.length} looks
          {query ? ` matching “${query}”` : ''}
          {mainSeries.trim() ? ` in ${mainSeries.trim()}` : ''}
          {specificSeries.trim() ? ` · ${specificSeries.trim()}` : ''}
          {event.trim() ? ` · ${event.trim()}` : ''}
          {variant !== 'All looks' ? ` · ${variant}` : ''}
        </p>
      </div>

      {matchedProfiles.length > 0 && (
        <div className="profile-hits">
          {matchedProfiles.map((p) => (
            <Link key={p.slug} href={`/cosplayer/${p.slug}`} className="profile-hit">
              {p.avatarUrl ? (
                <img src={p.avatarUrl} alt="" width={44} height={44} />
              ) : (
                <span className="profile-hit-initial" aria-hidden="true">
                  {p.displayName.slice(0, 1).toUpperCase()}
                </span>
              )}
              <span>
                <strong>{p.displayName}</strong>
                <span className="count"> Cosplayer profile · {p.lookCount} looks</span>
              </span>
            </Link>
          ))}
        </div>
      )}

      {filtered.length === 0 ? (
        <div>
          <p>
            No looks match that search yet. Try a different character or
            cosplayer, or <a href="/submit">make a submission</a>.
          </p>
          {suggestions.length > 0 && (
            <p className="warning" role="status">
              Did you mean{' '}
              {suggestions.map((name, i) => (
                <span key={name}>
                  {i > 0 ? ' or ' : ''}
                  <button
                    type="button"
                    className="btn secondary"
                    onClick={() => setQuery(name)}
                  >
                    {name}
                  </button>
                </span>
              ))}
              ?
            </p>
          )}
        </div>
      ) : groups ? (
        groups.map((group) => (
          <section key={group.heading} className="result-group">
            <h3>{group.heading}</h3>
            <div className="masonry">
              {group.looks.map((c) => (
                <CosplayCard key={c.id} cosplay={c} />
              ))}
            </div>
          </section>
        ))
      ) : (
        <div className="masonry">
          {filtered.map((c) => (
            <CosplayCard key={c.id} cosplay={c} />
          ))}
        </div>
      )}
    </>
  );
}
