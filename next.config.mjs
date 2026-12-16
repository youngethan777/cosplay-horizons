/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    // Local photos are served from /public/photos. Remote images are only
    // used for Supabase Storage URLs once Supabase is connected.
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '**.supabase.co',
        pathname: '/storage/v1/object/public/**',
      },
    ],
    // Trimmed Dec 15, 2026 to keep Image Optimization transformations
    // well inside the free plan allowance: WebP only (AVIF doubled the
    // variants for no visible gain), fewer device sizes, and a 30 day
    // minimum cache so each version is generated once and kept. Uploads
    // always get unique file names, so a long cache cannot go stale.
    formats: ['image/webp'],
    deviceSizes: [640, 828, 1080, 1200, 1920],
    minimumCacheTTL: 2592000,
  },
  // Keep uploads small on the server as well as the client.
  experimental: {
    serverActions: {
      bodySizeLimit: '8mb',
    },
  },
};

export default nextConfig;
