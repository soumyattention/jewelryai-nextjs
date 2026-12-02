'use client';

// The section directly under the hero: two full-height panels that answer the
// objection a jeweller actually arrives with. The second panel rotates up from
// behind the first as you scroll, so the answer physically displaces the
// question rather than following it down the page.
//
// The source component supports any number of panels. Two is the whole argument
// here, question then answer, and a third would dilute it.
import React from 'react';
import { Sparkles, Target, TrendingDown, Workflow, Zap } from 'lucide-react';

import FlowArt, { FlowSection } from './ui/story-scroll';

/** The five reasons, in the order they answer the objection. */
const REASONS = [
  {
    icon: TrendingDown,
    label: "It's cheaper",
    body: 'Four of our partner jewelry brands have cut their marketing budget by over 80% after moving AI into their content workflow.',
  },
  {
    icon: Zap,
    label: "It's faster",
    body: 'Shooting, editing and post-production take weeks, sometimes months, whether you run a real photoshoot or hire a 3D motion designer.',
  },
  {
    icon: Workflow,
    label: "It's efficient",
    body: 'Our partner brands no longer book models, photographers or studios. They hired us instead.',
  },
  {
    icon: Target,
    label: "It's accurate",
    body: 'Our custom-built AI tools and workflows hold 100% design accuracy and realism across every type of jewelry.',
  },
  {
    icon: Sparkles,
    label: "It's fun",
    body: 'We explore hundreds of ideas, chase different creative directions and iterate until it is right. That part is genuinely a pleasure.',
  },
];

const WhyAI = () => {
  return (
    // `transform-none` is load-bearing, not decoration. globals.css carries a
    // global `main { transform: translateZ(0) }` for gallery stacking elsewhere,
    // and any transform, even the identity matrix, makes that element the
    // containing block for `position: fixed` descendants. ScrollTrigger pins by
    // fixing the panel, so with the global rule in force the "pinned" panel
    // scrolled away with the page instead of holding. A class beats the element
    // selector, so this reverts it here without touching the other pages.
    //
    // The black ground shows through the wedge the incoming panel leaves while
    // it rotates up; without it that gap flashes the white page background.
    <FlowArt
      id="features"
      aria-label="Why jewelry brands need AI"
      className="transform-none bg-black"
    >
      {/* ── Panel one: the objection, in the reader's own words ──
          Top-aligned rather than the component's default `justify-between`, which
          was stranding the closing line at the foot of the panel where it read as
          a footnote instead of the second half of the thought. */}
      <FlowSection
        aria-label="Why do I need AI?"
        style={{ backgroundColor: '#000', color: '#fff', justifyContent: 'flex-start' }}
      >
        <p className="pt-20 text-xs font-bold uppercase tracking-[0.2em] opacity-70 md:pt-24">
          01 / The question
        </p>
        <hr className="my-[2vw] border-t border-white/30" />
        <div>
          <h2 className="text-[clamp(3rem,18vw,8rem)] font-bold uppercase leading-[0.88] tracking-tight">
            {/* "Okay." lands as its own beat, so it gets air under it. */}
            <span className="mb-[0.3em] block">Okay.</span>
            But why
            <br className="sm:hidden" />{' '}
            do I
            <br />
            need AI?
          </h2>
        </div>
        <hr className="my-[2vw] border-t border-white/30" />
        <p className="max-w-[50ch] text-[clamp(1.05rem,2.6vw,2rem)] font-normal leading-relaxed opacity-80">
          When I have a marketing team and a budget…
        </p>
      </FlowSection>

      {/* ── Panel two: the answer, and the numbers behind it ── */}
      <FlowSection
        aria-label="Because it is the future"
        style={{ backgroundColor: '#F5F0E8', color: '#000' }}
      >
        <p className="pt-20 text-xs font-bold uppercase tracking-[0.2em] opacity-60 md:pt-24">
          02 / The answer
        </p>
        <hr className="my-[2vw] border-t border-black/20" />
        <div>
          <h2 className="text-[clamp(3rem,18vw,10rem)] font-bold uppercase leading-[0.88] tracking-tight">
            Because,
            <br />
            it&apos;s the
            <br />
            future.
          </h2>
        </div>
        <hr className="my-[2vw] border-t border-black/20" />
        <p className="max-w-[46ch] text-[clamp(1rem,2.5vw,2rem)] font-normal leading-relaxed">
          A brand promo that would have cost <strong className="font-semibold">$50,000</strong>, 20
          people and 14 days now costs less than{' '}
          <strong className="font-semibold">$500</strong> and an afternoon.
        </p>
        <hr className="my-[2vw] border-t border-black/20" />

        {/* Each reason opens on a hairline rule with a line icon above a
            wide-tracked micro-cap label: the labels carry the rhythm, the body
            copy stays quiet underneath. */}
        <div className="grid grid-cols-1 gap-x-[3vw] gap-y-[2.5rem] sm:grid-cols-2 lg:grid-cols-3">
          {REASONS.map(({ icon: Icon, label, body }) => (
            <div key={label} className="border-t border-black/20 pt-5">
              <Icon className="mb-4 h-6 w-6 stroke-[1.5] text-black/70" aria-hidden />
              <p className="mb-2.5 text-[0.72rem] font-semibold uppercase tracking-[0.22em]">
                {label}
              </p>
              <p className="text-[clamp(0.85rem,1.3vw,1.05rem)] leading-relaxed text-black/65">
                {body}
              </p>
            </div>
          ))}
        </div>

        <hr className="my-[2vw] border-t border-black/20" />
        <p className="mt-auto max-w-[50ch] text-[clamp(1rem,2.5vw,2rem)] font-normal leading-relaxed">
          Are you ready to explore some examples?
        </p>
      </FlowSection>
    </FlowArt>
  );
};

export default WhyAI;
