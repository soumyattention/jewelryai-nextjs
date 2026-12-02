import type { Metadata } from 'next';
import { requireJeweler } from '@/lib/ringbuilder/account';
import { APP_NAME } from '@/lib/ringbuilder/constants';
import { DashboardNav } from '@/components/ringbuilder/dashboard/DashboardNav';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: { default: 'Dashboard', template: `%s · ${process.env.NEXT_PUBLIC_APP_NAME || 'JewelryAI'}` },
  robots: { index: false, follow: false },
};

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  // Redirects to /login when signed out, /onboarding when the account has no
  // business yet — so every page below can assume a jeweler exists.
  const jeweler = await requireJeweler();

  return (
    <div className="min-h-screen">
      <DashboardNav businessName={jeweler.business_name} slug={jeweler.slug} appName={APP_NAME} />
      {children}
    </div>
  );
}
