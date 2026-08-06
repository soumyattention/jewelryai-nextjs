import { auth } from '@clerk/nextjs/server';
import { redirect } from 'next/navigation';
import { Sparkles, ExternalLink } from 'lucide-react';
import { SuiteCard } from '../../../../components/suite/SuiteCard';
import { BuyCreditsButton } from '../../../../components/suite/BuyCreditsButton';
import { getSuiteUserByClerkId } from '../../../../services/suite-db';
import { getCreditPacks } from '../../../../lib/suite-credit-packs';

export default async function SuiteBillingPage() {
  const { userId } = await auth();
  if (!userId) redirect('/suite/sign-in');

  const suiteUser = await getSuiteUserByClerkId(userId);
  const packs = getCreditPacks();

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-[22px] font-semibold" style={{ color: 'var(--suite-text-primary)' }}>
        Billing
      </h1>

      <SuiteCard className="mt-5 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div
            className="flex h-11 w-11 items-center justify-center rounded-full"
            style={{ background: 'var(--suite-accent-soft)' }}
          >
            <Sparkles className="h-5 w-5" style={{ color: 'var(--suite-accent)' }} />
          </div>
          <div>
            <p className="text-[13px]" style={{ color: 'var(--suite-text-secondary)' }}>
              Current balance
            </p>
            <p className="text-[20px] font-semibold" style={{ color: 'var(--suite-text-primary)' }}>
              {(suiteUser?.credits_balance ?? 0).toLocaleString()} credits
            </p>
          </div>
        </div>

        {suiteUser?.dodo_customer_id && (
          <a
            href={`/api/suite/dodo/portal?customer_id=${suiteUser.dodo_customer_id}`}
            className="flex items-center gap-1.5 text-[13px] font-medium"
            style={{ color: 'var(--suite-accent)' }}
          >
            Manage billing <ExternalLink className="h-3.5 w-3.5" />
          </a>
        )}
      </SuiteCard>

      <h2 className="mb-3 mt-8 text-[15px] font-semibold" style={{ color: 'var(--suite-text-primary)' }}>
        Credit packs
      </h2>

      {packs.length === 0 ? (
        <SuiteCard className="text-[14px]" style={{ color: 'var(--suite-text-secondary)' }}>
          No credit packs configured yet. Add product IDs from your Dodo Payments dashboard to{' '}
          <code className="rounded bg-black/[0.06] px-1 py-0.5">DODO_PAYMENTS_CREDIT_PACKS</code> to enable
          purchases.
        </SuiteCard>
      ) : (
        <div className="grid gap-4 sm:grid-cols-3">
          {packs.map((pack) => (
            <SuiteCard key={pack.productId} className="flex flex-col items-center text-center">
              <p className="text-[24px] font-semibold" style={{ color: 'var(--suite-text-primary)' }}>
                {pack.credits.toLocaleString()}
              </p>
              <p className="mb-4 text-[13px]" style={{ color: 'var(--suite-text-secondary)' }}>
                credits
              </p>
              <BuyCreditsButton productId={pack.productId} />
            </SuiteCard>
          ))}
        </div>
      )}
    </div>
  );
}
