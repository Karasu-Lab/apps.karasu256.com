import { withUi } from '@karasu-lab/ui/next';
import { initOpenNextCloudflareForDev } from '@opennextjs/cloudflare';
import type { NextConfig } from 'next';

if (process.env.NODE_ENV === 'development') initOpenNextCloudflareForDev({ environment: 'local' });

const nextConfig: NextConfig = {
  transpilePackages: ['access', 'contract', '@karasu-lab/ui'],
  turbopack: {},
};

export default withUi(nextConfig);
