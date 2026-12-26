import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  transpilePackages: ['vizion-editor'],
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'picsum.photos',
        pathname: '/**',
      },
    ],
  },
};

export default nextConfig;
