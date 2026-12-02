'use client';

import { useState } from 'react';
import { COUNTRY_CODES, PRIORITY_ISO } from '@/lib/ringbuilder/country-codes';
import { APP_URL, embedSnippet, publicFormUrl } from '@/lib/ringbuilder/constants';
import type { NotifyMode } from '@/lib/supabase/database.types';
import { saveSettings } from '@/app/(rc)/app/settings/actions';
import { CopyField } from './CopyField';

interface Initial {
  businessName: string;
  slug: string;
  contactEmail: string;
  countryCode: string;
  whatsapp: string;
  notifyMode: NotifyMode;
}

const NOTIFY_OPTIONS: { id: NotifyMode; label: string; hint: string }[] = [
  { id: 'instant', label: 'Every lead, immediately', hint: 'One email the moment a design comes in.' },
  { id: 'daily', label: 'One daily summary', hint: 'A single email each morning with the day before.' },
  { id: 'off', label: 'No emails', hint: 'Leads only appear in the dashboard.' },
];

export function SettingsForm({ initial }: { initial: Initial }) {
  const [values, setValues] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const countries = [
    ...PRIORITY_ISO.map((iso) => COUNTRY_CODES.find((entry) => entry.iso === iso)).filter(Boolean),
    ...COUNTRY_CODES.filter((entry) => !PRIORITY_ISO.includes(entry.iso)).sort((a, b) =>
      a.name.localeCompare(b.name)
    ),
  ] as typeof COUNTRY_CODES;

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    setMessage(null);

    const result = await saveSettings(values);
    setSaving(false);

    if (!result.ok) {
      setError(result.error);
      return;
    }
    setValues((current) => ({ ...current, slug: result.slug }));
    setMessage('Saved.');
  }

  return (
    <div className="space-y-10">
      <form onSubmit={submit} className="space-y-5">
        <label className="block">
          <span className="rb-caps mb-1.5 block text-rb-taupe">Business name</span>
          <input
            type="text"
            value={values.businessName}
            onChange={(event) => setValues({ ...values, businessName: event.target.value })}
            className={inputClass}
          />
        </label>

        <div>
          <span className="rb-caps mb-1.5 block text-rb-taupe">Your link</span>
          <div className="flex items-center border border-rb-line bg-white focus-within:border-rb-gold">
            <span className="pl-3 text-sm text-rb-taupe">jewelryai.app/d/</span>
            <input
              type="text"
              value={values.slug}
              onChange={(event) => setValues({ ...values, slug: event.target.value })}
              className="min-w-0 flex-1 bg-transparent py-2.5 pr-3 text-sm text-rb-charcoal focus:outline-none"
            />
          </div>
          {values.slug !== initial.slug && (
            <p className="mt-1.5 text-xs text-[#9B4A3C]">
              Changing this breaks links you have already shared, including printed QR codes.
            </p>
          )}
        </div>

        <label className="block">
          <span className="rb-caps mb-1.5 block text-rb-taupe">Where leads are sent</span>
          <input
            type="email"
            value={values.contactEmail}
            onChange={(event) => setValues({ ...values, contactEmail: event.target.value })}
            className={inputClass}
          />
        </label>

        <div>
          <span className="rb-caps mb-1.5 block text-rb-taupe">Your WhatsApp</span>
          <div className="flex gap-2">
            <select
              aria-label="Country code"
              value={values.countryCode}
              onChange={(event) => setValues({ ...values, countryCode: event.target.value })}
              className="w-28 shrink-0 border border-rb-line bg-white px-2 py-2.5 text-sm text-rb-charcoal focus:border-rb-gold focus:outline-none"
            >
              {countries.map((country) => (
                <option key={country.iso} value={country.dial}>
                  {country.dial} {country.iso}
                </option>
              ))}
            </select>
            <input
              type="tel"
              inputMode="tel"
              value={values.whatsapp}
              onChange={(event) => setValues({ ...values, whatsapp: event.target.value })}
              className={inputClass}
            />
          </div>
          <p className="mt-1.5 text-xs text-rb-taupe">
            Customers see this as an enquiry button on their finished design.
          </p>
        </div>

        <fieldset>
          <legend className="rb-caps mb-2 text-rb-taupe">Lead emails</legend>
          <div className="space-y-2">
            {NOTIFY_OPTIONS.map((option) => (
              <label
                key={option.id}
                className="flex cursor-pointer items-start gap-3 border border-rb-line bg-white p-3 text-sm"
              >
                <input
                  type="radio"
                  name="notify"
                  checked={values.notifyMode === option.id}
                  onChange={() => setValues({ ...values, notifyMode: option.id })}
                  className="mt-0.5 h-4 w-4 accent-[#B99860]"
                />
                <span>
                  <span className="block text-rb-charcoal">{option.label}</span>
                  <span className="block text-xs text-rb-taupe">{option.hint}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <div className="flex items-center gap-4">
          <button
            type="submit"
            disabled={saving}
            className="bg-rb-charcoal px-6 py-3 text-sm font-medium text-rb-ivory transition-colors hover:bg-[#2a2a2e] disabled:opacity-60"
          >
            {saving ? 'Saving…' : 'Save changes'}
          </button>
          {message && <span className="text-xs text-rb-taupe">{message}</span>}
          {error && (
            <span role="alert" className="text-xs text-[#9B4A3C]">
              {error}
            </span>
          )}
        </div>
      </form>

      <section className="space-y-5 border-t border-rb-line pt-8">
        <h2 className="rb-caps text-rb-taupe">Sharing</h2>

        <CopyField label="Your design link" value={publicFormUrl(values.slug)} />
        <CopyField label="Embed on your website" value={embedSnippet(values.slug)} multiline />

        <div>
          <p className="rb-caps mb-2 text-rb-taupe">QR code</p>
          {/* eslint-disable-next-line @next/next/no-img-element -- generated on demand */}
          <img
            src={`/api/qr?url=${encodeURIComponent(`${APP_URL}/d/${values.slug}`)}`}
            alt={`QR code for ${publicFormUrl(values.slug)}`}
            width={140}
            height={140}
            className="border border-rb-line bg-white p-2"
          />
          <a
            href={`/api/qr?url=${encodeURIComponent(`${APP_URL}/d/${values.slug}`)}`}
            download={`${values.slug}-qr.png`}
            className="mt-2 block text-xs text-rb-gold underline underline-offset-4"
          >
            Download PNG
          </a>
        </div>
      </section>
    </div>
  );
}

const inputClass =
  'w-full border border-rb-line bg-white px-3 py-2.5 text-sm text-rb-charcoal focus:border-rb-gold focus:outline-none';
