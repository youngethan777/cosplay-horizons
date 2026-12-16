import {
  loadArmoryPosts,
  loadCosplays,
  loadPublicProfiles,
} from '@/lib/supabase';
import { cosplayPath } from '@/lib/urls';

export default async function sitemap() {
  const base = 'https://www.cosplayhorizons.com';
  const cosplays = await loadCosplays();
  const [profiles, armoryPosts] = await Promise.all([
    loadPublicProfiles(),
    loadArmoryPosts(),
  ]);
  return [
    { url: `${base}/`, lastModified: new Date() },
    { url: `${base}/submit`, lastModified: new Date() },
    { url: `${base}/remove`, lastModified: new Date() },
    { url: `${base}/privacy`, lastModified: new Date() },
    { url: `${base}/faq`, lastModified: new Date() },
    { url: `${base}/badges`, lastModified: new Date() },
    { url: `${base}/armory`, lastModified: new Date() },
    { url: `${base}/cosplayers`, lastModified: new Date() },
    ...cosplays.map((c) => {
      const allPhotos = c.photoUrls.length > 0
        ? c.photoUrls
        : c.photoUrl
          ? [c.photoUrl]
          : [];
      // Image entries must be absolute addresses; skip anything else.
      const images = allPhotos.filter((u) => u.startsWith('http'));
      return {
        url: `${base}${cosplayPath(c)}`,
        lastModified: new Date(),
        // Image entries help Google Images find every photo, not just
        // the cover. Photos are the main way people discover this site.
        ...(images.length > 0 ? { images } : {}),
      };
    }),
    ...profiles.map((p) => ({
      url: `${base}/cosplayer/${p.slug}`,
      lastModified: new Date(),
    })),
    ...armoryPosts.map((p) => {
      const images = p.photoUrls.filter((u) => u.startsWith('http'));
      return {
        url: `${base}/armory/${p.id}`,
        lastModified: new Date(),
        ...(images.length > 0 ? { images } : {}),
      };
    }),
  ];
}
