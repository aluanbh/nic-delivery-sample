import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  env: {
    JWT_SECRET: '+v7$g*0a%#$s$9=%+&lo5700r6c#8*^x&@2a^g%(td^yxeak(c',
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
  output: 'standalone', 
};

export default nextConfig;
