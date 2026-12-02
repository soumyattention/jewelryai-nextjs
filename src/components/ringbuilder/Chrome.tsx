import { APP_NAME, PRODUCT_PATH } from '@/lib/ringbuilder/constants';
import type { PublicJeweler } from '@/lib/ringbuilder/config/resolve';
import { DiamondMark } from './ShapeGlyph';

/** Charcoal band across the top; the jeweler owns it when one is in context. */
export function RbHeader({
  jeweler,
  logoUrl,
  href = '/',
}: {
  jeweler: PublicJeweler | null;
  logoUrl?: string | null;
  href?: string;
}) {
  const logo = logoUrl ?? jeweler?.logoUrl ?? null;

  return (
    <header className="bg-rb-charcoal">
      <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-4 px-5 py-4 sm:px-8">
        <a href={href} className="flex items-center gap-2.5 text-rb-ivory">
          <DiamondMark filled className="h-2.5 w-2.5 text-rb-gold" />
          <span className="rb-display text-xl leading-none">{jeweler ? jeweler.businessName : APP_NAME}</span>
        </a>

        {logo && (
          // eslint-disable-next-line @next/next/no-img-element -- jeweler logos are arbitrary remote hosts
          <img src={logo} alt={jeweler?.businessName ?? ''} className="h-7 w-auto object-contain" />
        )}
      </div>
    </header>
  );
}

export function RbFooter({ jeweler }: { jeweler: PublicJeweler | null }) {
  return (
    <footer className="mx-auto w-full max-w-5xl px-5 pb-10 sm:px-8">
      <p className="border-t border-rb-line pt-5 text-[0.6875rem] text-rb-taupe">
        {jeweler ? (
          <a href={PRODUCT_PATH} className="transition-colors hover:text-rb-charcoal">
            Powered by {APP_NAME}
          </a>
        ) : (
          `${APP_NAME} — free ring visualization`
        )}
      </p>
    </footer>
  );
}
