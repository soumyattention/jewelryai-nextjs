'use client';

import type { FormConfig } from '@/lib/ringbuilder/config/form-schema';

export function ContactPanel({
  contactFields,
  onChange,
}: {
  contactFields: FormConfig['contactFields'];
  onChange: (contactFields: FormConfig['contactFields']) => void;
}) {
  return (
    <section>
      <h2 className="rb-caps mb-3 text-rb-taupe">Contact details</h2>
      <div className="space-y-4 border border-rb-line bg-white p-4">
        <label className="flex cursor-pointer items-start gap-3 text-sm text-rb-charcoal">
          <input
            type="checkbox"
            checked={contactFields.requireWhatsapp}
            onChange={(event) => onChange({ ...contactFields, requireWhatsapp: event.target.checked })}
            className="mt-0.5 h-4 w-4 accent-[#B99860]"
          />
          <span>
            Require a WhatsApp number
            <span className="mt-0.5 block text-xs text-rb-taupe">
              Most enquiries in India and the Gulf are closed on WhatsApp, not email.
            </span>
          </span>
        </label>

        <label className="flex cursor-pointer items-start gap-3 text-sm text-rb-charcoal">
          <input
            type="checkbox"
            checked={contactFields.requireEmail}
            onChange={(event) => onChange({ ...contactFields, requireEmail: event.target.checked })}
            className="mt-0.5 h-4 w-4 accent-[#B99860]"
          />
          <span>
            Require an email address
            <span className="mt-0.5 block text-xs text-rb-taupe">
              Turning this off means you cannot reply to the lead email directly.
            </span>
          </span>
        </label>

        <label className="block">
          <span className="rb-caps mb-1.5 block text-rb-taupe">Consent line</span>
          <input
            type="text"
            maxLength={200}
            value={contactFields.consentText ?? ''}
            onChange={(event) => onChange({ ...contactFields, consentText: event.target.value || undefined })}
            placeholder="Send my design and occasional updates"
            className="w-full border border-rb-line bg-white px-3 py-2 text-sm text-rb-charcoal focus:border-rb-gold focus:outline-none"
          />
        </label>
      </div>
    </section>
  );
}
