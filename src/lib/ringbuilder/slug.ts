const RESERVED = new Set([
  'app', 'api', 'auth', 'login', 'logout', 'signup', 'onboarding', 'admin', 'd', 'r', 'embed',
  'suite', 'pricing', 'privacy', 'gallery', 'templates', 'profiles', 'locations', 'guides',
  'glossary', 'directory', 'examples', 'explore', 'recent', 'best', 'vs', 'convert', 'design',
  'links', 'chart', 'integrations', 'lang', 'for', 'fr', 'pay', 'ringbuilder', 'www', 'demo',
]);

/** Lowercase, hyphenated, 2-40 chars — matches the jewelers_slug_check constraint. */
export function slugify(input: string): string {
  const base = input
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40)
    .replace(/-+$/g, '');

  return base.length >= 2 ? base : `jeweler-${Math.random().toString(36).slice(2, 8)}`;
}

export function isReservedSlug(slug: string): boolean {
  return RESERVED.has(slug);
}

export const SLUG_PATTERN = /^[a-z0-9](?:[a-z0-9-]{1,38}[a-z0-9])$/;

export function isValidSlug(slug: string): boolean {
  return SLUG_PATTERN.test(slug) && !isReservedSlug(slug);
}

/**
 * Appends -2, -3 … until the slug is free. `taken` is asked once per candidate
 * so the caller decides how to check (RLS-free service client, usually).
 */
export async function uniqueSlug(desired: string, taken: (slug: string) => Promise<boolean>): Promise<string> {
  const base = slugify(desired);
  const candidate = isReservedSlug(base) ? `${base}-jewellers` : base;

  if (!(await taken(candidate))) return candidate;

  for (let suffix = 2; suffix < 60; suffix += 1) {
    const next = `${candidate.slice(0, 36)}-${suffix}`;
    if (!(await taken(next))) return next;
  }

  return `${candidate.slice(0, 30)}-${Date.now().toString(36)}`;
}
