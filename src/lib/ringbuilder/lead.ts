import { z } from 'zod';

/**
 * The contact gate. Which fields are required is the jeweler's decision, so the
 * schema is built from their FormConfig — and the same builder runs on the
 * server, where it is the one that actually counts.
 */

export interface ContactFieldRules {
  requireWhatsapp: boolean;
  requireEmail: boolean;
}

const nameField = z.string().trim().min(2, 'Please enter your name').max(80);
const emailField = z.string().trim().toLowerCase().email('Please enter a valid email address').max(160);
const dialField = z
  .string()
  .trim()
  .regex(/^\+\d{1,4}$/, 'Select a country code');
const whatsappField = z
  .string()
  .trim()
  .transform((value) => value.replace(/[^\d]/g, ''))
  .pipe(z.string().min(6, 'Please enter your WhatsApp number').max(15));

export function leadSchemaFor(rules: ContactFieldRules) {
  return z.object({
    name: nameField,
    email: rules.requireEmail ? emailField : z.union([emailField, z.literal('')]).default(''),
    countryCode: rules.requireWhatsapp ? dialField : z.union([dialField, z.literal('')]).default(''),
    whatsapp: rules.requireWhatsapp ? whatsappField : z.union([whatsappField, z.literal('')]).default(''),
    consent: z.boolean().default(false),
  });
}

/** The permissive shape used for transport; the jeweler's rules narrow it. */
export const LeadInputSchema = leadSchemaFor({ requireWhatsapp: false, requireEmail: false });

export type LeadInput = z.infer<typeof LeadInputSchema>;

/** Full international number, digits only, for wa.me links. */
export function waNumber(countryCode: string, whatsapp: string): string {
  return `${countryCode}${whatsapp}`.replace(/[^\d]/g, '');
}
