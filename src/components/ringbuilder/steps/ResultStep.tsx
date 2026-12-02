'use client';

import { useEffect, useState } from 'react';
import type { RingConfig } from '@/lib/ringbuilder/config/schema';
import type { PublicJeweler } from '@/lib/ringbuilder/config/resolve';
import { configOneLine, configSummary } from '@/lib/ringbuilder/summary';
import { waLink } from '@/lib/ringbuilder/delivery/whatsapp';
import { RenderDisclaimer, SpecList } from '../SpecList';

const LOADING_LINES = ['Setting your stone…', 'Polishing the band…', 'Final inspection…'];

export type ResultStatus = 'generating' | 'ready' | 'no_render' | 'error';

export function ResultStep({
  status,
  config,
  imageUrl,
  shareId,
  errorMessage,
  jeweler,
  onRetry,
  onRefine,
  onWhatsAppClick,
}: {
  status: ResultStatus;
  config: RingConfig;
  imageUrl: string | null;
  shareId: string | null;
  errorMessage: string | null;
  jeweler: PublicJeweler | null;
  onRetry: () => void;
  onRefine: () => void;
  onWhatsAppClick: () => void;
}) {
  const [shareUrl, setShareUrl] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (shareId) setShareUrl(`${window.location.origin}/r/${shareId}`);
  }, [shareId]);

  if (status === 'generating') return <GeneratingPanel />;

  if (status === 'error') {
    return (
      <div className="max-w-md space-y-4">
        <p className="text-sm text-rb-charcoal">
          {errorMessage ?? 'Something went wrong on our side — your design is saved, try again.'}
        </p>
        <button
          type="button"
          onClick={onRetry}
          className="bg-rb-charcoal px-6 py-3 text-sm font-medium text-rb-ivory transition-colors hover:bg-[#2a2a2e]"
        >
          Try again
        </button>
      </div>
    );
  }

  const summary = configSummary(config);

  /**
   * The render could not be made, but the design still reached the jeweler.
   * The customer is told what happened in terms of their own outcome, never in
   * terms of our limits.
   */
  if (status === 'no_render') {
    return (
      <div className="rb-fade-in max-w-xl space-y-6">
        <div className="border border-rb-line bg-white p-6">
          <p className="rb-caps mb-4 text-rb-gold">Your design</p>
          <SpecList rows={summary} />
        </div>
        <p className="text-sm text-rb-charcoal">
          Your design details have been sent to {jeweler?.businessName ?? 'the studio'}.
        </p>
        {jeweler?.whatsapp && (
          <a
            href={waLink(jeweler.whatsapp, `Hello ${jeweler.businessName}, I just designed a ring: ${configOneLine(config)}`)}
            target="_blank"
            rel="noopener noreferrer"
            onClick={onWhatsAppClick}
            className="inline-block border border-rb-gold bg-rb-gold px-6 py-3 text-sm font-medium text-white transition-colors hover:bg-[#a9884f]"
          >
            Message {jeweler.businessName}
          </a>
        )}
      </div>
    );
  }

  const shareText = jeweler
    ? `I designed this ring — ${configOneLine(config)}. ${shareUrl}`
    : `My ring design: ${shareUrl}`;

  return (
    <div className="rb-fade-in grid gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <figure className="space-y-3">
        {imageUrl && (
          // eslint-disable-next-line @next/next/no-img-element -- render is a remote CDN object
          <img
            src={imageUrl}
            alt="Your ring, visualized"
            className="w-full border border-rb-line bg-white"
            width={1024}
            height={1024}
          />
        )}
        <figcaption>
          <RenderDisclaimer />
        </figcaption>
      </figure>

      <div className="space-y-6">
        <SpecList rows={summary} />

        <div className="space-y-2">
          <button
            type="button"
            onClick={() => imageUrl && downloadImage(imageUrl)}
            className="w-full bg-rb-charcoal px-5 py-3 text-sm font-medium text-rb-ivory transition-colors hover:bg-[#2a2a2e]"
          >
            Download image
          </button>

          <button
            type="button"
            onClick={async () => {
              if (!shareUrl) return;
              try {
                await navigator.clipboard.writeText(shareUrl);
                setCopied(true);
                setTimeout(() => setCopied(false), 2000);
              } catch {
                window.prompt('Copy your share link', shareUrl);
              }
            }}
            className="w-full border border-rb-line bg-white px-5 py-3 text-sm text-rb-charcoal transition-colors hover:border-rb-gold"
          >
            {copied ? 'Link copied' : 'Copy share link'}
          </button>

          <a
            href={waLink(null, shareText)}
            target="_blank"
            rel="noopener noreferrer"
            onClick={onWhatsAppClick}
            className="block w-full border border-rb-line bg-white px-5 py-3 text-center text-sm text-rb-charcoal transition-colors hover:border-rb-gold"
          >
            WhatsApp this design
          </a>

          {jeweler?.whatsapp && (
            <a
              href={waLink(
                jeweler.whatsapp,
                `Hello ${jeweler.businessName}, I designed this ring and would like to enquire: ${configOneLine(config)}. ${shareUrl}`
              )}
              target="_blank"
              rel="noopener noreferrer"
              onClick={onWhatsAppClick}
              className="block w-full border border-rb-gold bg-rb-gold px-5 py-3 text-center text-sm font-medium text-white transition-colors hover:bg-[#a9884f]"
            >
              Enquire with {jeweler.businessName}
            </a>
          )}

          <button
            type="button"
            onClick={onRefine}
            className="w-full px-5 py-3 text-sm text-rb-taupe underline underline-offset-4 transition-colors hover:text-rb-charcoal"
          >
            Refine a detail
          </button>
        </div>
      </div>
    </div>
  );
}

function GeneratingPanel() {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => setIndex((value) => (value + 1) % LOADING_LINES.length), 2600);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <div className="rb-pulse flex aspect-square w-full items-center justify-center border border-rb-line bg-white">
        <span className="rb-caps text-rb-taupe" aria-live="polite">
          {LOADING_LINES[index]}
        </span>
      </div>
      <p className="text-sm text-rb-taupe">This takes up to a minute. Please keep this page open.</p>
    </div>
  );
}

/** Fetches the render first so the file saves rather than opening in a tab. */
async function downloadImage(url: string) {
  try {
    const response = await fetch(url);
    const blob = await response.blob();
    const objectUrl = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = objectUrl;
    anchor.download = 'my-ring.webp';
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(objectUrl);
  } catch {
    window.open(url, '_blank', 'noopener');
  }
}
