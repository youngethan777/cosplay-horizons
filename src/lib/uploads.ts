import type { SupabaseClient } from '@supabase/supabase-js';
import { isVariantType, type VariantType } from './types';
import { normalizeSocialUrl } from './social-url';
import { slugifyForUrl } from './urls';

// Server-only helpers shared by the guest submission route and the
// account posting routes, so photo handling and field parsing behave
// exactly the same in both.

export {
  ALLOWED_PHOTO_TYPES,
  MAX_PHOTO_BYTES,
  MAX_PHOTOS,
  DESCRIPTION_MAX_LENGTH,
} from './uploads-shared';
import {
  ALLOWED_PHOTO_TYPES,
  DESCRIPTION_MAX_LENGTH,
  MAX_PHOTO_BYTES,
  MAX_PHOTOS,
} from './uploads-shared';

export type PhotoUploadResult =
  | { ok: true; paths: string[]; fileNames: string[]; publicUrls: string[] }
  | { ok: false; error: string };

/** Validate photo files the same way for every posting route. */
export function validatePhotos(photos: File[]): string | null {
  if (photos.length === 0) return 'Please upload a photo.';
  if (photos.length > MAX_PHOTOS) {
    return `You can upload up to ${MAX_PHOTOS} photos.`;
  }
  for (const photo of photos) {
    if (!ALLOWED_PHOTO_TYPES.includes(photo.type)) {
      return 'Photos must be JPG, PNG, WebP, or GIF.';
    }
    if (photo.size > MAX_PHOTO_BYTES) {
      return 'Each photo must be 8 MB or smaller.';
    }
  }
  return null;
}

/**
 * Upload photos to the public bucket and return paths and public URLs.
 * When a name hint is given (a character or prop name), the stored file
 * name starts with its slug so image search engines get a useful file
 * name. A timestamp and random suffix keep every upload unique, so the
 * long optimizer cache can never serve a replaced photo by mistake.
 */
export async function uploadPhotos(
  admin: SupabaseClient,
  photos: File[],
  prefix: string,
  nameHint?: string,
): Promise<PhotoUploadResult> {
  const paths: string[] = [];
  const fileNames: string[] = [];
  const publicUrls: string[] = [];
  const slug = nameHint ? slugifyForUrl(nameHint) : '';
  for (const photo of photos) {
    const ext = photo.name.split('.').pop()?.toLowerCase() || 'jpg';
    const path = `${prefix}/${slug ? `${slug}-` : ''}${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const bytes = await photo.arrayBuffer();
    const { error } = await admin.storage
      .from('cosplay-photos')
      .upload(path, bytes, { contentType: photo.type, upsert: false });
    if (error) {
      return { ok: false, error: 'Could not save the photo. Please try again.' };
    }
    paths.push(path);
    fileNames.push(photo.name);
    publicUrls.push(
      admin.storage.from('cosplay-photos').getPublicUrl(path).data.publicUrl,
    );
  }
  return { ok: true, paths, fileNames, publicUrls };
}

export type CosplayFormFields = {
  character: string;
  mainSeries: string | null;
  series: string;
  noLastName: boolean;
  variantType: VariantType;
  variantLabel: string | null;
  description: string | null;
  isOc: boolean;
  event: string | null;
  date: string | null;
  photographer: string | null;
  photographerUrl: string | null;
};

/**
 * Parse the shared cosplay fields out of a posting form. Returns the
 * fields, or an error string. Series handling matches V1: the specific
 * series wins, the main series is the fallback, and for original
 * characters the series field holds the genre or OC source.
 */
export function parseCosplayForm(
  form: FormData,
): { fields: CosplayFormFields; error: null } | { fields: null; error: string } {
  const character = String(form.get('character') || '').trim();
  const specificSeries = String(form.get('series') || '').trim();
  const mainSeriesRaw = String(form.get('mainSeries') || '').trim();
  const isOc = form.get('isOc') === 'true' || form.get('isOc') === 'on';
  const series = specificSeries || mainSeriesRaw;
  const mainSeries = isOc ? null : mainSeriesRaw || series || null;
  const noLastName =
    form.get('noLastName') === 'true' || form.get('noLastName') === 'on';
  const rawVariant = form.get('variantType');
  const variantType: VariantType = isVariantType(rawVariant)
    ? rawVariant
    : 'traditional';
  const variantLabel =
    variantType === 'other'
      ? String(form.get('variantLabel') || '').trim()
      : null;
  const descriptionRaw = String(form.get('description') || '').trim();
  if (!character || !series) {
    return {
      fields: null,
      error: isOc
        ? 'OC name and a genre or OC source are required.'
        : 'Character and a series are required.',
    };
  }
  if (variantType === 'other' && !variantLabel) {
    return { fields: null, error: 'Please name the variant when you choose Other.' };
  }
  if (descriptionRaw.length > DESCRIPTION_MAX_LENGTH) {
    return {
      fields: null,
      error: `Please keep the description to ${DESCRIPTION_MAX_LENGTH} characters or fewer.`,
    };
  }
  return {
    fields: {
      character,
      mainSeries: mainSeries || null,
      series,
      noLastName,
      variantType,
      variantLabel,
      description: descriptionRaw || null,
      isOc,
      event: String(form.get('event') || '').trim() || null,
      date: String(form.get('date') || '').trim() || null,
      photographer: String(form.get('photographer') || '').trim() || null,
      photographerUrl:
        normalizeSocialUrl(String(form.get('photographerUrl') || '')) || null,
    },
    error: null,
  };
}

/** Cosplay ids are assigned by the database (cosplays_id_seq default). */
