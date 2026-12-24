/**
 * Time-boxed promotional slides for the homepage hero slider.
 *
 * Each promo shows only between `startsAt` and `endsAt` (inclusive start,
 * exclusive end). The check runs on the server at render time (the homepage
 * revalidates every 60s) and again in the browser, so a slide appears and
 * disappears on schedule without a redeploy.
 *
 * Times carry an explicit offset. +05:30 is India Standard Time.
 */
type PromoSchedule = {
  id: string;
  /** ISO 8601 with offset. Shown from this moment. */
  startsAt: string;
  /** ISO 8601 with offset. Hidden from this moment. */
  endsAt: string;
};

/** A finished banner image (text baked in), shown whole. */
export type ImagePromo = PromoSchedule & {
  kind: "image";
  image: string;
  /** Intrinsic size of `image`, used for its aspect ratio. */
  width: number;
  height: number;
  alt: string;
  href: string;
  ctaLabel: string;
  /** Small print shown under the button on phones. */
  terms: string;
};

/** A full hero: an animated background with live text and a button on top. */
export type VideoPromo = PromoSchedule & {
  kind: "video";
  /** 16:9 MP4 (H.264, no audio). Plays once each time the slide comes in. */
  video: string;
  /** Lighter encode for phones. */
  videoMobile: string;
  poster: string;
  /** Describes the animation for screen readers. */
  alt: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  ctaLabel: string;
  href: string;
  terms: string;
  /**
   * Phones (≤700px) build the scene from layers instead, so nothing is cropped:
   * a looping background with the offer artwork (transparent PNG) under the text.
   */
  mobile?: {
    background: string;
    backgroundPoster: string;
    figure: string;
    figureWidth: number;
    figureHeight: number;
  };
};

export type HeroPromo = ImagePromo | VideoPromo;

export const HERO_PROMOS: HeroPromo[] = [
  // New Year 100% bonus: sends visitors to the campaign page, lp.finsaitrade.com.
  // Banner built from the LP's own artwork (Santa hat) and tiers (lib/offer.ts there).
  {
    kind: "image",
    id: "new-year-100-bonus-lp",
    image: "/promotions/new-year-100-bonus-hero.jpg",
    width: 2400,
    height: 1200,
    alt: "100% tradable bonus on small deposits, Smart Choice accounts, valid till 1 Jan 2027: 100% up to $500, 50% up to $2,500, 30% up to $10,000, 20% on $50,000 or more. T&C apply.",
    href: "https://lp.finsaitrade.com/?utm_source=finsaitrade.com&utm_medium=website&utm_campaign=new_year_100_hero",
    ctaLabel: "Claim Bonus",
    terms: "Smart Choice accounts only. *T&C apply.",
    startsAt: "2026-12-24T00:00:00+05:30",
    endsAt: "2027-01-02T00:00:00+05:30",
  },
  // New Year Trading Boost: the animated hero from the Finsai.fig design (Version 2).
  {
    kind: "video",
    id: "new-year-trading-boost-2026-hero",
    video: "/promotions/new-year-boost-25-hero.mp4",
    videoMobile: "/promotions/new-year-boost-25-hero-mobile.mp4",
    poster: "/promotions/new-year-boost-25-hero-poster.jpg",
    alt: "25% bonus, up to $5,000: a rising candlestick chart beside a trader sitting on a giant 25% with a gift box.",
    eyebrow: "3 Dec 2026 – 1 Jan 2027",
    title: "New Year Trading Boost",
    subtitle: "On your first deposit",
    ctaLabel: "Smart Choice Account",
    href: "https://fx.finsaitrade.com/auth/register",
    terms: "*T&C apply.",
    // FinsaiUpdated.fig, "Version 3 / Mobile · 390".
    mobile: {
      background: "/promotions/new-year-boost-bg-mobile.mp4",
      backgroundPoster: "/promotions/new-year-boost-bg-mobile-poster.jpg",
      figure: "/promotions/new-year-boost-25-figure.png",
      figureWidth: 1549,
      figureHeight: 1015,
    },
    startsAt: "2026-12-03T00:00:00+05:30",
    // Last moment shown: 1 Jan 2027, 11:59:59 PM IST.
    endsAt: "2027-01-02T00:00:00+05:30",
  },
  // The earlier static banner, removed on request (3 Dec 2026). Kept for reference.
  // {
  //   kind: "image",
  //   id: "new-year-trading-boost-2026",
  //   image: "/promotions/new-year-trading-boost-25-bonus.jpg",
  //   width: 1774,
  //   height: 887,
  //   alt: "New Year Trading Boost, 3 Dec 2026 to 1 Jan 2027: 25% bonus on your first deposit, up to $5,000, on the Smart Choice account. T&C apply.",
  //   href: "https://fx.finsaitrade.com/auth/register",
  //   ctaLabel: "Claim 25% Bonus",
  //   terms: "Smart Choice account only. *T&C apply.",
  //   startsAt: "2026-12-03T00:00:00+05:30",
  //   endsAt: "2027-01-02T00:00:00+05:30",
  // },
];

export function isPromoLive(p: HeroPromo, now: number = Date.now()): boolean {
  return now >= Date.parse(p.startsAt) && now < Date.parse(p.endsAt);
}

/** Promos live at `now`. */
export function livePromos(now: number = Date.now()): HeroPromo[] {
  return HERO_PROMOS.filter((p) => isPromoLive(p, now));
}

/** Promos that are live now or still to come (what the browser needs to keep checking). */
export function upcomingOrLivePromos(now: number = Date.now()): HeroPromo[] {
  return HERO_PROMOS.filter((p) => now < Date.parse(p.endsAt));
}

/** What the hero needs at render time: the promos to keep checking, and which are live. */
export function heroPromoState(now: number = Date.now()) {
  return {
    promos: upcomingOrLivePromos(now),
    initialLiveIds: livePromos(now).map((p) => p.id),
  };
}
