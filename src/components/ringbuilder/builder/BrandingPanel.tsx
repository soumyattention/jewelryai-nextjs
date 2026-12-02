'use client';

import { useRef, useState } from 'react';
import type { FormConfig } from '@/lib/ringbuilder/config/form-schema';

const PRESETS = ['#B99860', '#1A1A1C', '#7C6A5A', '#8C6A4F', '#4A5D52', '#7A3B4A'];

export function BrandingPanel({
  branding,
  onChange,
}: {
  branding: FormConfig['branding'];
  onChange: (branding: FormConfig['branding']) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function uploadLogo(file: File) {
    setError(null);
    if (file.size > 2 * 1024 * 1024) {
      setError('Under 2MB please.');
      return;
    }

    setUploading(true);
    try {
      const body = new FormData();
      body.append('file', file);
      body.append('kind', 'logo');

      const response = await fetch('/api/upload/thumbnail', { method: 'POST', body });
      const payload = (await response.json()) as { url?: string; error?: string };

      if (!response.ok || !payload.url) {
        setError(payload.error ?? 'Upload failed.');
        return;
      }
      onChange({ ...branding, logoUrl: payload.url });
    } catch {
      setError('Upload failed.');
    } finally {
      setUploading(false);
    }
  }

  return (
    <section>
      <h2 className="rb-caps mb-3 text-rb-taupe">Branding</h2>
      <div className="space-y-4 border border-rb-line bg-white p-4">
        <label className="block">
          <span className="rb-caps mb-1.5 block text-rb-taupe">Headline</span>
          <input
            type="text"
            value={branding.headline}
            maxLength={80}
            onChange={(event) => onChange({ ...branding, headline: event.target.value })}
            className="w-full border border-rb-line bg-white px-3 py-2 text-sm text-rb-charcoal focus:border-rb-gold focus:outline-none"
          />
        </label>

        <label className="block">
          <span className="rb-caps mb-1.5 block text-rb-taupe">Subtext</span>
          <input
            type="text"
            value={branding.subtext ?? ''}
            maxLength={160}
            onChange={(event) => onChange({ ...branding, subtext: event.target.value || undefined })}
            placeholder="Handmade in Dubai since 1978"
            className="w-full border border-rb-line bg-white px-3 py-2 text-sm text-rb-charcoal focus:border-rb-gold focus:outline-none"
          />
        </label>

        <div>
          <span className="rb-caps mb-1.5 block text-rb-taupe">Accent colour</span>
          <div className="flex flex-wrap items-center gap-2">
            {PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => onChange({ ...branding, accentColor: preset })}
                aria-label={`Use ${preset}`}
                aria-pressed={branding.accentColor.toLowerCase() === preset.toLowerCase()}
                className={`h-8 w-8 rounded-full border-2 transition-colors ${
                  branding.accentColor.toLowerCase() === preset.toLowerCase()
                    ? 'border-rb-charcoal'
                    : 'border-transparent'
                }`}
                style={{ backgroundColor: preset }}
              />
            ))}
            <input
              type="color"
              aria-label="Custom accent colour"
              value={branding.accentColor}
              onChange={(event) => onChange({ ...branding, accentColor: event.target.value })}
              className="h-8 w-12 cursor-pointer border border-rb-line bg-white"
            />
            <span className="font-mono text-xs text-rb-taupe">{branding.accentColor}</span>
          </div>
        </div>

        <div>
          <span className="rb-caps mb-1.5 block text-rb-taupe">Logo</span>
          <div className="flex items-center gap-3">
            {branding.logoUrl && (
              // eslint-disable-next-line @next/next/no-img-element -- remote CDN object
              <img src={branding.logoUrl} alt="Your logo" className="h-8 w-auto object-contain" />
            )}
            <input
              ref={inputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="sr-only"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) void uploadLogo(file);
                event.target.value = '';
              }}
            />
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              disabled={uploading}
              className="border border-rb-line bg-white px-3 py-1.5 text-xs text-rb-charcoal transition-colors hover:border-rb-gold disabled:opacity-50"
            >
              {uploading ? 'Uploading…' : branding.logoUrl ? 'Replace' : 'Upload logo'}
            </button>
            {branding.logoUrl && (
              <button
                type="button"
                onClick={() => onChange({ ...branding, logoUrl: undefined })}
                className="text-xs text-rb-taupe underline underline-offset-4"
              >
                Remove
              </button>
            )}
          </div>
          {error && <p className="mt-1.5 text-xs text-[#9B4A3C]">{error}</p>}
        </div>
      </div>
    </section>
  );
}
