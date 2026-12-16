import {
  loadArmoryPosts,
  loadCosplays,
  loadPublicProfiles,
} from '@/lib/supabase';
import { cosplayPath } from '@/lib/urls';

// The sitemap is a hand built route handler instead of the metadata
// helper because the helper in this Next version silently drops image
// entries. Image entries matter here: photos are the main way people
// discover this site, and Google Images needs the image namespace.

export const dynamic = 'force-dynamic';

function esc(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

type Entry = { url: string; images?: string[] };

function absolutePhotos(urls: string[]): string[] {
  // Image locations must be absolute addresses; skip anything else.
  return urls.filter((u) => u.startsWith('http'));
}

export async function GET() {
  const base = 'https://www.cosplayhorizons.com';
  const cosplays = await loadCosplays();
  const [profiles, armoryPosts] = await Promise.all([
    loadPublicProfiles(),
    loadArmoryPosts(),
  ]);

  const entries: Entry[] = [
    { url: `${base}/` },
    { url: `${base}/submit` },
    { url: `${base}/remove` },
    { url: `${base}/privacy` },
    { url: `${base}/faq` },
    { url: `${base}/badges` },
    { url: `${base}/armory` },
    { url: `${base}/cosplayers` },
  ];
  for (const c of cosplays) {
    const photos =
      c.photoUrls.length > 0
        ? c.photoUrls
        : c.photoUrl
          ? [c.photoUrl]
          : [];
    const images = absolutePhotos(photos);
    entries.push({
      url: `${base}${cosplayPath(c)}`,
      ...(images.length > 0 ? { images } : {}),
    });
  }
  for (const p of profiles) {
    entries.push({ url: `${base}/cosplayer/${p.slug}` });
  }
  for (const p of armoryPosts) {
    const images = absolutePhotos(p.photoUrls);
    entries.push({
      url: `${base}/armory/${p.id}`,
      ...(images.length > 0 ? { images } : {}),
    });
  }

  const now = new Date().toISOString();
  const lines: string[] = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">',
  ];
  for (const entry of entries) {
    lines.push('<url>');
    lines.push(`<loc>${esc(entry.url)}</loc>`);
    lines.push(`<lastmod>${now}</lastmod>`);
    for (const image of entry.images ?? []) {
      lines.push(
        `<image:image><image:loc>${esc(image)}</image:loc></image:image>`,
      );
    }
    lines.push('</url>');
  }
  lines.push('</urlset>');

  return new Response(lines.join('\n'), {
    headers: { 'Content-Type': 'application/xml' },
  });
}
