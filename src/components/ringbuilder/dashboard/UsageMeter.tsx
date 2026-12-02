import type { UsageState } from '@/lib/ringbuilder/quota';

/**
 * A quiet meter, never a meter with a button under it. These are fair-use
 * limits on a free product — there is nothing to upgrade to, and the copy must
 * never imply there is.
 */
export function UsageMeter({ usage }: { usage: UsageState }) {
  const share = Math.min(1, usage.quota === 0 ? 0 : usage.used / usage.quota);

  return (
    <div>
      <p className="rb-caps mb-1 text-rb-taupe">Renders this month</p>
      <p className="rb-display mb-2 text-3xl text-rb-charcoal">
        {usage.used}
        <span className="text-lg text-rb-taupe"> of {usage.quota}</span>
      </p>
      <span className="block h-1.5 w-full bg-[#F1EEE7]">
        <span className="block h-full bg-rb-gold" style={{ width: `${Math.round(share * 100)}%` }} />
      </span>
    </div>
  );
}

export function QuotaNotice({ usage }: { usage: UsageState }) {
  const resets = usage.resetsOn.toLocaleDateString(undefined, { day: 'numeric', month: 'long' });

  return (
    <div className="mb-8 border border-rb-line bg-white px-5 py-4">
      <p className="rb-caps mb-1 text-rb-gold">Render limit reached</p>
      <p className="text-sm leading-relaxed text-rb-charcoal">
        You have reached this month&rsquo;s render limit. It resets on {resets}. Leads are still coming through —{' '}
        <a href="mailto:hello@jewelryai.app" className="underline underline-offset-4">
          reach out
        </a>{' '}
        if you need more.
      </p>
    </div>
  );
}
