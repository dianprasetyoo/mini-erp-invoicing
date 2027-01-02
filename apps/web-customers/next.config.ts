import type { NextConfig } from 'next';

// the browser reaches this zone through web-shell, so server actions arrive with the shell's origin
function shellHost(): string {
  const url = process.env.SHELL_URL;
  if (url) return new URL(url).host;
  if (process.env.NODE_ENV === 'production') throw new Error('SHELL_URL is not set');
  return 'localhost:3000';
}

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // every page and /_next asset lives under /customers, which is what web-shell rewrites here
  basePath: '/customers',
  experimental: {
    serverActions: { allowedOrigins: [shellHost()] },
  },
};

export default nextConfig;
