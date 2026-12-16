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
    ...cosplays.map((c) => ({
      url: `${base}${cosplayPath(c)}`,
      lastModified: new Date(),
    })),
    ...profiles.map((p) => ({
      url: `${base}/cosplayer/${p.slug}`,
      lastModified: new Date(),
    })),
    ...armoryPosts.map((p) => ({
      url: `${base}/armory/${p.id}`,
      lastModified: new Date(),
    })),
  ];
}
