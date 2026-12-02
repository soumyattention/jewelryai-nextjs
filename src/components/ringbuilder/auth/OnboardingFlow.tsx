'use client';

import { useState } from 'react';
import { COUNTRY_CODES, PRIORITY_ISO } from '@/lib/ringbuilder/country-codes';
import { APP_URL, embedSnippet, publicFormUrl } from '@/lib/ringbuilder/constants';
import { slugify } from '@/lib/ringbuilder/slug';
import { checkSlugAvailability, completeOnboarding, suggestSlug } from '@/app/(rc)/onboarding/actions';
import { CopyField } from '../dashboard/CopyField';

type Availability = 'unknown' | 'checking' | 'free' | 'taken';

/**
 * Three screens, and the third one is a working public link. Everything after
 * the business name is skippable, because a jeweler who bounces here has no
 * reason to come back.
 */
export function OnboardingFlow({ defaultEmail }: { defaultEmail: string }) {
  const [step, setStep] = useState(1);
  const [businessName, setBusinessName] = useState('');
  const [slug, setSlug] = useState('');
  const [availability, setAvailability] = useState<Availability>('unknown');
  const [contactEmail, setContactEmail] = useState(defaultEmail);
  const [countryCode, setCountryCode] = useState('+91');
  const [whatsapp, setWhatsapp] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const countries = [
    ...PRIORITY_ISO.map((iso) => COUNTRY_CODES.find((entry) => entry.iso === iso)).filter(Boolean),
    ...COUNTRY_CODES.filter((entry) => !PRIORITY_ISO.includes(entry.iso)).sort((a, b) =>
      a.name.localeCompare(b.name)
    ),
  ] as typeof COUNTRY_CODES;

  async function goToStepTwo(event: React.FormEvent) {
    event.preventDefault();
    if (businessName.trim().length < 2) {
      setError('Please enter your business name.');
      return;
    }
    setError(null);
    setAvailability('checking');
    const suggested = await suggestSlug(businessName);
    setSlug(suggested);
    setAvailability('free');
    setStep(2);
  }

  async function onSlugChange(value: string) {
    const next = slugify(value);
    setSlug(next);
    setAvailability('checking');
    const result = await checkSlugAvailability(next);
    setAvailability(result.available ? 'free' : 'taken');
  }

  async function finish(skipContact = false) {
    setSaving(true);
    setError(null);

    const result = await completeOnboarding({
      businessName,
      slug,
      contactEmail: skipContact ? defaultEmail : contactEmail,
      whatsapp: skipContact ? undefined : whatsapp || undefined,
      countryCode,
    });

    setSaving(false);

    if (!result.ok) {
      setError(result.error);
      if (result.field === 'slug') setStep(2);
      return;
    }

    setStep(3);
  }

  if (step === 3) {
    const url = publicFormUrl(slug);

    return (
      <div className="rb-fade-in space-y-8">
        <div>
          <p className="rb-caps mb-2 text-rb-gold">Step 3 of 3</p>
          <h1 className="rb-display text-3xl text-rb-charcoal sm:text-4xl">Your link is live</h1>
          <p className="mt-2 text-sm text-rb-taupe">
            Share it anywhere. Every design that comes through it lands in your dashboard and your inbox.
          </p>
        </div>

        <CopyField label="Your design link" value={url} />

        <div className="flex flex-col gap-6 sm:flex-row sm:items-start">
          <div className="shrink-0">
            <p className="rb-caps mb-2 text-rb-taupe">QR code</p>
            {/* eslint-disable-next-line @next/next/no-img-element -- generated on demand, not a build asset */}
            <img
              src={`/api/qr?url=${encodeURIComponent(`${APP_URL}/d/${slug}`)}`}
              alt={`QR code for ${url}`}
              width={140}
              height={140}
              className="border border-rb-line bg-white p-2"
            />
            <a
              href={`/api/qr?url=${encodeURIComponent(`${APP_URL}/d/${slug}`)}`}
              download={`${slug}-qr.png`}
              className="mt-2 block text-xs text-rb-gold underline underline-offset-4"
            >
              Download
            </a>
          </div>

          <div className="min-w-0 flex-1">
            <CopyField label="Embed on your website" value={embedSnippet(slug)} multiline />
          </div>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row">
          <a
            href="/app/builder"
            className="flex-1 bg-rb-charcoal px-6 py-3 text-center text-sm font-medium text-rb-ivory transition-colors hover:bg-[#2a2a2e]"
          >
            Customize my form
          </a>
          <a
            href="/app"
            className="flex-1 border border-rb-line bg-white px-6 py-3 text-center text-sm text-rb-charcoal transition-colors hover:border-rb-gold"
          >
            Go to dashboard
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="rb-fade-in space-y-8">
      <div>
        <p className="rb-caps mb-2 text-rb-gold">Step {step} of 3</p>
        <h1 className="rb-display text-3xl text-rb-charcoal sm:text-4xl">
          {step === 1 ? 'What is your business called' : 'How should customers reach you'}
        </h1>
      </div>

      {step === 1 && (
        <form onSubmit={goToStepTwo} className="space-y-5">
          <div>
            <label htmlFor="business" className="rb-caps mb-2 block text-rb-taupe">
              Business name
            </label>
            <input
              id="business"
              type="text"
              autoFocus
              value={businessName}
              onChange={(event) => setBusinessName(event.target.value)}
              placeholder="Al Mahmood Jewellery"
              className="w-full border border-rb-line bg-white px-3 py-2.5 text-sm text-rb-charcoal placeholder:text-rb-taupe/70 focus:border-rb-gold focus:outline-none"
            />
          </div>

          <button
            type="submit"
            className="w-full bg-rb-charcoal px-6 py-3 text-sm font-medium text-rb-ivory transition-colors hover:bg-[#2a2a2e] sm:w-auto"
          >
            Continue
          </button>
        </form>
      )}

      {step === 2 && (
        <div className="space-y-6">
          <div>
            <label htmlFor="slug" className="rb-caps mb-2 block text-rb-taupe">
              Your link
            </label>
            <div className="flex items-center border border-rb-line bg-white focus-within:border-rb-gold">
              <span className="pl-3 text-sm text-rb-taupe">jewelryai.app/d/</span>
              <input
                id="slug"
                type="text"
                value={slug}
                onChange={(event) => onSlugChange(event.target.value)}
                className="min-w-0 flex-1 bg-transparent py-2.5 pr-3 text-sm text-rb-charcoal focus:outline-none"
              />
            </div>
            <p className="mt-1.5 text-xs text-rb-taupe">
              {availability === 'checking' && 'Checking…'}
              {availability === 'free' && <span className="text-rb-gold">Available</span>}
              {availability === 'taken' && <span className="text-[#9B4A3C]">Taken — try another</span>}
              {availability === 'unknown' && 'Customers will see this link.'}
            </p>
          </div>

          <div>
            <label htmlFor="contact" className="rb-caps mb-2 block text-rb-taupe">
              Where leads are sent
            </label>
            <input
              id="contact"
              type="email"
              value={contactEmail}
              onChange={(event) => setContactEmail(event.target.value)}
              className="w-full border border-rb-line bg-white px-3 py-2.5 text-sm text-rb-charcoal focus:border-rb-gold focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="whatsapp" className="rb-caps mb-2 block text-rb-taupe">
              Your WhatsApp <span className="normal-case tracking-normal">(optional)</span>
            </label>
            <div className="flex gap-2">
              <select
                aria-label="Country code"
                value={countryCode}
                onChange={(event) => setCountryCode(event.target.value)}
                className="w-28 shrink-0 border border-rb-line bg-white px-2 py-2.5 text-sm text-rb-charcoal focus:border-rb-gold focus:outline-none"
              >
                {countries.map((country) => (
                  <option key={country.iso} value={country.dial}>
                    {country.dial} {country.iso}
                  </option>
                ))}
              </select>
              <input
                id="whatsapp"
                type="tel"
                inputMode="tel"
                value={whatsapp}
                onChange={(event) => setWhatsapp(event.target.value)}
                className="w-full border border-rb-line bg-white px-3 py-2.5 text-sm text-rb-charcoal focus:border-rb-gold focus:outline-none"
              />
            </div>
            <p className="mt-1.5 text-xs text-rb-taupe">
              Shown to customers as an enquiry button on your finished designs.
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <button
              type="button"
              onClick={() => finish(false)}
              disabled={saving || availability === 'taken'}
              className="bg-rb-charcoal px-6 py-3 text-sm font-medium text-rb-ivory transition-colors hover:bg-[#2a2a2e] disabled:opacity-50"
            >
              {saving ? 'Creating…' : 'Create my link'}
            </button>
            <button
              type="button"
              onClick={() => finish(true)}
              disabled={saving || availability === 'taken'}
              className="px-4 py-3 text-sm text-rb-taupe underline underline-offset-4 hover:text-rb-charcoal disabled:opacity-50"
            >
              Skip for now
            </button>
          </div>
        </div>
      )}

      {error && (
        <p role="alert" className="text-xs text-[#9B4A3C]">
          {error}
        </p>
      )}
    </div>
  );
}
