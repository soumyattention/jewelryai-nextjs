"use client"

// A full-bleed editorial hero driven by a filmstrip.
//
// Every card shares one top edge. The focused card unfurls to full height while
// its neighbours stay clipped to half, so the strip reads as a row of cropped
// heads with one complete portrait standing in the middle of it. Changing the
// focus swaps the whole background to that image.
//
// Geometry is measured, never hard-coded: one ResizeObserver reads the stage and
// every size below is a ratio of it, so the same component is pixel-identical in
// a 600px preview box and on a 4K display.
import * as React from "react"
import {
  AnimatePresence,
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
} from "framer-motion"

import { cn } from "@/lib/utils"

export interface HeroCarouselItem {
  /** Stable key; falls back to the index. @default undefined */
  id?: string | number
  /** Headline for the active slide. Newlines become separate reveal lines. */
  title: string
  /** Image URL, used both in the card and as the graded background. */
  image: string
  /**
   * Optional video URL. When set, the card and the background play this clip
   * while the slide holds focus and fall back to `image` otherwise, so `image`
   * doubles as the poster frame. Must be a browser-friendly codec — H.264 MP4
   * or WebM. Raw `.mov`/HEVC fails silently outside Safari.
   * @default undefined
   */
  video?: string
  /**
   * Alternate assets for a stage that is taller than it is wide — a phone or a
   * tablet held upright. A landscape clip covering a 9:16 stage throws away
   * about three quarters of its width, so a source cropped for the shape is a
   * different picture, not just a smaller one. Both the card and the background
   * switch together, which keeps the slide to a single download either way.
   * Omit it and the item's normal assets are used at every size.
   * @default undefined
   */
  portrait?: { image: string; video?: string }
  /** Byline printed beside the headline, e.g. "BY AURELIA STUDIO." @default undefined */
  credit?: string
  /** Right-aligned facts, e.g. ["SAT NOV 15", "5-10 PM", "MIAMI"]. @default undefined */
  meta?: string[]
}

export interface HeroCarouselProps {
  /** Slides, in strip order. */
  items: HeroCarouselItem[]
  /** Focused slide when controlled. Leave unset for internal state. @default undefined */
  index?: number
  /** Focused slide on mount when uncontrolled. @default 0 */
  defaultIndex?: number
  /** Fires on every focus change, from any input. @default undefined */
  onIndexChange?: (index: number) => void
  /** Wordmark in the middle of the top bar. @default undefined */
  brand?: React.ReactNode
  /** Renders the "Back" control when provided. @default undefined */
  onBack?: () => void
  /** Renders the "Menu" control when provided. @default undefined */
  onMenu?: () => void
  /**
   * Advance on its own. A slide showing a clip holds until that clip finishes,
   * so each look gets exactly its own running time; slides without one use
   * `autoplayDelay`. Pauses on hover, drag and focus. @default false
   */
  autoplay?: boolean
  /** Milliseconds a clipless slide holds before stepping on. @default 4000 */
  autoplayDelay?: number
  /** Extra classes for the stage. @default undefined */
  className?: string
}

/* Ratios lifted from the reference layout, all relative to the stage box. */
const CARD_H = 0.215 // active card height ÷ stage height
const CARD_AR = 0.75 // active card is 3:4
const GAP = 0.038 // gap ÷ card width
const STRIP_TOP = 0.555 // strip's shared top edge, down the stage
// The headline block's own height. Decoupled from STRIP_TOP so the strip can be
// nudged down the stage without the headline following it; the gap between the
// two is the difference between these numbers.
const HEADLINE_H = 0.5
const TITLE = 0.067 // headline cap size ÷ stage height
const LABEL = 0.0103 // small mono label ÷ stage height
const PAD = 0.017 // page gutter ÷ stage width
const RAIL = 0.2 // progress rail width ÷ stage width

/** Wheel distance that commits to a step, and the lockout after one. */
const WHEEL_THRESHOLD = 60
const WHEEL_COOLDOWN = 420

/* Film grain, as a self-contained SVG so the component carries no assets. */
const GRAIN =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.82' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")"

/**
 * Lets white type sit on an unmodified photo. The alternative — a heavier scrim —
 * would buy the same contrast by draining the image, which is the wrong trade
 * when the image is the product.
 */
const INK_SHADOW = "0 1px 2px rgba(0,0,0,0.55), 0 2px 20px rgba(0,0,0,0.45)"

const clamp = (n: number, min: number, max: number) =>
  Math.min(max, Math.max(min, n))

/** `useLayoutEffect` warns during SSR, where there is nothing to measure anyway. */
const useIsomorphicLayoutEffect =
  typeof window !== "undefined" ? React.useLayoutEffect : React.useEffect

export function HeroCarousel({
  items,
  index: controlled,
  defaultIndex = 0,
  onIndexChange,
  brand,
  onBack,
  onMenu,
  autoplay = false,
  autoplayDelay = 4000,
  className,
}: HeroCarouselProps) {
  const stageRef = React.useRef<HTMLDivElement>(null)
  const [box, setBox] = React.useState({ w: 0, h: 0 })
  const [uncontrolled, setUncontrolled] = React.useState(defaultIndex)
  const [dragging, setDragging] = React.useState(false)
  const [paused, setPaused] = React.useState(false)
  const reduced = useReducedMotion()

  const last = items.length - 1
  const index = clamp(controlled ?? uncontrolled, 0, Math.max(0, last))

  const go = React.useCallback(
    (next: number) => {
      const clamped = clamp(next, 0, Math.max(0, last))
      if (controlled === undefined) setUncontrolled(clamped)
      if (clamped !== index) onIndexChange?.(clamped)
    },
    [controlled, index, last, onIndexChange]
  )

  // One observer feeds every measurement below. This runs before paint: the
  // orientation it establishes picks which asset set every card requests, and a
  // post-paint measurement would fetch the wrong one first and throw it away.
  useIsomorphicLayoutEffect(() => {
    const stage = stageRef.current
    if (!stage) return
    const read = () =>
      setBox({ w: stage.clientWidth, h: stage.clientHeight })
    read()
    const ro = new ResizeObserver(read)
    ro.observe(stage)
    return () => ro.disconnect()
  }, [])

  const fullH = clamp(box.h * CARD_H, 96, 360)
  const halfH = fullH / 2
  const cardW = fullH * CARD_AR
  const gap = Math.max(4, Math.round(cardW * GAP))
  const step = cardW + gap
  const pad = Math.max(16, Math.round(box.w * PAD))
  const label = Math.max(9, Math.round(box.h * LABEL))

  // A stage taller than it is wide gets the portrait cut where one was supplied.
  const upright = box.h > box.w
  const assets = React.useCallback(
    (item: HeroCarouselItem) =>
      upright && item.portrait ? item.portrait : { image: item.image, video: item.video },
    [upright]
  )

  // Centre the focused card: the track slides, the card never moves itself.
  const xFor = React.useCallback(
    (i: number) => box.w / 2 - (i * step + cardW / 2),
    [box.w, step, cardW]
  )
  const x = useMotionValue(0)
  const target = xFor(index)

  const swing = reduced
    ? { duration: 0 }
    : { duration: 0.7, ease: "easeOut" as const }
  const spring = reduced
    ? { duration: 0 }
    : { type: "spring" as const, stiffness: 260, damping: 34, mass: 0.9 }

  // The track is driven by a motion value rather than an `animate` prop so a
  // drag that starts mid-spring reads the real position, not where the spring
  // was headed - otherwise the release snaps a card off.
  React.useEffect(() => {
    if (dragging) return
    const run = animate(x, target, spring)
    return () => run.stop()
    // `spring` is a literal, so `reduced` (all it derives from) stands in for it.
  }, [target, dragging, reduced, x]) // eslint-disable-line react-hooks/exhaustive-deps

  // Wheel and trackpad. Both axes step the strip.
  React.useEffect(() => {
    const stage = stageRef.current
    if (!stage) return
    let acc = 0
    let until = 0

    const onWheel = (e: WheelEvent) => {
      // Trackpads report the dominant axis; take whichever is stronger.
      const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY
      // Scroll chaining: once the strip is against an end, hand the gesture
      // back to the page. Without this a full-height carousel is a scroll trap
      // with no way past it.
      const stuck = (delta > 0 && index === last) || (delta < 0 && index === 0)
      if (stuck) {
        acc = 0
        return
      }
      e.preventDefault()
      const now = e.timeStamp
      if (now < until) return
      acc += delta
      if (Math.abs(acc) < WHEEL_THRESHOLD) return
      go(index + Math.sign(acc))
      acc = 0
      until = now + WHEEL_COOLDOWN
    }

    stage.addEventListener("wheel", onWheel, { passive: false })
    return () => stage.removeEventListener("wheel", onWheel)
  }, [go, index, last])

  const advance = React.useCallback(() => {
    go(index === last ? 0 : index + 1)
  }, [go, index, last])

  const active = items[index]
  const clipDriven =
    autoplay && !reduced && Boolean(active && assets(active).video)

  // A slide showing a clip is timed by the clip: a fixed delay either cuts it
  // off or leaves it idling, and the right wait is whatever this particular
  // file is long. Only slides with nothing to time against fall back to the
  // delay.
  React.useEffect(() => {
    if (!autoplay || paused || dragging || items.length < 2) return
    if (clipDriven) return
    const id = window.setTimeout(advance, autoplayDelay)
    return () => window.clearTimeout(id)
  }, [advance, autoplay, autoplayDelay, clipDriven, dragging, items.length, paused])

  /**
   * The backdrop clip reaching its end is the cue to step on. While the strip is
   * paused or being dragged the clip restarts instead, because a non-looping
   * video that has ended fires nothing further — without this the hero would
   * freeze on a last frame for as long as a pointer rested on it.
   */
  const onClipEnd = (e: React.SyntheticEvent<HTMLVideoElement>) => {
    if (!autoplay || paused || dragging) {
      const v = e.currentTarget
      v.currentTime = 0
      void v.play()
      return
    }
    advance()
  }

  if (!active) return null

  const activeAssets = assets(active)

  const lines = active.title.split("\n")

  return (
    <div
      ref={stageRef}
      tabIndex={0}
      role="group"
      aria-roledescription="carousel"
      aria-label="Featured looks"
      onKeyDown={(e) => {
        const keys: Record<string, number> = {
          ArrowLeft: index - 1,
          ArrowRight: index + 1,
          Home: 0,
          End: last,
        }
        if (!(e.key in keys)) return
        e.preventDefault()
        go(keys[e.key]!)
      }}
      onPointerEnter={() => setPaused(true)}
      onPointerLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      className={cn(
        "relative h-full min-h-[24rem] w-full overflow-hidden bg-black text-white select-none",
        "outline-none focus-visible:ring-1 focus-visible:ring-white/40 focus-visible:ring-inset",
        className
      )}
    >
      {/* ── Background: the focused shot, in its own colour ──
          The push-in is deliberately shallow. Whatever it magnifies has to be
          supplied at that multiple, so a deep zoom is paid for in either source
          resolution or visible softness. 1.12 → 1.04 still drifts. */}
      <AnimatePresence initial={false}>
        <motion.div
          key={index}
          className="absolute inset-0"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={swing}
        >
          {/* Withheld until the stage has been measured, exactly as the cards
              are: the orientation decides which cut to request, and painting
              this first would download a full landscape clip on a phone and
              then discard it. */}
          {!box.w ? null : activeAssets.video && !reduced ? (
            // Same src as the focused card, so this is one download serving
            // both. Keyed on the URL so React swaps the element rather than
            // re-pointing a playing decoder at a new file.
            <motion.video
              key={activeAssets.video}
              src={activeAssets.video}
              poster={activeAssets.image}
              autoPlay
              muted
              loop={!autoplay}
              onEnded={onClipEnd}
              playsInline
              preload="auto"
              aria-hidden
              className="pointer-events-none absolute inset-0 h-full w-full object-cover"
              initial={{ scale: 1.12 }}
              animate={{ scale: 1.04 }}
              transition={{ duration: 7, ease: "linear" }}
            />
          ) : (
            <motion.img
              src={activeAssets.image}
              alt=""
              aria-hidden
              draggable={false}
              className="absolute inset-0 h-full w-full object-cover"
              initial={{ scale: reduced ? 1.04 : 1.12 }}
              animate={{ scale: 1.04 }}
              transition={reduced ? { duration: 0 } : { duration: 7, ease: "linear" }}
            />
          )}
        </motion.div>
      </AnimatePresence>

      {/* Legibility, above the swap so it never flickers. Deliberately neutral:
          these are black scrims, which lower brightness without shifting hue, so
          the footage keeps its true colour. Weighted to the top and bottom bands
          where the text actually sits, leaving the middle — the strip and the
          subject — close to untouched. */}
      <div className="absolute inset-0 bg-black/20" />
      <div className="absolute inset-x-0 top-0 h-[42%] bg-gradient-to-b from-black/70 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 h-[38%] bg-gradient-to-t from-black/65 to-transparent" />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-[0.07] mix-blend-overlay"
        style={{ backgroundImage: GRAIN, backgroundSize: "180px 180px" }}
      />

      {/* ── Top bar: a centred cluster, not edge-to-edge ── */}
      <div
        className="absolute inset-x-0 flex items-center justify-center"
        style={{ top: Math.max(16, box.h * 0.029), gap: `${Math.max(20, box.w * 0.06)}px` }}
      >
        {onBack ? (
          <button
            type="button"
            onClick={onBack}
            className="opacity-90 transition-opacity hover:opacity-100"
            style={{ fontSize: label * 1.15 }}
          >
            <span aria-hidden>↖</span> Back
          </button>
        ) : null}
        {brand ? (
          <div
            className="font-semibold tracking-[0.06em]"
            style={{ fontSize: label * 1.35 }}
          >
            {brand}
          </div>
        ) : null}
        {onMenu ? (
          <button
            type="button"
            onClick={onMenu}
            className="opacity-90 transition-opacity hover:opacity-100"
            style={{ fontSize: label * 1.15 }}
          >
            Menu <span aria-hidden>☰</span>
          </button>
        ) : null}
      </div>

      {/* ── Headline block, sitting just above the strip's top edge ── */}
      <div
        className="absolute inset-x-0 top-0 flex flex-col justify-end"
        style={{
          height: `${HEADLINE_H * 100}%`,
          paddingLeft: pad,
          paddingRight: pad,
          paddingBottom: Math.round(box.h * 0.028),
        }}
      >
        <div className="flex w-full flex-wrap items-end gap-x-[6vw] gap-y-2">
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.h2
              key={index}
              className="font-semibold leading-[0.88] tracking-[-0.03em]"
              style={{
                fontSize: Math.max(24, Math.round(box.h * TITLE)),
                textShadow: INK_SHADOW,
              }}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, transition: { duration: 0.18 } }}
            >
              {lines.map((line, i) => (
                // Each line wipes up from behind its own edge. The mask is the
                // reveal, but `leading-[0.88]` makes the line box shorter than
                // the glyphs, so it was also cropping every descender — the y in
                // "Luxury", the g in "Design". Padding drops the mask's lower
                // edge clear of them; the matching negative margin gives the
                // space straight back, so the tight leading is unchanged.
                <span key={i} className="block overflow-hidden pb-[0.18em] -mb-[0.18em]">
                  <motion.span
                    className="block"
                    initial={{ y: "110%" }}
                    animate={{ y: 0 }}
                    transition={
                      reduced
                        ? { duration: 0 }
                        : { duration: 0.62, delay: i * 0.07, ease: [0.22, 1, 0.36, 1] }
                    }
                  >
                    {line}
                  </motion.span>
                </span>
              ))}
            </motion.h2>
          </AnimatePresence>

          {active.credit ? (
            <motion.p
              key={`credit-${index}`}
              className="font-mono uppercase tracking-[0.14em]"
              style={{ fontSize: label, textShadow: INK_SHADOW }}
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.92 }}
              transition={{ duration: 0.5, delay: 0.1 }}
            >
              {active.credit}
            </motion.p>
          ) : null}

          {active.meta?.length ? (
            <div
              className="ml-auto flex items-end"
              style={{ gap: `${Math.max(16, box.w * 0.055)}px` }}
            >
              {active.meta.map((fact, i) => (
                <motion.span
                  key={`${index}-${fact}`}
                  className="font-mono whitespace-nowrap uppercase tracking-[0.14em]"
                  style={{ fontSize: label, textShadow: INK_SHADOW }}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 0.92, y: 0 }}
                  transition={
                    reduced ? { duration: 0 } : { duration: 0.45, delay: 0.12 + i * 0.06 }
                  }
                >
                  {fact}
                </motion.span>
              ))}
            </div>
          ) : null}
        </div>
      </div>

      {/* ── The strip: one shared top edge, the focused card twice as tall ── */}
      <div
        className="absolute inset-x-0"
        style={{ top: `${STRIP_TOP * 100}%`, height: fullH }}
      >
        <motion.div
          className="flex items-start"
          style={{ gap, x, cursor: dragging ? "grabbing" : "grab" }}
          drag="x"
          dragMomentum={false}
          dragElastic={0.08}
          dragConstraints={{ left: xFor(last), right: xFor(0) }}
          onDragStart={() => setDragging(true)}
          onDragEnd={(_, info) => {
            setDragging(false)
            // Land on whatever card the release sits nearest, nudged by throw
            // velocity so a flick clears more than one card.
            const thrown = x.get() + info.velocity.x * 0.12
            go(Math.round((box.w / 2 - thrown - cardW / 2) / step))
          }}
        >
          {(box.w ? items : []).map((item, i) => (
            <motion.button
              key={item.id ?? i}
              type="button"
              aria-label={item.title.replace(/\n/g, " ")}
              aria-current={i === index}
              onClick={() => go(i)}
              className="relative shrink-0 overflow-hidden rounded-none bg-white/5"
              style={{ width: cardW }}
              animate={{ height: i === index ? fullH : halfH }}
              transition={spring}
            >
              {/* The focused card is exactly 3:4, so object-position does
                  nothing to it - it only picks which band of the portrait the
                  half-height neighbours keep. Anchored just above centre so a
                  clipped card still shows a face, not a forehead. */}
              <img
                src={assets(item).image}
                alt=""
                draggable={false}
                className="h-full w-full object-cover"
                style={{ objectPosition: "50% 26%" }}
              />
              {/* Mounted only while focused: that is what keeps six clips from
                  decoding at once, and unmounting on blur frees the decoder and
                  cancels any in-flight download. The poster underneath means the
                  swap never flashes. Skipped entirely under reduced motion. */}
              {assets(item).video && i === index && !reduced ? (
                <video
                  key={assets(item).video}
                  src={assets(item).video}
                  poster={assets(item).image}
                  autoPlay
                  muted
                  loop
                  playsInline
                  preload="auto"
                  aria-hidden
                  className="pointer-events-none absolute inset-0 h-full w-full object-cover"
                  style={{ objectPosition: "50% 26%" }}
                />
              ) : null}
              {/* Unfocused cards sit back a touch without going grey. */}
              <motion.span
                aria-hidden
                className="absolute inset-0 bg-black"
                animate={{ opacity: i === index ? 0 : 0.12 }}
                transition={spring}
              />
            </motion.button>
          ))}
        </motion.div>
      </div>

      {/* ── Position rail ── */}
      <div
        className="absolute"
        style={{ left: pad, bottom: Math.max(14, box.h * 0.022), width: box.w * RAIL }}
      >
        <div
          className="flex justify-between font-mono tabular-nums opacity-90"
          style={{ fontSize: label, textShadow: INK_SHADOW }}
        >
          <span>{String(index + 1).padStart(2, "0")}</span>
          <span>{String(items.length).padStart(2, "0")}</span>
        </div>
        <div className="relative mt-2 h-px w-full bg-white/25">
          <motion.div
            className="absolute inset-y-0 bg-white"
            style={{ width: `${100 / items.length}%` }}
            animate={{ left: `${(index / items.length) * 100}%` }}
            transition={spring}
          />
        </div>
      </div>
    </div>
  )
}
