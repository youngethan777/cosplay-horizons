import type { Cosplay } from './types';

/**
 * Canonical public path helpers.
 *
 * Cosplay detail URLs carry a readable character slug plus the stable
 * numeric id, for example /cosplay/kamen-rider-wizard-11. The id is
 * what actually identifies the look, so an older or mistyped slug can
 * always be redirected to the current canonical address.
 */
export function slugifyForUrl(value: string): string {
  const slug = value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .replace(/-{2,}/g, '-');

  if (!slug) return 'cosplay';
  if (slug.length <= 80) return slug;

  const trimmed = slug.slice(0, 80).replace(/-+$/g, '');
  const lastBreak = trimmed.lastIndexOf('-');
  return lastBreak >= 40 ? trimmed.slice(0, lastBreak) : trimmed;
}

export function cosplaySlugParam(
  cosplay: Pick<Cosplay, 'id' | 'character'>,
): string {
  return `${slugifyForUrl(cosplay.character)}-${cosplay.id}`;
}

export function cosplayPath(
  cosplay: Pick<Cosplay, 'id' | 'character'>,
): string {
  return `/cosplay/${cosplaySlugParam(cosplay)}`;
}

/**
 * Accepts the canonical slug form and the legacy numeric form.
 * Returns null when the segment has no usable trailing id.
 */
export function parseCosplayIdFromParam(param: string): number | null {
  const decoded = (() => {
    try {
      return decodeURIComponent(param);
    } catch {
      return param;
    }
  })();
  const match = decoded.match(/(?:^|-)(\d+)$/);
  if (!match) return null;
  const id = Number(match[1]);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}
