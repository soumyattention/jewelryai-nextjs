import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { RbFooter, RbHeader } from '@/components/ringbuilder/Chrome';
import { RenderDisclaimer, SpecList } from '@/components/ringbuilder/SpecList';
import { RingConfigSchema } from '@/lib/ringbuilder/config/schema';
import type { PublicJeweler } from '@/lib/ringbuilder/config/resolve';
import { APP_NAME, PRODUCT_PATH } from '@/lib/ringbuilder/constants';
import { logEvent } from '@/lib/ringbuilder/events';
import { configOneLine, configSummary } from '@/lib/ringbuilder/summary';
import { createServiceClient } from '@/lib/supabase/service';

export const dynamic = 'force-dynamic';

/**
 * The public share page. Renders are readable by anyone holding the share id —
 * that is what makes a design shareable on WhatsApp — but the jeweler behind it
 * is looked up separately and only their public details are shown.
 */
async function loadShared(shareId: string) {
  const supabase = createServiceClient();

  const { data: render } = await supabase
    .from('renders')
    .select('image_url, config_json, config_hash, share_id, created_at')
    .eq('share_id', shareId)
    .maybeSingle();

  if (!render) return null;

  // The jeweler comes from the most recent lead for this render, so a shared
  // link keeps its branding and its enquiry button.
  const { data: lead } = await supabase
    .from('leads')
    .select('jeweler_id, jewelers(slug, business_name, whatsapp, logo_url)')
    .eq('config_hash', render.config_hash)
    .not('jeweler_id', 'is', null)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  const joined = (lead as unknown as {
    jewelers: { slug: string; business_name: string; whatsapp: string | null; logo_url: string | null } | null;
  } | null)?.jewelers;

  const jeweler: PublicJeweler | null = joined
    ? {
        slug: joined.slug,
        businessName: joined.business_name,
        whatsapp: joined.whatsapp,
        logoUrl: joined.logo_url,
      }
    : null;

  return { render, jeweler };
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ shareId: string }>;
}): Promise<Metadata> {
  const { shareId } = await params;
  const shared = await loadShared(shareId);
  if (!shared) return { title: 'Design not found' };

  const parsed = RingConfigSchema.safeParse(shared.render.config_json);
  const description = parsed.success
    ? `${configOneLine(parsed.data)}. Designed with ${APP_NAME}.`
    : `A ring designed with ${APP_NAME}.`;

  return {
    title: 'A ring design',
    description,
    openGraph: {
      title: `A ring design · ${APP_NAME}`,
      description,
      images: [{ url: shared.render.image_url, width: 1024, height: 1024, alt: description }],
      type: 'website',
    },
    twitter: {
      card: 'summary_large_image',
      title: `A ring design · ${APP_NAME}`,
      description,
      images: [shared.render.image_url],
    },
  };
}

export default async function SharePage({ params }: { params: Promise<{ shareId: string }> }) {
  const { shareId } = await params;
  const shared = await loadShared(shareId);
  if (!shared) notFound();

  const parsed = RingConfigSchema.safeParse(shared.render.config_json);
  await logEvent({ type: 'share_opened', sessionId: `share_${shareId}`, meta: { shareId } });

  const designHref = shared.jeweler ? `/d/${shared.jeweler.slug}` : PRODUCT_PATH;

  return (
    <>
      <RbHeader jeweler={shared.jeweler} href={designHref} />
      <main className="mx-auto w-full max-w-5xl px-5 pb-16 pt-8 sm:px-8">
        <p className="rb-caps mb-2 text-rb-gold">Shared design</p>
        <h1 className="rb-display mb-8 text-3xl text-rb-charcoal sm:text-4xl md:text-5xl">A ring, visualized</h1>

        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <figure className="space-y-3">
            {/* eslint-disable-next-line @next/next/no-img-element -- remote CDN object */}
            <img
              src={shared.render.image_url}
              alt="A ring design"
              width={1024}
              height={1024}
              className="w-full border border-rb-line bg-white"
            />
            <figcaption>
              <RenderDisclaimer />
            </figcaption>
          </figure>

          <div className="space-y-6">
            {parsed.success && <SpecList rows={configSummary(parsed.data)} />}

            <a
              href={designHref}
              className="block w-full bg-rb-charcoal px-5 py-3 text-center text-sm font-medium text-rb-ivory transition-colors hover:bg-[#2a2a2e]"
            >
              Design your own ring
            </a>
          </div>
        </div>
      </main>
      <RbFooter jeweler={shared.jeweler} />
    </>
  );
}
