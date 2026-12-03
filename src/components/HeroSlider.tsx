"use client";

import Image from "next/image";
import {
  Children,
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { isPromoLive, type HeroPromo } from "@/lib/promotions";

const AUTOPLAY_MS = 7000;
const SWIPE_PX = 50;

type Props = {
  /** Promos that are live now or still to come; the browser re-checks their dates. */
  promos: HeroPromo[];
  /** Ids the server considered live at render time (keeps hydration in step). */
  initialLiveIds: string[];
  /** The regular hero. Always the last slide, and shown alone when no promo is live. */
  children: ReactNode;
};

function liveIdsAt(promos: HeroPromo[], now: number): string[] {
  return promos.filter((p) => isPromoLive(p, now)).map((p) => p.id);
}

function Chevron({ dir }: { dir: "left" | "right" }) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d={dir === "left" ? "M15 5l-7 7 7 7" : "M9 5l7 7-7 7"}
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function PromoSlide({ promo, priority }: { promo: HeroPromo; priority: boolean }) {
  return (
    <a href={promo.href} className="hero-promo" draggable={false}>
      {/* Blurred copy fills whatever the banner's 2:1 frame leaves uncovered. */}
      <Image
        src={promo.image}
        alt=""
        aria-hidden="true"
        fill
        sizes="100vw"
        className="hero-promo__fill"
        priority={priority}
      />
      <span className="hero-promo__frame">
        <Image
          src={promo.image}
          alt={promo.alt}
          fill
          sizes="100vw"
          quality={100}
          className="hero-promo__img"
          priority={priority}
          draggable={false}
        />
      </span>
      {/* Phones only: the banner has no button, and its small print is small there. */}
      <span className="hero-promo__mobile">
        <span className="hero-promo__cta">{promo.ctaLabel}</span>
        <span className="hero-promo__terms">{promo.terms}</span>
      </span>
    </a>
  );
}

export default function HeroSlider({ promos, initialLiveIds, children }: Props) {
  const [liveIds, setLiveIds] = useState<string[]>(initialLiveIds);
  const [index, setIndex] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [userPaused, setUserPaused] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const pointer = useRef<{ x: number; y: number } | null>(null);
  const swiped = useRef(false);

  const live = promos.filter((p) => liveIds.includes(p.id));
  const count = live.length + 1;
  const current = Math.min(index, count - 1);

  // Re-check the schedule in the browser: a cached page must never show a
  // finished campaign, and an open tab switches over on the minute.
  useEffect(() => {
    const check = () => {
      const ids = liveIdsAt(promos, Date.now());
      setLiveIds((prev) => (prev.join("|") === ids.join("|") ? prev : ids));
    };
    check();
    const t = window.setInterval(check, 30_000);
    return () => window.clearInterval(t);
  }, [promos]);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onMq = () => setReducedMotion(mq.matches);
    const onVis = () => setHidden(document.hidden);
    onMq();
    onVis();
    mq.addEventListener("change", onMq);
    document.addEventListener("visibilitychange", onVis);
    return () => {
      mq.removeEventListener("change", onMq);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);

  const go = useCallback(
    (i: number) => setIndex(((i % count) + count) % count),
    [count],
  );

  const paused = userPaused || hovered || focused || hidden || reducedMotion;

  useEffect(() => {
    if (count < 2 || paused) return;
    const t = window.setTimeout(() => go(current + 1), AUTOPLAY_MS);
    return () => window.clearTimeout(t);
  }, [count, current, paused, go]);

  if (live.length === 0) return <>{children}</>;

  const slides: ReactNode[] = [
    ...live.map((p, i) => <PromoSlide key={p.id} promo={p} priority={i === 0} />),
    ...Children.toArray(children),
  ];

  return (
    <section
      className="hero-slider"
      aria-roledescription="carousel"
      aria-label="Featured"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setFocused(false);
      }}
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft") go(current - 1);
        if (e.key === "ArrowRight") go(current + 1);
      }}
    >
      <div
        className="hero-slider__viewport"
        onPointerDown={(e) => {
          pointer.current = { x: e.clientX, y: e.clientY };
          swiped.current = false;
        }}
        onPointerUp={(e) => {
          const start = pointer.current;
          pointer.current = null;
          if (!start) return;
          const dx = e.clientX - start.x;
          const dy = e.clientY - start.y;
          if (Math.abs(dx) > SWIPE_PX && Math.abs(dx) > Math.abs(dy)) {
            swiped.current = true;
            go(current + (dx < 0 ? 1 : -1));
          }
        }}
        onPointerCancel={() => {
          pointer.current = null;
        }}
        onClickCapture={(e) => {
          // A swipe that ends on the banner must not also open its link.
          if (swiped.current) {
            e.preventDefault();
            e.stopPropagation();
            swiped.current = false;
          }
        }}
      >
        <div
          className="hero-slider__track"
          style={{ transform: `translateX(-${current * 100}%)` }}
        >
          {slides.map((slide, i) => (
            <div
              key={i}
              className="hero-slider__slide"
              role="group"
              aria-roledescription="slide"
              aria-label={`${i + 1} of ${count}`}
              aria-hidden={i !== current}
              inert={i !== current}
            >
              {slide}
            </div>
          ))}
        </div>
      </div>

      <button
        type="button"
        className="hero-slider__arrow hero-slider__arrow--prev"
        aria-label="Previous slide"
        onClick={() => go(current - 1)}
      >
        <Chevron dir="left" />
      </button>
      <button
        type="button"
        className="hero-slider__arrow hero-slider__arrow--next"
        aria-label="Next slide"
        onClick={() => go(current + 1)}
      >
        <Chevron dir="right" />
      </button>

      <div className="hero-slider__controls">
        {slides.map((_, i) => (
          <button
            key={i}
            type="button"
            className="hero-slider__dot"
            aria-label={`Go to slide ${i + 1}`}
            aria-current={i === current ? "true" : undefined}
            onClick={() => go(i)}
          />
        ))}
        <button
          type="button"
          className="hero-slider__pause"
          aria-label={userPaused ? "Play slideshow" : "Pause slideshow"}
          onClick={() => setUserPaused((v) => !v)}
        >
          {userPaused ? (
            <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true">
              <path d="M2 1l7 4-7 4z" fill="currentColor" />
            </svg>
          ) : (
            <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true">
              <path d="M2 1h2v8H2zM6 1h2v8H6z" fill="currentColor" />
            </svg>
          )}
        </button>
      </div>
    </section>
  );
}
