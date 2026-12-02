/** Builds a wa.me deep link with a prefilled message. */
export function waLink(number: string | null | undefined, text: string): string {
  const digits = (number ?? '').replace(/[^\d]/g, '');
  const query = `?text=${encodeURIComponent(text)}`;
  return digits ? `https://wa.me/${digits}${query}` : `https://wa.me/${query}`;
}

/**
 * TODO (Phase 2): deliver the render to the customer over the WhatsApp Business
 * API. Today both sides get a wa.me link instead, which needs no business
 * account and no template approval — and works from the customer's own phone.
 */
export interface WhatsAppDelivery {
  to: string;
  body: string;
  imageUrl?: string | null;
}

export async function sendRenderWhatsApp(
  delivery: WhatsAppDelivery
): Promise<{ delivered: boolean; provider: 'whatsapp_business' | 'none' }> {
  void delivery;
  return { delivered: false, provider: 'none' };
}
