export type VariantType = 'traditional' | 'christmas' | 'halloween' | 'other';

export const VARIANT_TYPES: VariantType[] = [
  'traditional',
  'christmas',
  'halloween',
  'other',
];

export function isVariantType(value: unknown): value is VariantType {
  return (
    typeof value === 'string' &&
    (VARIANT_TYPES as string[]).includes(value)
  );
}

/** Human-readable label for a variant. `other` uses the custom label. */
export function variantDisplayName(
  variantType: VariantType,
  variantLabel: string | null,
): string {
  switch (variantType) {
    case 'christmas':
      return 'Christmas variant';
    case 'halloween':
      return 'Halloween variant';
    case 'other':
      return variantLabel ? `${variantLabel} variant` : 'Variant';
    case 'traditional':
    default:
      return 'Traditional';
  }
}

export type Cosplay = {
  id: number;
  character: string;
  /** Wide category, e.g. "Trails". Series is the specific series. */
  mainSeries: string | null;
  /** Specific series, e.g. "Trails in the Sky". For OCs, the genre or OC source. */
  series: string;
  cosplayer: string;
  cosplayerHandle: string;
  instagramUrl: string;
  event: string | null;
  date: string | null;
  photographer: string | null;
  photographerUrl: string | null;
  /** Cover photo, kept for backward compatibility. Always photoUrls[0]. */
  photoUrl: string | null;
  /** All photos, first = cover. Backfilled from photoUrl when absent. */
  photoUrls: string[];
  hasPhoto: boolean;
  /** Variant of the look; 'traditional' is the default (12 of the 13 seeded entries; id 3 is the Cupsleeve variant). */
  variantType: VariantType;
  /** Custom variant name, only used when variantType is 'other'. */
  variantLabel: string | null;
  isFavorite: boolean;
  isFirstCosplay: boolean;
  /** Internal notes, never shown on the public site. */
  notes: string | null;
  /** V2: public description written by the poster, shown under the photos. */
  description: string | null;
  /** V2: true when this look is an original character. */
  isOc: boolean;
  /** V2: profile id (uuid) of the account that owns this look, or null for guest looks. */
  ownerId: string | null;
  /** V2: holder chosen Photo Flares stored on the look itself. */
  flareFirst: boolean;
  flareFavorite: boolean;
};

/** Cover photo: first of photoUrls, falling back to the legacy photoUrl. */
export function getCoverPhoto(cosplay: Cosplay): string | null {
  return cosplay.photoUrls?.[0] ?? cosplay.photoUrl ?? null;
}

/** All photos for a look, in display order (cover first). */
export function getPhotoUrls(cosplay: Cosplay): string[] {
  if (cosplay.photoUrls && cosplay.photoUrls.length > 0)
    return cosplay.photoUrls;
  return cosplay.photoUrl ? [cosplay.photoUrl] : [];
}

export type Submission = {
  id?: string;
  character: string;
  /** Wide category, e.g. "Trails" (optional on submit). */
  mainSeries: string | null;
  /** Specific series, e.g. "Trails in the Sky". For OCs, the genre or OC source. */
  series: string;
  cosplayer: string;
  instagramUrl: string | null;
  event: string | null;
  date: string | null;
  photographer: string | null;
  photographerUrl: string | null;
  /** Cover photo path in storage (first of photoPaths), legacy field. */
  photoPath?: string | null;
  /** All uploaded photo paths in storage, first = cover. */
  photoPaths: string[];
  photoFileName: string | null;
  /** File names matching photoPaths, in the same order. */
  photoFileNames: string[];
  variantType: VariantType;
  variantLabel: string | null;
  /** Submitter confirmed this character has no last name. */
  noLastName?: boolean;
  /** V2: public description written by the poster. */
  description?: string | null;
  /** V2: true when this submission is an original character. */
  isOc?: boolean;
  /** V2: profile id when the submission came from an account, else null. */
  ownerId?: string | null;
  consent: boolean;
  status: 'pending' | 'approved' | 'rejected';
  createdAt?: string;
};

export type TakedownRequest = {
  id?: string;
  cosplayId: number | null;
  character: string | null;
  requesterName: string;
  contact: string;
  reason: string;
  status: 'open' | 'actioned' | 'declined';
  createdAt?: string;
};

/** V2: a Cosplay Horizons account profile. */
export type Profile = {
  /** Row id (uuid), or the slug for the seeded preview fallback. */
  id: string;
  /** Supabase Auth user id, or null for the seeded preview fallback. */
  authUserId: string | null;
  /** URL slug for /cosplayer/<slug>. */
  slug: string;
  displayName: string;
  /** Credit link for the cosplayer, any platform. */
  socialUrl: string | null;
  socialPlatform: string | null;
  bio: string | null;
  avatarUrl: string | null;
  bannerUrl: string | null;
  profilePublic: boolean;
  claimVerifiedAt: string | null;
  /** Holder toggles for the automatic Photo Flares. */
  mostCosplayedOff: boolean;
  mostRecentOff: boolean;
  deletedAt: string | null;
  /** How the account was deleted: looks left as guest entries, or everything deleted. */
  deletionMode: 'leave' | 'delete-all' | null;
  createdAt: string | null;
};

/** Lightweight profile shape used by search results and the A to Z index. */
export type PublicProfile = {
  slug: string;
  displayName: string;
  socialUrl: string | null;
  avatarUrl: string | null;
  lookCount: number;
};

export const PROP_TYPES = ['weapon', 'armor', 'mask', 'accessory'] as const;
export type PropType = (typeof PROP_TYPES)[number];

export function isPropType(value: unknown): value is PropType {
  return (
    typeof value === 'string' && (PROP_TYPES as readonly string[]).includes(value)
  );
}

export function propTypeLabel(propType: PropType): string {
  switch (propType) {
    case 'weapon':
      return 'Weapon';
    case 'armor':
      return 'Armor';
    case 'mask':
      return 'Mask';
    case 'accessory':
      return 'Accessory';
  }
}

/** V2: one Armory post (a prop by an account holder). */
export type ArmoryPost = {
  id: number;
  profileId: string | null;
  /** Display name snapshot, so the credit survives profile changes. */
  cosplayer: string;
  /** Profile slug when the owner profile is public, for linking. */
  ownerSlug: string | null;
  propName: string;
  propType: PropType;
  character: string | null;
  series: string | null;
  cosplayId: number | null;
  photoUrls: string[];
  description: string | null;
  createdAt: string | null;
};

/** V2: one blog article on a profile. */
export type Article = {
  id: number;
  profileId: string | null;
  title: string;
  body: string;
  createdAt: string | null;
  updatedAt: string | null;
};

/** V2: one photo in a profile group photo album. */
export type GroupPhoto = {
  id: number;
  profileId: string | null;
  photoUrl: string;
  caption: string | null;
  createdAt: string | null;
};

/** V2: a message inside an account (check results, claim updates). */
export type AccountMessage = {
  id: string;
  kind: string;
  subject: string;
  body: string;
  relatedCosplayId: number | null;
  readAt: string | null;
  createdAt: string | null;
};
