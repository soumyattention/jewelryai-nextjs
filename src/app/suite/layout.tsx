import type { Metadata } from 'next';
import { ClerkProvider } from '@clerk/nextjs';
import './suite.css';

export const metadata: Metadata = {
  title: {
    default: 'Jewelry AI Suite — AI Creative Studio for Jewelry Brands',
    template: '%s | Jewelry AI Suite',
  },
  description:
    'Generate on-model jewelry photography, editorial video, and ad creative in one click — the AI creative suite built for jewelry brands.',
  robots: {
    index: false,
    follow: false,
  },
};

export default function SuiteRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <ClerkProvider>
      <div className="suite-root">{children}</div>
    </ClerkProvider>
  );
}
