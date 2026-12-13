import { notFound } from 'next/navigation';
import {
  loadArticlesForProfile,
  loadArmoryPostsForProfile,
  loadGroupPhotosForProfile,
  loadProfileBySlug,
  loadProfileLooks,
} from '@/lib/supabase';
import { computeBadges, computeFlareMap, type FlareKind } from '@/lib/badges';
import ProfileView from '@/components/ProfileView';

export const dynamic = 'force-dynamic';

export default async function CosplayerProfilePage({
  params,
}: {
  params: { slug: string };
}) {
  const profile = await loadProfileBySlug(params.slug);
  if (!profile) notFound();
  const looks = await loadProfileLooks(profile);
  const [groupPhotos, articles, armoryPosts] = await Promise.all([
    loadGroupPhotosForProfile(profile),
    loadArticlesForProfile(profile),
    loadArmoryPostsForProfile(profile),
  ]);
  const badges = computeBadges(looks);
  const flareMapRaw = computeFlareMap(looks, profile);
  const flareMap: Record<number, FlareKind[]> = {};
  for (const [id, kinds] of flareMapRaw) flareMap[id] = kinds;

  return (
    <ProfileView
      profile={profile}
      looks={looks}
      flareMap={flareMap}
      badges={badges}
      groupPhotos={groupPhotos}
      articles={articles}
      armoryPosts={armoryPosts}
    />
  );
}
