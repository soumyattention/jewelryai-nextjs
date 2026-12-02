import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { RbFooter, RbHeader } from '@/components/ringbuilder/Chrome';
import { RingBuilder } from '@/components/ringbuilder/RingBuilder';
import { loadLiveFormBySlug } from '@/lib/ringbuilder/form-store';
import { APP_NAME } from '@/lib/ringbuilder/constants';

// A jeweler can publish a new form version at any moment, so this is per-request.
export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const form = await loadLiveFormBySlug(slug);
  if (!form) return { title: 'Not found', robots: { index: false, follow: false } };

  const { businessName } = form.resolved.jeweler ?? { businessName: APP_NAME };

  return {
    title: `${form.resolved.branding.headline} — ${businessName}`,
    description:
      form.resolved.branding.subtext ??
      `Design your ring with ${businessName} and see a photorealistic visualization of it.`,
    openGraph: {
      title: `${form.resolved.branding.headline} — ${businessName}`,
      description: form.resolved.branding.subtext ?? undefined,
      type: 'website',
    },
  };
}

export default async function PublicFormPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const form = await loadLiveFormBySlug(slug);
  if (!form) notFound();

  const step = Number(Array.isArray(query.step) ? query.step[0] : query.step) || 1;
  const accent = form.resolved.branding.accentColor;

  return (
    <div style={{ '--rb-gold': accent } as React.CSSProperties}>
      <RbHeader jeweler={form.resolved.jeweler} href={`/d/${slug}`} />
      <main>
        <div className="mx-auto w-full max-w-5xl px-5 pt-8 sm:px-8">
          <h2 className="rb-display text-2xl text-rb-charcoal sm:text-3xl">{form.resolved.branding.headline}</h2>
          {form.resolved.branding.subtext && (
            <p className="mt-2 max-w-xl text-sm text-rb-taupe">{form.resolved.branding.subtext}</p>
          )}
        </div>
        <RingBuilder form={form.resolved} initialStep={step} />
      </main>
      <RbFooter jeweler={form.resolved.jeweler} />
    </div>
  );
}
