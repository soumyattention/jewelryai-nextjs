export interface CreditPack {
  productId: string;
  credits: number;
}

// Parses DODO_PAYMENTS_CREDIT_PACKS, a comma-separated list of
// "product_id:credits" pairs configured once real Dodo products exist,
// e.g. "pdt_abc123:100,pdt_def456:500".
export function getCreditPacks(): CreditPack[] {
  const raw = process.env.DODO_PAYMENTS_CREDIT_PACKS;
  if (!raw) return [];

  return raw
    .split(',')
    .map((entry) => entry.trim())
    .filter(Boolean)
    .map((entry) => {
      const [productId, creditsStr] = entry.split(':').map((s) => s.trim());
      return { productId, credits: Number(creditsStr) };
    })
    .filter((pack) => pack.productId && Number.isFinite(pack.credits) && pack.credits > 0);
}
