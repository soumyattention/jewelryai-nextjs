import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { RingBuilder } from '@/components/ringbuilder/RingBuilder';
import { loadLiveFormBySlug } from '@/lib/ringbuilder/form-store';

export const dynamic = 'force-dynamic';

// An embed lives inside someone else's page; it must never be indexed as a page
// of its own, and it carries no header, footer or branding of ours.
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function EmbedPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const form = await loadLiveFormBySlug(slug);
  if (!form) notFound();

  return (
    <div style={{ '--rb-gold': form.resolved.branding.accentColor } as React.CSSProperties}>
      <RingBuilder form={form.resolved} embed />
    </div>
  );
}
