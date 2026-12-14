import type { Cosplay, Profile } from './types';

/**
 * Earned badges and Photo Flares for Cosplay Horizons accounts
 * (Ethan's V2 design doc, Dec 2026).
 *
 * Badges are computed from an account's live looks (approved and not
 * hidden, not deleted). Nothing is stored: add, hide, or delete a look
 * and the badges and flares are recalculated on the next read.
 *
 * Count badges count UNIQUE characters. Variants of one character
 * count once toward the count tiers and toward the variant tiers
 * instead. A character's variant identity is its variant type plus its
 * variant label, and the traditional look counts as one variant.
 *
 * Theme mapping for free text variant labels:
 *   christmas: variant_type 'christmas', or a label mentioning
 *     christmas, winter, xmas, or holiday
 *   halloween: variant_type 'halloween', or a label mentioning
 *     halloween or spooky
 *   formal: a label mentioning formal, gown, tux, suit, or dressed
 *   summer: a label mentioning beach, summer, swimsuit, or swim
 * A traditional look never counts toward a theme.
 */

export type Badge = {
  id: string;
  name: string;
  text: string;
  earned: boolean;
};

type BadgeDef = {
  id: string;
  name: string;
  text: string;
};

export const COUNT_BADGES: (BadgeDef & { threshold: number })[] = [
  { id: 'count-1', threshold: 1, name: 'First Cosplay', text: 'The first of many. It starts here.' },
  { id: 'count-2', threshold: 2, name: 'Second Cosplay', text: 'Two characters down. Many to go.' },
  { id: 'count-3', threshold: 3, name: 'Third Cosplay', text: 'Third time is the charm. May many more cosplays come.' },
  { id: 'count-5', threshold: 5, name: 'Five Cosplays', text: 'Five cosplays is experience.' },
  { id: 'count-10', threshold: 10, name: 'Ten Cosplays', text: 'Ten cosplays is a lot.' },
  { id: 'count-15', threshold: 15, name: 'Fifteen Cosplays', text: 'Fifteen cosplays is getting serious.' },
  { id: 'count-20', threshold: 20, name: 'Twenty Cosplays', text: 'Twenty cosplays is impressive.' },
  { id: 'count-30', threshold: 30, name: 'Thirty Cosplays', text: 'Thirty cosplays amazing.' },
  { id: 'count-40', threshold: 40, name: 'Forty Cosplays', text: 'Forty cosplays is extraordinary' },
  { id: 'count-50', threshold: 50, name: 'Fifty Cosplays', text: 'Fifty cosplays is monumental' },
  { id: 'count-60', threshold: 60, name: 'Sixty Cosplays', text: 'Sixty cosplays, you must be a cosplay guru.' },
  { id: 'count-70', threshold: 70, name: 'Seventy Cosplays', text: 'Seventy cosplays, wow, just wow.' },
  { id: 'count-80', threshold: 80, name: 'Eighty Cosplays', text: 'Eighty cosplays, dang, you must be an expert by now.' },
  { id: 'count-90', threshold: 90, name: 'Ninety Cosplays', text: 'Ninety cosplays, I’m running out of words.' },
  { id: 'count-100', threshold: 100, name: 'One Hundred Cosplays', text: 'Umm, serious talk... Is your wallet okay? GGWP.' },
];

export const VARIANT_BADGES: (BadgeDef & { threshold: number })[] = [
  { id: 'variant-2', threshold: 2, name: 'Changing it Up', text: 'Two different variants of the same character (traditional is counted as one variant)' },
  { id: 'variant-3', threshold: 3, name: 'Variety is Cool', text: 'Three different variants of the same character (traditional is counted as one variant)' },
  { id: 'variant-4', threshold: 4, name: 'Wardrobe Power Up', text: 'Four different variants of the same character (traditional is counted as one variant)' },
  { id: 'variant-5', threshold: 5, name: 'Embodiment of the Soul', text: 'Five different variants of the same character (traditional is counted as one variant). You are either very creative or your character changes outfits often.' },
  { id: 'variant-10', threshold: 10, name: 'Eternal Incarnation', text: 'The soul did not just take form. It kept coming back.' },
];

export type ThemeKey = 'christmas' | 'halloween' | 'formal' | 'summer';

export const THEME_BADGES: (BadgeDef & { theme: ThemeKey })[] = [
  { id: 'theme-christmas', theme: 'christmas', name: 'Merry Christmas Indeed', text: 'One variant of a Christmas or winter holidays themed character.' },
  { id: 'theme-halloween', theme: 'halloween', name: 'Happy Halloween', text: 'One variant of a spooky or Halloween themed cosplay of a character.' },
  { id: 'theme-formal', theme: 'formal', name: 'Dressed to the Nines', text: 'One variant of a formal outfit for a character' },
  { id: 'theme-summer', theme: 'summer', name: 'Summer Lovin’', text: 'One variant of a beach, summer, or swimsuit version of a character.' },
];

export function normalizeName(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, ' ');
}

/** The theme a look belongs to, or null. Traditional looks have none. */
export function themeOfLook(look: {
  variantType: string;
  variantLabel: string | null;
}): ThemeKey | null {
  if (look.variantType === 'traditional') return null;
  if (look.variantType === 'christmas') return 'christmas';
  if (look.variantType === 'halloween') return 'halloween';
  const label = (look.variantLabel ?? '').toLowerCase();
  if (/christmas|winter|xmas|holiday/.test(label)) return 'christmas';
  if (/halloween|spooky/.test(label)) return 'halloween';
  if (/formal|gown|tux|suit|dressed/.test(label)) return 'formal';
  if (/beach|summer|swimsuit|swim/.test(label)) return 'summer';
  return null;
}

function variantKey(look: Cosplay): string {
  return `${look.variantType}|${normalizeName(look.variantLabel ?? '')}`;
}

/** Distinct variant count per character, keyed by normalized character. */
export function variantsPerCharacter(looks: Cosplay[]): Map<string, Set<string>> {
  const map = new Map<string, Set<string>>();
  for (const look of looks) {
    const key = normalizeName(look.character);
    if (!map.has(key)) map.set(key, new Set());
    map.get(key)!.add(variantKey(look));
  }
  return map;
}

export function computeBadges(looks: Cosplay[]): Badge[] {
  const uniqueCharacters = new Set(looks.map((l) => normalizeName(l.character)));
  const perCharacter = variantsPerCharacter(looks);
  const maxVariants = Math.max(0, ...Array.from(perCharacter.values()).map((s) => s.size));
  const themes = new Set<ThemeKey>();
  for (const look of looks) {
    const theme = themeOfLook(look);
    if (theme) themes.add(theme);
  }
  const badges: Badge[] = [];
  for (const def of COUNT_BADGES) {
    badges.push({ ...def, earned: uniqueCharacters.size >= def.threshold });
  }
  for (const def of VARIANT_BADGES) {
    badges.push({ ...def, earned: maxVariants >= def.threshold });
  }
  for (const def of THEME_BADGES) {
    badges.push({ ...def, earned: themes.has(def.theme) });
  }
  return badges;
}

/** Count of distinct variants per theme, keyed by theme. */
export function themeVariantCounts(looks: Cosplay[]): Map<ThemeKey, Set<string>> {
  const map = new Map<ThemeKey, Set<string>>();
  for (const look of looks) {
    const theme = themeOfLook(look);
    if (!theme) continue;
    if (!map.has(theme)) map.set(theme, new Set());
    // A theme variant is one character in that theme; count distinct
    // character plus label pairs so two different themed looks count.
    map.get(theme)!.add(`${normalizeName(look.character)}|${variantKey(look)}`);
  }
  return map;
}

/**
 * Parse a free text look date ("Jul 2026", "Oct 14, 2026", "2026",
 * "Sep 20, 2026") into a sortable number. Returns null when no year
 * can be found. Month and day default to the start of the period, so
 * a bare year sorts before any month in that year.
 */
export function parseLookDate(date: string | null): number | null {
  if (!date) return null;
  const yearMatch = date.match(/(19|20)\d{2}/);
  if (!yearMatch) return null;
  const year = Number(yearMatch[0]);
  const months: Record<string, number> = {
    jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6,
    jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12,
  };
  const lower = date.toLowerCase();
  let month = 0;
  for (const [name, num] of Object.entries(months)) {
    if (lower.includes(name)) {
      month = num;
      break;
    }
  }
  const dayMatch = date.replace(yearMatch[0], ' ').match(/\b([0-3]?\d)\b/);
  const day = dayMatch ? Math.min(31, Number(dayMatch[1])) : 0;
  return year * 10000 + month * 100 + day;
}

export type FlareKind = 'first' | 'favorite' | 'most-cosplayed' | 'most-recent';

export const FLARE_LABELS: Record<FlareKind, string> = {
  first: 'First Cosplay',
  favorite: 'Favorite Cosplay',
  'most-cosplayed': 'Most Cosplayed',
  'most-recent': 'Most Recent Cosplay',
};

/**
 * Compute the Photo Flares for a set of live looks belonging to one
 * account. Returns a map from cosplay id to its flare kinds.
 * First and Favorite come from the flags stored on the looks.
 * Most Cosplayed tags every live look of the character the account
 * has cosplayed most (ties go to the character whose first look
 * appears first). Most Recent tags the look or looks with the latest
 * self reported date. Hidden looks are never in the input, so they
 * never carry flares.
 */
export function computeFlareMap(
  looks: Cosplay[],
  toggles: Pick<Profile, 'mostCosplayedOff' | 'mostRecentOff'>,
): Map<number, FlareKind[]> {
  const map = new Map<number, FlareKind[]>();
  const add = (id: number, kind: FlareKind) => {
    const arr = map.get(id) ?? [];
    arr.push(kind);
    map.set(id, arr);
  };
  for (const look of looks) {
    if (look.flareFirst) add(look.id, 'first');
    if (look.flareFavorite) add(look.id, 'favorite');
  }
  if (!toggles.mostCosplayedOff && looks.length > 0) {
    const counts = new Map<string, number>();
    for (const look of looks) {
      const key = normalizeName(look.character);
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    let bestKey: string | null = null;
    let bestCount = 0;
    for (const look of looks) {
      const key = normalizeName(look.character);
      const count = counts.get(key) ?? 0;
      if (count > bestCount) {
        bestCount = count;
        bestKey = key;
      }
    }
    if (bestKey && bestCount > 1) {
      for (const look of looks) {
        if (normalizeName(look.character) === bestKey) add(look.id, 'most-cosplayed');
      }
    }
  }
  if (!toggles.mostRecentOff && looks.length > 0) {
    let best: number | null = null;
    for (const look of looks) {
      const parsed = parseLookDate(look.date);
      if (parsed !== null && (best === null || parsed > best)) best = parsed;
    }
    if (best !== null) {
      for (const look of looks) {
        if (parseLookDate(look.date) === best) add(look.id, 'most-recent');
      }
    }
  }
  return map;
}

export type ApproachNote = {
  profileSlug: string;
  displayName: string;
  kind: 'theme' | 'series';
  label: string;
  count: number;
  approaching: number;
};

/**
 * Ethan wants to know when accounts get close to new badge tiers so
 * he can create them: close to 3 variants of one theme, and close to
 * 3 and to 5 unique characters from one series. Series tiers count
 * unique characters within the series, not total looks: two variants
 * of one character in a series count as 1 unique character toward a
 * series tier. "Approaching" here means exactly one below the tier
 * (2 of a theme, 2 or 4 unique characters of a series).
 */
export function computeApproachNotes(
  accounts: { profile: Pick<Profile, 'slug' | 'displayName'>; looks: Cosplay[] }[],
): ApproachNote[] {
  const notes: ApproachNote[] = [];
  for (const { profile, looks } of accounts) {
    const themes = themeVariantCounts(looks);
    for (const [theme, set] of themes) {
      if (set.size === 2) {
        notes.push({
          profileSlug: profile.slug,
          displayName: profile.displayName,
          kind: 'theme',
          label: theme,
          count: set.size,
          approaching: 3,
        });
      }
    }
    const seriesCharacters = new Map<string, Set<string>>();
    for (const look of looks) {
      const key = look.mainSeries ?? look.series;
      if (!seriesCharacters.has(key)) seriesCharacters.set(key, new Set());
      seriesCharacters.get(key)!.add(normalizeName(look.character));
    }
    for (const [series, characters] of seriesCharacters) {
      const count = characters.size;
      if (count === 2 || count === 4) {
        notes.push({
          profileSlug: profile.slug,
          displayName: profile.displayName,
          kind: 'series',
          label: series,
          count,
          approaching: count + 1,
        });
      }
    }
  }
  return notes;
}
