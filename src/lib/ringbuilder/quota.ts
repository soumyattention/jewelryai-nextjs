import 'server-only';

import { createHash } from 'crypto';
import { createServiceClient } from '@/lib/supabase/service';
import { currentPeriod, monthlyRenderQuota, periodResetDate } from './constants';

/**
 * Fair-use limits. These exist to stop abuse of a free product — they are not
 * a plan boundary, and nothing in the product may present them as one.
 *
 * Two independent ceilings:
 *   - per IP, so one visitor cannot burn a jeweler's month in an afternoon
 *   - per jeweler per calendar month, so a scripted form cannot run up a bill
 *
 * Cache hits count against neither: they cost nothing to serve.
 */

const WINDOW_MS = 60 * 60 * 1000;

function ipLimitPerHour(): number {
  const parsed = Number(process.env.RATE_LIMIT_PER_HOUR);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 5;
}

/** sha256 of the IP plus a per-day salt, so stored values rotate daily. */
export function hashIp(ip: string): string {
  const daySalt = new Date().toISOString().slice(0, 10);
  const secret = process.env.RATE_LIMIT_SALT || 'jewelryai';
  return createHash('sha256').update(`${secret}:${daySalt}:${ip}`).digest('hex');
}

export function clientIpFrom(headers: Headers): string {
  const forwarded = headers.get('x-forwarded-for');
  if (forwarded) return forwarded.split(',')[0]!.trim();
  return headers.get('x-real-ip') ?? '0.0.0.0';
}

export interface IpLimitState {
  allowed: boolean;
  resetAt: Date;
}

/**
 * Read-only check. The slot is consumed only once an image actually exists, so
 * a provider outage costs the visitor nothing.
 */
export async function checkIpLimit(ipHash: string): Promise<IpLimitState> {
  const supabase = createServiceClient();
  const now = new Date();

  const { data } = await supabase
    .from('rate_limits')
    .select('count, window_end')
    .eq('ip_hash', ipHash)
    .maybeSingle();

  if (!data || new Date(data.window_end) <= now) {
    return { allowed: true, resetAt: new Date(now.getTime() + WINDOW_MS) };
  }

  return { allowed: data.count < ipLimitPerHour(), resetAt: new Date(data.window_end) };
}

export async function consumeIpLimit(ipHash: string): Promise<void> {
  const supabase = createServiceClient();
  const now = new Date();

  const { data } = await supabase
    .from('rate_limits')
    .select('count, window_end')
    .eq('ip_hash', ipHash)
    .maybeSingle();

  if (!data || new Date(data.window_end) <= now) {
    await supabase.from('rate_limits').upsert({
      ip_hash: ipHash,
      count: 1,
      window_end: new Date(now.getTime() + WINDOW_MS).toISOString(),
    });
    return;
  }

  await supabase
    .from('rate_limits')
    .update({ count: data.count + 1 })
    .eq('ip_hash', ipHash);
}

export interface UsageState {
  used: number;
  cacheHits: number;
  quota: number;
  remaining: number;
  exhausted: boolean;
  resetsOn: Date;
  period: string;
}

export async function getUsage(jewelerId: string, period = currentPeriod()): Promise<UsageState> {
  const supabase = createServiceClient();
  const quota = monthlyRenderQuota();

  const { data } = await supabase
    .from('usage_counters')
    .select('renders_generated, cache_hits')
    .eq('jeweler_id', jewelerId)
    .eq('period', period)
    .maybeSingle();

  const used = data?.renders_generated ?? 0;

  return {
    used,
    cacheHits: data?.cache_hits ?? 0,
    quota,
    remaining: Math.max(0, quota - used),
    exhausted: used >= quota,
    resetsOn: periodResetDate(period),
    period,
  };
}

export async function bumpUsage(
  jewelerId: string,
  counts: { renders?: number; cacheHits?: number }
): Promise<void> {
  try {
    await createServiceClient().rpc('bump_usage', {
      p_jeweler_id: jewelerId,
      p_period: currentPeriod(),
      p_renders: counts.renders ?? 0,
      p_cache_hits: counts.cacheHits ?? 0,
    });
  } catch (error) {
    // A lost counter is not worth failing a customer's render over.
    console.error('[ringbuilder] usage counter failed', error);
  }
}
