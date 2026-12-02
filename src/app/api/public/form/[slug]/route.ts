import { NextResponse } from 'next/server';
import { loadLiveFormBySlug } from '@/lib/ringbuilder/form-store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * The merged live form for one jeweler: curation, label overrides and custom
 * thumbnails already applied.
 *
 * The lookup runs with the service role because the caller is an anonymous
 * visitor, so the response is built deliberately: it contains only what a
 * public configurator may show, and never contact_email, notify_mode or ids.
 */
export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const form = await loadLiveFormBySlug(slug);

  if (!form) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }

  return NextResponse.json(
    { form: form.resolved, version: form.version },
    { headers: { 'Cache-Control': 'public, max-age=0, s-maxage=30, stale-while-revalidate=300' } }
  );
}
