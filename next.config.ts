import type {NextConfig} from 'next';

const nextConfig: NextConfig = {
  /* config options here */
  typescript: {
    ignoreBuildErrors: true,
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
   env: {
    NEXT_PUBLIC_GOOGLE_MAPS_API_KEY: 'AIzaSyC_rTevFaY1t39bDya5zY4RHFNjCsZptfQ',
  },
};

export default nextConfig;
