export const APP_NAME = process.env.NEXT_PUBLIC_APP_NAME || 'JewelryAI';

export const APP_URL = process.env.NEXT_PUBLIC_APP_URL || 'https://jewelryai.app';

/** Marketing page for the ring designer. The site's own homepage stays at /. */
export const PRODUCT_PATH = '/ringbuilder';

export const SESSION_COOKIE = 'rb_session';

export const STORAGE_KEY = 'ringbuilder.state.v2';

export const DISCLAIMER =
  'AI concept visualization. Final piece specifications to be confirmed with your jeweler.';

/** Fair-use ceiling, abuse protection only — never a plan boundary. */
export function monthlyRenderQuota(): number {
  const parsed = Number(process.env.MONTHLY_RENDER_QUOTA);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 300;
}

/** 'YYYY-MM' key for usage_counters. */
export function currentPeriod(date = new Date()): string {
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`;
}

export function periodResetDate(period = currentPeriod()): Date {
  const [year, month] = period.split('-').map(Number);
  return new Date(Date.UTC(year!, month!, 1));
}

export function publicFormUrl(slug: string): string {
  return `${APP_URL}/d/${slug}`;
}

export function shareUrl(shareId: string): string {
  return `${APP_URL}/r/${shareId}`;
}

export function embedSnippet(slug: string): string {
  return `<iframe src="${APP_URL}/embed/${slug}" width="100%" height="820" style="border:0;max-width:640px" title="Design your ring" loading="lazy"></iframe>`;
}
