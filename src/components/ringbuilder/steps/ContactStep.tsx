'use client';

import { useEffect, useMemo, useState } from 'react';
import { COUNTRY_CODES, defaultDialFromLocale, PRIORITY_ISO } from '@/lib/ringbuilder/country-codes';
import { leadSchemaFor, type LeadInput } from '@/lib/ringbuilder/lead';
import type { ResolvedForm } from '@/lib/ringbuilder/config/resolve';

type FieldErrors = Partial<Record<keyof LeadInput, string>>;

export function ContactStep({
  submitting,
  contactFields,
  businessName,
  initialValue,
  onSubmit,
}: {
  submitting: boolean;
  contactFields: ResolvedForm['contactFields'];
  businessName: string | null;
  /** Kept in memory only, so a "Refine a detail" round trip does not re-ask. */
  initialValue?: Partial<LeadInput> | null;
  onSubmit: (lead: LeadInput) => void;
}) {
  const [name, setName] = useState(initialValue?.name ?? '');
  const [email, setEmail] = useState(initialValue?.email ?? '');
  const [countryCode, setCountryCode] = useState(initialValue?.countryCode || '+91');
  const [whatsapp, setWhatsapp] = useState(initialValue?.whatsapp ?? '');
  const [consent, setConsent] = useState(initialValue?.consent ?? true);
  const [errors, setErrors] = useState<FieldErrors>({});

  useEffect(() => {
    if (initialValue?.countryCode) return;
    setCountryCode(defaultDialFromLocale(navigator.language));
    // Runs once on mount: the locale cannot change mid-session.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const priority = useMemo(
    () => PRIORITY_ISO.map((iso) => COUNTRY_CODES.find((entry) => entry.iso === iso)).filter(Boolean) as typeof COUNTRY_CODES,
    []
  );
  const rest = useMemo(
    () =>
      COUNTRY_CODES.filter((entry) => !PRIORITY_ISO.includes(entry.iso)).sort((a, b) => a.name.localeCompare(b.name)),
    []
  );

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    const parsed = leadSchemaFor(contactFields).safeParse({ name, email, countryCode, whatsapp, consent });

    if (!parsed.success) {
      const next: FieldErrors = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as keyof LeadInput;
        if (key && !next[key]) next[key] = issue.message;
      }
      setErrors(next);
      return;
    }

    setErrors({});
    onSubmit(parsed.data);
  }

  const consentLabel = contactFields.consentText?.trim() || 'Send my design and occasional updates';

  return (
    <form onSubmit={handleSubmit} noValidate className="max-w-lg space-y-5">
      <Field label="Name" htmlFor="rb-name" error={errors.name}>
        <input
          id="rb-name"
          name="name"
          type="text"
          autoComplete="name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          className={inputClass(!!errors.name)}
        />
      </Field>

      <Field
        label={contactFields.requireEmail ? 'Email' : 'Email (optional)'}
        htmlFor="rb-email"
        error={errors.email}
      >
        <input
          id="rb-email"
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          className={inputClass(!!errors.email)}
        />
      </Field>

      <Field
        label={contactFields.requireWhatsapp ? 'WhatsApp number' : 'WhatsApp number (optional)'}
        htmlFor="rb-whatsapp"
        error={errors.whatsapp ?? errors.countryCode}
      >
        <div className="flex gap-2">
          <select
            aria-label="Country code"
            value={countryCode}
            onChange={(event) => setCountryCode(event.target.value)}
            className="w-28 shrink-0 border border-rb-line bg-white px-2 py-2.5 text-sm text-rb-charcoal focus:border-rb-gold focus:outline-none"
          >
            <optgroup label="Common">
              {priority.map((country) => (
                <option key={country.iso} value={country.dial}>
                  {country.dial} {country.iso}
                </option>
              ))}
            </optgroup>
            <optgroup label="All countries">
              {rest.map((country) => (
                <option key={country.iso} value={country.dial}>
                  {country.dial} {country.iso}
                </option>
              ))}
            </optgroup>
          </select>
          <input
            id="rb-whatsapp"
            name="whatsapp"
            type="tel"
            inputMode="tel"
            autoComplete="tel-national"
            value={whatsapp}
            onChange={(event) => setWhatsapp(event.target.value)}
            className={inputClass(!!errors.whatsapp)}
          />
        </div>
      </Field>

      <label className="flex cursor-pointer items-start gap-3 text-sm text-rb-taupe">
        <input
          type="checkbox"
          checked={consent}
          onChange={(event) => setConsent(event.target.checked)}
          className="mt-0.5 h-4 w-4 shrink-0 accent-[#B99860]"
        />
        <span>{consentLabel}</span>
      </label>

      <button
        type="submit"
        disabled={submitting}
        className="w-full bg-rb-charcoal px-6 py-3.5 text-sm font-medium tracking-wide text-rb-ivory transition-colors hover:bg-[#2a2a2e] disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
      >
        {submitting ? 'Generating…' : 'Generate my ring'}
      </button>

      <p className="text-xs leading-relaxed text-rb-taupe">
        {businessName
          ? `Your details go to ${businessName} so they can answer your enquiry. Nothing else.`
          : 'We use your details to send this design and to answer your enquiry. Nothing else.'}
      </p>
    </form>
  );
}

function Field({
  label,
  htmlFor,
  error,
  children,
}: {
  label: string;
  htmlFor: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label htmlFor={htmlFor} className="rb-caps mb-2 block text-rb-taupe">
        {label}
      </label>
      {children}
      {error && (
        <p role="alert" className="mt-1.5 text-xs text-[#9B4A3C]">
          {error}
        </p>
      )}
    </div>
  );
}

function inputClass(hasError: boolean): string {
  return `w-full border bg-white px-3 py-2.5 text-sm text-rb-charcoal focus:outline-none ${
    hasError ? 'border-[#9B4A3C]' : 'border-rb-line focus:border-rb-gold'
  }`;
}
