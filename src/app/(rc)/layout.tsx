import type { Metadata } from 'next';
import { Cormorant_Garamond, Inter } from 'next/font/google';
import { APP_NAME } from '@/lib/ringbuilder/constants';
import './ringbuilder.css';

const display = Cormorant_Garamond({
  subsets: ['latin'],
  weight: ['500', '600'],
  variable: '--font-rb-display',
  display: 'swap',
});

const ui = Inter({
  subsets: ['latin'],
  variable: '--font-rb-ui',
  display: 'swap',
});

export const metadata: Metadata = {
  title: {
    default: `${APP_NAME} — Ring designer for jewelers`,
    template: `%s | ${APP_NAME}`,
  },
  description:
    'Your customers design their ring on your website. You get the lead with a photorealistic render.',
};

/**
 * Shared shell for everything in the ring-designer product: the public
 * configurator, share pages, auth, and the /app dashboard. Scoped to .rb-root
 * so none of its styling reaches the rest of jewelryai.app.
 */
export default function ProductLayout({ children }: { children: React.ReactNode }) {
  return <div className={`rb-root ${display.variable} ${ui.variable}`}>{children}</div>;
}
