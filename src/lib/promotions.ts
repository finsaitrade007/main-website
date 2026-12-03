/**
 * Time-boxed promotional banners for the homepage hero slider.
 *
 * Each promo shows only between `startsAt` and `endsAt` (inclusive start,
 * exclusive end). The check runs on the server at render time (the homepage
 * revalidates every 60s) and again in the browser, so a banner appears and
 * disappears on schedule without a redeploy.
 *
 * Times carry an explicit offset. +05:30 is India Standard Time.
 */
export type HeroPromo = {
  id: string;
  image: string;
  /** Intrinsic size of `image`, used for its aspect ratio. */
  width: number;
  height: number;
  alt: string;
  href: string;
  ctaLabel: string;
  /** Small print shown under the button on phones. */
  terms: string;
  /** ISO 8601 with offset. Shown from this moment. */
  startsAt: string;
  /** ISO 8601 with offset. Hidden from this moment. */
  endsAt: string;
};

export const HERO_PROMOS: HeroPromo[] = [
  // Removed from the site on request (3 Dec 2026). Uncomment to bring it back.
  // {
  //   id: "new-year-trading-boost-2026",
  //   image: "/promotions/new-year-trading-boost-25-bonus.jpg",
  //   width: 1774,
  //   height: 887,
  //   alt: "New Year Trading Boost, 3 Dec 2026 to 1 Jan 2027: 25% bonus on your first deposit, up to $5,000, on the Smart Choice account. T&C apply.",
  //   href: "https://fx.finsaitrade.com/auth/register",
  //   ctaLabel: "Claim 25% Bonus",
  //   terms: "Smart Choice account only. *T&C apply.",
  //   startsAt: "2026-12-03T00:00:00+05:30",
  //   // Last moment shown: 1 Jan 2027, 11:59:59 PM IST.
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
