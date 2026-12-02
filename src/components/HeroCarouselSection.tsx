'use client';

// Homepage hero. The filmstrip carousel carries the art direction; everything
// layered over it is the marketing job the carousel deliberately has no opinion
// about — the SEO <h1>, the trust line and the two CTAs.
//
// Both overlays reuse the carousel's own gutter formula (`max(16px, 1.7vw)`,
// i.e. HeroCarousel's PAD ratio against a full-width stage) so the headline,
// the position rail and this copy all sit on one left edge.
import React, { useState } from 'react';
import { ArrowRight, ChevronDown, Star } from 'lucide-react';
import { motion, useReducedMotion } from 'framer-motion';

import { HeroCarousel, type HeroCarouselItem } from './ui/hero-carousel';

// Cloudinary transcodes on the fly, which is doing real work here: the source
// uploads are HEVC in a QuickTime container (~10MB each), a combination that
// plays on Safari and silently shows nothing in Chrome and Firefox.
// `f_auto:video` negotiates WebM/H.264 per browser and takes a 10.5MB upload to
// under 1MB. Never point these at the raw .mov.
//
// Both cuts below pin an explicit aspect with `c_fill`, so a clip may be
// uploaded in whatever orientation it was shot in — landscape, vertical or
// square — and still resolve to the two shapes the hero needs. Without the
// pinned aspect a vertical master would resolve to a 1280x2276 desktop file
// that `object-cover` immediately crops to a thin band: every one of those
// discarded pixels still crosses the wire.
//
// Gravity is `g_center`, not `g_auto`, and that is not a style choice: `g_auto`
// on the *video* path needs Cloudinary's AI content-analysis add-on, and
// without it the URL silently returns an `image/gif` that browsers reject with
// MEDIA_ERR_SRC_NOT_SUPPORTED. It does still work on the *image* path — so a
// poster built with `g_auto` looks perfect while its clip refuses to play.
// Poster and clip must also share one gravity, or the framing jumps the moment
// playback starts.

/** Cloudinary `du_N` keeps only the first N seconds of the clip (the poster is frame 0, so it is unaffected). */
const TRIM = (seconds?: number) => (seconds ? `du_${seconds},` : '');

/** Desktop and landscape tablets: the 16:9 cut. */
const CLIP = (id: string, g: string, seconds?: number) =>
  `https://res.cloudinary.com/dc4ezu6y8/video/upload/${TRIM(seconds)}f_auto:video,q_auto,c_fill,ar_16:9,${g},w_1920/${id}`;

const CLIP_POSTER = (id: string, g: string) =>
  `https://res.cloudinary.com/dc4ezu6y8/video/upload/so_0,c_fill,ar_16:9,${g},w_1280,q_auto,f_auto/${id}`;

/** Phones and upright tablets: the 9:16 cut. */
const CLIP_V = (id: string, g: string, seconds?: number) =>
  `https://res.cloudinary.com/dc4ezu6y8/video/upload/${TRIM(seconds)}f_auto:video,q_auto,c_fill,ar_9:16,${g},w_1080/${id}`;

const CLIP_V_POSTER = (id: string, g: string) =>
  `https://res.cloudinary.com/dc4ezu6y8/video/upload/so_0,c_fill,ar_9:16,${g},w_720,q_auto,f_auto/${id}`;

/**
 * Spread into a slide to give it both cuts and both posters from one public id.
 * Adding a clip is: upload it in whatever orientation it was shot, then drop
 * `...clip('its_public_id')` into a slide.
 *
 * `seconds` trims the clip to its first N seconds, e.g. `clip('id', { seconds: 10 })`.
 *
 * `wide`/`tall` override the crop gravity on either cut for a subject that does
 * not sit centre-frame. Use `g_north`/`g_south`; `g_auto` is not an option, and
 * neither is `c_pad,b_blurred` — both are add-on-gated on the video path and
 * fail by returning an `image/gif` that no browser will play.
 *
 * On orientation: a vertical clip cannot fill a 16:9 desktop stage without
 * losing about three quarters of its height, and no gravity changes that — it
 * only picks which band survives. `g_center` lands on the neck and décolletage,
 * which for a necklace or earrings is the jewellery anyway, and reads as
 * deliberate once the duotone grade is over it. Vertical clips are best used
 * where that tight detail band is what you want on desktop; landscape clips
 * carry a wider scene better. Both are fine in the 3:4 card, which never
 * changes shape.
 */
const clip = (
  id: string,
  {
    wide = 'g_center',
    tall = 'g_center',
    seconds,
  }: { wide?: string; tall?: string; seconds?: number } = {}
) => ({
  video: CLIP(id, wide, seconds),
  image: CLIP_POSTER(id, wide),
  portrait: { video: CLIP_V(id, tall, seconds), image: CLIP_V_POSTER(id, tall) },
});

const CUE_SHADOW = '0 1px 2px rgba(0,0,0,0.55), 0 2px 20px rgba(0,0,0,0.45)';
const CUE_GLOW = 'drop-shadow(0 1px 6px rgba(0,0,0,0.55))';

/** Gutter matching HeroCarousel's PAD (0.017 of stage width, floored at 16px). */
const GUTTER = 'max(16px, 1.7vw)';

// Titles describe the deliverable, not the gemstone, so the copy stays true
// whichever piece the shot happens to feature.
const LOOKS: HeroCarouselItem[] = [
  // Eight clips, ordered so landscape and vertical alternate all the way down;
  // the strip reads as one run rather than two blocks of like shapes.
  // Orientation is noted only as a reminder of what each master is — `clip()`
  // derives both cuts either way.
  {
    id: 'luxury-cinematic', // vertical (the former BVLGARI slide, retitled)
    title: 'Luxury\nCinematic',
    ...clip('vv3_bvsnaw'),
    credit: 'MADE WITH JEWELRY AI.',
    meta: ['CREATIVITY', 'ART'],
  },
  {
    id: 'product-film', // replaces the original vv1_asbg7r clip
    title: 'Product\nFilm-making',
    ...clip('1202_1_i4csad', { seconds: 7 }),
    credit: 'MADE WITH JEWELRY AI.',
    meta: ['REALISM', 'TRUE TO LIFE'],
  },
  {
    id: 'lifestyle-editorial', // landscape
    title: 'Lifestyle\nEditorial',
    ...clip('vv6_x60beh'),
    credit: 'MADE WITH JEWELRY AI.',
    meta: ['ON LOCATION', 'ANY CITY'],
  },
  {
    id: 'studio-portrait', // vertical
    title: 'Studio\nPortrait',
    ...clip('vv7_vnyf96'),
    credit: 'MADE WITH JEWELRY AI.',
    meta: ['LOW LIGHT', 'STUDIO'],
  },
  {
    id: 'ai-motion-design', // landscape
    title: 'AI Motion\nDesign',
    ...clip('vv4_hrhnh0'),
    credit: 'MADE WITH JEWELRY AI.',
    meta: ['MACRO DETAIL', 'NO RETOUCH'],
  },
  {
    id: 'product-film-making', // vertical (was SAUER)
    title: 'Product\nFilm-making',
    ...clip('GUIDANSE_uxcrox', { seconds: 7 }),
    credit: 'MADE WITH JEWELRY AI.',
    meta: ['CONCEPT', 'ART'],
  },
  {
    id: 'creative-concept', // landscape (was Outdoor Editorial)
    title: 'Creative\nConcept',
    ...clip('1202_2_phx70m', { seconds: 7 }),
    credit: 'MADE WITH JEWELRY AI.',
    meta: ['SLOW MOTION', 'SHOPIFY READY'],
  },
  {
    id: 'ai-creative', // vertical
    title: 'AI\nCreative',
    ...clip('fab34_ljm7el', { seconds: 7 }),
    credit: 'MADE WITH JEWELRY AI.',
    meta: ['TRUE STONE COLOUR'],
  },
];

/** Advances one viewport, which lands on whatever section follows the hero. */
const scrollOn = () => {
  window.scrollTo({ top: window.innerHeight, behavior: 'smooth' });
};

const HeroCarouselSection = () => {
  const reduceCue = useReducedMotion();
  // Held here so the mobile cue can step the strip itself. Autoplay still drives
  // it through onIndexChange; this only adds a second way in.
  const [index, setIndex] = useState(0);
  const nextSlide = () => setIndex((i) => (i + 1) % LOOKS.length);

  return (
    <section className="relative h-[100dvh] min-h-[36rem] w-full overflow-hidden bg-black">
      <HeroCarousel
        items={LOOKS}
        index={index}
        onIndexChange={setIndex}
        autoplay
        autoplayDelay={5000}
        className="h-full"
      />

      {/* Positioning statement. Sits under the fixed site header and above the
          carousel's own rotating headline, so it stays small on purpose — it
          carries the page's <h1> without competing with the art. */}
      <div
        className="pointer-events-none absolute inset-x-0 top-16 z-20 sm:top-[4.5rem] md:top-20"
        style={{ paddingLeft: GUTTER, paddingRight: GUTTER }}
      >
        <div className="pt-5 sm:pt-7">
          <div className="flex items-center gap-2.5">
            <span className="flex items-center gap-0.5" aria-hidden>
              {[...Array(5)].map((_, i) => (
                <Star key={i} className="h-3 w-3 fill-amber-300 text-amber-300" />
              ))}
            </span>
            <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-white/75 sm:text-[11px]">
              Trusted by 50+ jewelry brands
            </span>
          </div>

          <h1 className="mt-3 max-w-[22ch] text-balance text-base font-semibold leading-snug text-white drop-shadow-[0_1px_12px_rgba(0,0,0,0.5)] sm:max-w-[34ch] sm:text-lg md:text-xl">
            World&apos;s first and finest{' '}
            <span className="text-amber-300">AI Jewelry Studio.</span>
          </h1>
          <p className="mt-1.5 max-w-[34ch] text-balance text-sm font-medium leading-snug text-white/80 drop-shadow-[0_1px_12px_rgba(0,0,0,0.5)] sm:text-base">
            Worked with MESSIKA, Fabergé and similar luxury brands with over 500k followers.
          </p>
        </div>
      </div>

      {/* Two cues, because the gesture that moves you on is not the same on both.
          On a pointer device the wheel is captured by the strip, so scrolling
          really does walk the slides before it hands the page back — "scroll"
          is accurate. Touch scrolling is never captured (hijacking it would
          make the hero a scroll trap with no way past), so on a phone the
          honest instruction is to swipe, and tapping the cue steps a slide.
          Offset right of centre so both clear the position rail. */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex justify-center pb-[max(20px,3svh)] pl-[22%] sm:pl-[14%]">
        {/* Touch */}
        <button
          type="button"
          onClick={nextSlide}
          aria-label="Show the next film"
          className="pointer-events-auto flex flex-col items-center gap-1.5 rounded-lg px-4 py-2 text-white/80 transition-colors duration-200 active:text-white sm:hidden"
        >
          <span
            className="font-mono text-[10px] uppercase tracking-[0.18em]"
            style={{ textShadow: CUE_SHADOW }}
          >
            Swipe to explore
          </span>
          <motion.span
            aria-hidden
            animate={reduceCue ? undefined : { x: [0, 6, 0] }}
            transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
          >
            <ArrowRight className="h-4 w-4" style={{ filter: CUE_GLOW }} />
          </motion.span>
        </button>

        {/* Pointer */}
        <button
          type="button"
          onClick={scrollOn}
          aria-label="Scroll to see more"
          className="pointer-events-auto hidden flex-col items-center gap-1.5 rounded-lg px-4 py-2 text-white/80 transition-colors duration-200 hover:text-white focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white/50 sm:flex"
        >
          <span
            className="font-mono text-[11px] uppercase tracking-[0.18em]"
            style={{ textShadow: CUE_SHADOW }}
          >
            Scroll to explore
          </span>
          <motion.span
            aria-hidden
            animate={reduceCue ? undefined : { y: [0, 5, 0] }}
            transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
          >
            <ChevronDown className="h-4 w-4" style={{ filter: CUE_GLOW }} />
          </motion.span>
        </button>
      </div>

    </section>
  );
};

export default HeroCarouselSection;
