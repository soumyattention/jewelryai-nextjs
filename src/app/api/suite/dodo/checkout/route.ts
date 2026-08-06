import { NextRequest, NextResponse } from 'next/server';
import { auth, currentUser } from '@clerk/nextjs/server';
import { createCheckoutSession } from '@dodopayments/core/checkout';

export async function POST(req: NextRequest) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const productId = body?.productId as string | undefined;
  const quantity = Number(body?.quantity ?? 1);

  if (!productId) {
    return NextResponse.json({ error: 'productId is required' }, { status: 400 });
  }

  const user = await currentUser();
  const email = user?.primaryEmailAddress?.emailAddress;

  const session = await createCheckoutSession(
    {
      product_cart: [{ product_id: productId, quantity }],
      customer: email ? { email, name: user?.fullName ?? undefined } : undefined,
      metadata: { clerkUserId: userId },
      return_url: process.env.DODO_PAYMENTS_RETURN_URL,
    },
    {
      bearerToken: process.env.DODO_PAYMENTS_API_KEY!,
      environment: (process.env.DODO_PAYMENTS_ENVIRONMENT as 'test_mode' | 'live_mode') || 'test_mode',
    }
  );

  return NextResponse.json({ checkout_url: session.checkout_url });
}
