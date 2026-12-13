import { loadArmoryPosts } from '@/lib/supabase';
import ArmoryBrowser from '@/components/ArmoryBrowser';
import ArmoryPostSection from '@/components/ArmoryPostSection';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'The Armory: Cosplay Horizons' };

export default async function ArmoryPage() {
  const posts = await loadArmoryPosts();
  return (
    <>
      <h2>The Armory</h2>
      <p style={{ maxWidth: '68ch' }}>
        Weapons, armor, masks, and accessories, posted by the cosplayers
        who made or carried them. Anyone can browse and search the
        Armory. Account holders can post their own props.
      </p>
      <ArmoryPostSection />
      <ArmoryBrowser posts={posts} />
    </>
  );
}
