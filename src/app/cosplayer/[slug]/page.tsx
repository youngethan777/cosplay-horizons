import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import {
  loadArticlesForProfile,
  loadArmoryPostsForProfile,
  loadGroupPhotosForProfile,
  loadProfileBySlug,
  loadProfileLooks,
} from '@/lib/supabase';
import { getCoverPhoto } from '@/lib/types';
import { computeBadges, computeFlareMap, type FlareKind } from '@/lib/badges';
import ProfileView from '@/components/ProfileView';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: { slug: string };
}): Promise<Metadata> {
  const profile = await loadProfileBySlug(params.slug);
  if (!profile) {
    return { title: 'Cosplayer not found | Cosplay Horizons' };
  }
  const looks = await loadProfileLooks(profile);
  const title = `${profile.displayName} cosplays | Cosplay Horizons`;
  const description =
    looks.length > 0
      ? `See ${looks.length} ${looks.length === 1 ? 'cosplay' : 'cosplays'} by ${profile.displayName} on Cosplay Horizons, with credit and social links.`
      : `Cosplays by ${profile.displayName} on Cosplay Horizons, with credit and social links.`;
  const image =
    profile.avatarUrl ?? (looks[0] ? getCoverPhoto(looks[0]) : null);
  const canonical = `/cosplayer/${profile.slug}`;
  return {
    title,
    description,
    alternates: { canonical },
    openGraph: {
      title: `${profile.displayName} cosplays`,
      description,
      url: canonical,
      type: 'profile',
      ...(image ? { images: [{ url: image, alt: profile.displayName }] } : {}),
    },
    twitter: {
      card: image ? 'summary_large_image' : 'summary',
      title: `${profile.displayName} cosplays`,
      description,
      ...(image ? { images: [image] } : {}),
    },
  };
}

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
