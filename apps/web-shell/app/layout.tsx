import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import type { ReactNode } from 'react';
import './globals.css';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });

export const metadata: Metadata = {
  title: { default: 'Mini ERP', template: '%s · Mini ERP' },
  description: 'Customers, invoices and a dashboard for a small business',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={inter.variable}>
      <body className="bg-gray-50 font-sans text-gray-900 antialiased">{children}</body>
    </html>
  );
}
