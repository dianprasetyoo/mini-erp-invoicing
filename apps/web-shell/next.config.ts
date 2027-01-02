import type { NextConfig } from 'next';

// where the other zones run; the browser never sees these, it only talks to the shell
function zoneUrl(name: string, devDefault: string): string {
  const url = process.env[name];
  if (url) return url.replace(/\/+$/, '');
  if (process.env.NODE_ENV === 'production') throw new Error(`${name} is not set`);
  return devDefault;
}

const customersZone = zoneUrl('CUSTOMERS_ZONE_URL', 'http://localhost:3001');
const invoicesZone = zoneUrl('INVOICES_ZONE_URL', 'http://localhost:3002');

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // the zones use basePath, so their pages and their /_next assets all sit under these prefixes
  async rewrites() {
    return [
      { source: '/customers', destination: `${customersZone}/customers` },
      { source: '/customers/:path+', destination: `${customersZone}/customers/:path+` },
      { source: '/invoices', destination: `${invoicesZone}/invoices` },
      { source: '/invoices/:path+', destination: `${invoicesZone}/invoices/:path+` },
    ];
  },
};

export default nextConfig;
