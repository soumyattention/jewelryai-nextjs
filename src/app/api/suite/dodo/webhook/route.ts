import { Webhooks } from '@dodopayments/nextjs';
import { applyCreditDelta, setDodoCustomerId } from '../../../../../services/suite-db';
import { getCreditPacks } from '../../../../../lib/suite-credit-packs';

function creditsForProductCart(productCart: Array<{ product_id: string; quantity: number }> | null | undefined) {
  if (!productCart?.length) return 0;
  const packs = getCreditPacks();
  return productCart.reduce((total, item) => {
    const pack = packs.find((p) => p.productId === item.product_id);
    return total + (pack ? pack.credits * item.quantity : 0);
  }, 0);
}

export const POST = Webhooks({
  // Falls back to a placeholder so the app can build/run before Dodo keys are
  // configured — an unconfigured secret just makes every signature check fail (401),
  // which is the correct behavior for an unconfigured environment.
  webhookKey: process.env.DODO_PAYMENTS_WEBHOOK_SECRET || 'unconfigured',
  onPaymentSucceeded: async (payload) => {
    const data = payload.data as unknown as {
      payment_id: string;
      metadata?: Record<string, unknown>;
      customer?: { customer_id?: string };
      product_cart?: Array<{ product_id: string; quantity: number }> | null;
    };

    const clerkUserId = data.metadata?.clerkUserId as string | undefined;
    if (!clerkUserId) {
      console.warn('Dodo payment.succeeded webhook missing clerkUserId metadata', data.payment_id);
      return;
    }

    if (data.customer?.customer_id) {
      await setDodoCustomerId(clerkUserId, data.customer.customer_id);
    }

    const credits = creditsForProductCart(data.product_cart);
    if (credits > 0) {
      await applyCreditDelta(clerkUserId, credits, 'purchase', `payment.succeeded:${data.payment_id}`);
    }
  },
});
