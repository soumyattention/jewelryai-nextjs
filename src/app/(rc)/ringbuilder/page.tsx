import type { Metadata } from 'next';
import Link from 'next/link';
import { APP_NAME } from '@/lib/ringbuilder/constants';
import { houseForm } from '@/lib/ringbuilder/form-store';
import { DiamondMark } from '@/components/ringbuilder/ShapeGlyph';
import { MiniConfigurator } from '@/components/ringbuilder/marketing/MiniConfigurator';
import { LeadEmailPreview } from '@/components/ringbuilder/marketing/LeadEmailPreview';

export const metadata: Metadata = {
  title: `${APP_NAME} — your customers design their ring, you get the lead`,
  description:
    'A free ring configurator for independent jewelers. Customers design their ring on your link, you get the lead with a photorealistic render. No card required.',
  openGraph: {
    title: `${APP_NAME} — your customers design their ring, you get the lead`,
    description:
      'A free ring configurator for independent jewelers. Share one link, get leads with photorealistic renders.',
    type: 'website',
  },
};

const STEPS = [
  {
    title: 'Customize your form',
    body: 'Switch off what you do not stock. Rename anything. Upload your own photographs. It takes five minutes and you never have to touch it again.',
  },
  {
    title: 'Share your link',
    body: 'One short link for your Instagram bio, your WhatsApp profile, a QR on the counter — or embed the whole thing in your website.',
  },
  {
    title: 'Leads arrive with renders',
    body: 'Every design lands in your inbox with a photorealistic image, the full spec, and a button that opens WhatsApp with the customer.',
  },
];

export default function LandingPage() {
  const demo = houseForm();

  return (
    <>
      <header className="bg-rb-charcoal">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-5 py-4 sm:px-8">
          <span className="flex items-center gap-2.5 text-rb-ivory">
            <DiamondMark filled className="h-2.5 w-2.5 text-rb-gold" />
            <span className="rb-display text-xl leading-none">{APP_NAME}</span>
          </span>
          <Link href="/login" className="rb-caps text-rb-ivory transition-colors hover:text-rb-gold">
            Sign in
          </Link>
        </div>
      </header>

      <main>
        {/* Hero — the demo is the pitch, so it sits in the first screen. */}
        <section className="mx-auto w-full max-w-6xl px-5 py-12 sm:px-8 sm:py-16">
          <div className="grid items-start gap-10 lg:grid-cols-[1fr_26rem]">
            <div>
              <h1 className="rb-display text-4xl leading-[1.05] text-rb-charcoal sm:text-5xl md:text-6xl">
                Your customers design their dream ring on your website.
                <br />
                You get the lead, with the render.
              </h1>
              <p className="mt-6 max-w-xl text-base leading-relaxed text-rb-taupe">
                A free ring configurator for independent jewelers. Share one link. Every customer who uses it becomes
                a lead in your inbox — with a photorealistic image of exactly what they want.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <Link
                  href="/login"
                  className="bg-rb-charcoal px-8 py-4 text-sm font-medium text-rb-ivory transition-colors hover:bg-[#2a2a2e]"
                >
                  Create your free link
                </Link>
                <span className="text-sm text-rb-taupe">Free. No card required. Your leads are yours.</span>
              </div>
            </div>

            <div>
              <p className="rb-caps mb-3 text-rb-taupe">Try it — this is the real thing</p>
              <MiniConfigurator form={demo} />
            </div>
          </div>
        </section>

        {/* How it works */}
        <section className="border-y border-rb-line bg-white">
          <div className="mx-auto w-full max-w-6xl px-5 py-14 sm:px-8">
            <h2 className="rb-display mb-10 text-3xl text-rb-charcoal sm:text-4xl">Three steps, then it runs itself</h2>
            <ol className="grid gap-8 sm:grid-cols-3">
              {STEPS.map((step, index) => (
                <li key={step.title}>
                  <div className="mb-3 flex items-center gap-2">
                    <DiamondMark filled className="h-2.5 w-2.5 text-rb-gold" />
                    <span className="rb-caps text-rb-taupe">Step {index + 1}</span>
                  </div>
                  <h3 className="rb-display mb-2 text-2xl text-rb-charcoal">{step.title}</h3>
                  <p className="text-sm leading-relaxed text-rb-taupe">{step.body}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* The lead email */}
        <section className="mx-auto w-full max-w-6xl px-5 py-14 sm:px-8">
          <div className="grid items-center gap-10 lg:grid-cols-[1fr_24rem]">
            <div>
              <p className="rb-caps mb-3 text-rb-gold">What a lead looks like</p>
              <h2 className="rb-display mb-4 text-3xl text-rb-charcoal sm:text-4xl">
                One email. Everything you need to close.
              </h2>
              <p className="max-w-lg text-base leading-relaxed text-rb-taupe">
                The render, the full specification, the customer&rsquo;s name and number, and a button that opens
                WhatsApp with the conversation already started. Reply to the email and it goes straight to them.
              </p>
              <ul className="mt-6 space-y-2.5">
                {[
                  'Photorealistic render of their exact configuration',
                  'Shape, carat, setting, halo, band, metal, finish',
                  'WhatsApp button that opens a chat with the customer',
                  'Every lead also lands in your dashboard pipeline',
                ].map((line) => (
                  <li key={line} className="flex items-start gap-3 text-sm text-rb-charcoal">
                    <DiamondMark filled className="mt-1.5 h-2 w-2 shrink-0 text-rb-gold" />
                    {line}
                  </li>
                ))}
              </ul>
            </div>

            <LeadEmailPreview />
          </div>
        </section>

        {/* Close */}
        <section className="border-t border-rb-line bg-white">
          <div className="mx-auto w-full max-w-6xl px-5 py-16 text-center sm:px-8">
            <h2 className="rb-display mx-auto max-w-2xl text-3xl text-rb-charcoal sm:text-4xl">
              Free for jewelers, and it stays free.
            </h2>
            <p className="mx-auto mt-4 max-w-lg text-sm leading-relaxed text-rb-taupe">
              No card, no trial, no plan to pick. Your customer list belongs to you and exports whenever you want it.
            </p>
            <Link
              href="/login"
              className="mt-8 inline-block bg-rb-charcoal px-8 py-4 text-sm font-medium text-rb-ivory transition-colors hover:bg-[#2a2a2e]"
            >
              Create your free link
            </Link>
          </div>
        </section>
      </main>

      <footer className="mx-auto w-full max-w-6xl px-5 py-8 sm:px-8">
        <p className="border-t border-rb-line pt-6 text-xs text-rb-taupe">
          {APP_NAME} — AI concept visualization for jewelers.{' '}
          <a href="/" className="underline underline-offset-4">
            jewelryai.app
          </a>
        </p>
      </footer>
    </>
  );
}
