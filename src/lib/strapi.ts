/**
 * Typed Strapi v5 client for the Finsai marketing site.
 *
 * Strapi v5 returns { data: T | T[], meta: {...} }; we unwrap and return data.
 * Server-side only — do not import from client components.
 */

import type { FaqSection } from "@/lib/faq-fallbacks";

export type { FaqSection };

/** Public Strapi URL — used for media in the browser (NEXT_PUBLIC_*). */
export const STRAPI_URL =
  process.env.NEXT_PUBLIC_STRAPI_URL?.replace(/\/$/, "") ??
  "http://localhost:1337";

/**
 * Server-side fetch URL. On EC2, set STRAPI_INTERNAL_URL=http://127.0.0.1:1337
 * so Next.js talks to Strapi locally instead of via the instance public IP.
 * STRAPI_URL env is read at request time so Railway can set it without rebuilding.
 */
const STRAPI_FETCH_URL =
  process.env.STRAPI_INTERNAL_URL?.replace(/\/$/, "") ??
  process.env.STRAPI_URL?.replace(/\/$/, "") ??
  STRAPI_URL;

const STRAPI_TOKEN = process.env.STRAPI_API_TOKEN;
const STRAPI_FETCH_TIMEOUT_MS = Number(
  process.env.STRAPI_FETCH_TIMEOUT_MS ?? "15000",
);

type FetchOptions = {
  /** ISR window in seconds. Default 60. Set to 0 to disable caching. */
  revalidate?: number;
  /** Optional cache tags for `revalidateTag(...)`. */
  tags?: string[];
};

/** Old portal URLs (fx.finsaitrade.com, gone) to the new portal's pages. */
export function rewritePortalLinks(text: string): string {
  return text
    .replace(/https?:\/\/fx\.finsaitrade\.com\/auth\/register/g, "https://portal.finsaitrade.com/register")
    .replace(/https?:\/\/fx\.finsaitrade\.com\/auth\/login/g, "https://portal.finsaitrade.com/login")
    .replace(/https?:\/\/fx\.finsaitrade\.com\/?/g, "https://portal.finsaitrade.com/");
}

export async function strapiFetch<T>(
  path: string,
  opts: FetchOptions = {},
): Promise<T | null> {
  return _strapiFetchReal<T>(path, opts);
}

export async function _strapiFetchReal<T>(
  path: string,
  { revalidate = 60, tags }: FetchOptions = {},
): Promise<T | null> {
  const url = `${STRAPI_FETCH_URL}/api/${path.replace(/^\//, "")}`;
  const configured = Number(process.env.STRAPI_REVALIDATE_SECONDS);
  const prodRevalidate = Number.isFinite(configured) ? configured : revalidate;
  const cacheSeconds =
    process.env.NODE_ENV === "development" ? 0 : prodRevalidate;
  try {
    const controller = new AbortController();
    const timer = setTimeout(
      () => controller.abort(),
      STRAPI_FETCH_TIMEOUT_MS,
    );
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        "Content-Type": "application/json",
        ...(STRAPI_TOKEN ? { Authorization: `Bearer ${STRAPI_TOKEN}` } : {}),
      },
      next: {
        revalidate: cacheSeconds === 0 ? 0 : cacheSeconds,
        ...(tags ? { tags } : {}),
      },
    });
    clearTimeout(timer);
    if (!res.ok) {
      console.warn(`[strapi] ${res.status} ${res.statusText} on ${url}`);
      return null;
    }
    // The client portal moved from fx.finsaitrade.com to portal.finsaitrade.com
    // (24 Dec 2026), and CMS entries still hold the old links: rewrite them here.
    const json = JSON.parse(rewritePortalLinks(await res.text())) as { data: T };
    return json?.data ?? null;
  } catch (err) {
    console.warn(`[strapi] fetch failed for ${url}:`, err);
    return null;
  }
}


// ─── Existing domain types ───────────────────────────────────────────

export type StrapiFeature = {
  id: number;
  label: string;
  value: string;
};

export type StrapiAccountTier = {
  id: number;
  documentId: string;
  name: string;
  price: string;
  unit: string;
  featured: boolean;
  order: number;
  ctaLabel: string;
  ctaHref: string;
  features: StrapiFeature[];
};

export type StrapiFaq = {
  id: number;
  documentId: string;
  question: string;
  answer: string;
  section: FaqSection;
  order: number;
};

// ─── New domain types ────────────────────────────────────────────────

export type StrapiTagline = { id: number; label: string };
export type StrapiFeatureItem = {
  id: number;
  iconKey:
    | "transparency"
    | "assets"
    | "leverage"
    | "deposits"
    | "learning"
    | "social";
  title: string;
};

export type StrapiHomepage = {
  id: number;
  documentId: string;

  heroTitle: string;
  heroSubtitle: string;
  heroTaglines: StrapiTagline[];
  heroCtaPrimaryLabel: string;
  heroCtaPrimaryHref: string;
  heroCtaSecondaryLabel: string;
  heroCtaSecondaryHref: string;

  featuresBadge: string;
  featuresTitle: string;
  featuresDescription: string;
  featureItems: StrapiFeatureItem[];

  marketsBadge: string;
  marketsTitlePrefix: string;
  marketsTitleAccent: string;
  marketsDescription: string;

  platformsBadge: string;
  platformsTitle: string;
  platformsDescription: string;

  accountsBadge: string;
  accountsTitle: string;
  accountsDescription: string;

  stepsBadge: string;
  stepsTitle: string;

  awardsBadge: string;
  awardsTitle: string;
  awardsDescription: string;

  testimonialsBadge: string;
  testimonialsTitle: string;

  ctaBadge: string;
  ctaTitle: string;
  ctaDescription: string;
  ctaFooterText: string;
  ctaButton1Label: string;
  ctaButton1Href: string;
  ctaButton2Label: string;
  ctaButton2Href: string;
  ctaButton3Label: string;
  ctaButton3Href: string;

  seo?: StrapiSeo;
};

export type StrapiMarket = {
  id: number;
  documentId: string;
  slug: string;
  name: string;
  description: string;
  localImage?: string;
  order: number;
};

export type StrapiPlatform = {
  id: number;
  documentId: string;
  title: string;
  description: string;
  size: "small" | "large";
  row: number;
  order: number;
  localMockupImage?: string;
  localIconImage?: string;
};

export type StrapiStep = {
  id: number;
  documentId: string;
  number: number;
  title: string;
  description: string;
  order: number;
};

export type StrapiAward = {
  id: number;
  documentId: string;
  title: string;
  order: number;
};

export type StrapiTestimonial = {
  id: number;
  documentId: string;
  name: string;
  role: string;
  initials: string;
  quote: string;
  localAvatar?: string;
  order: number;
};

// ─── SEO types ───────────────────────────────────────────────────────

export type StrapiMetaSocial = {
  id: number;
  socialNetwork: "Facebook" | "Twitter" | "LinkedIn";
  title: string;
  description: string;
};

export type StrapiSeo = {
  id: number;
  metaTitle: string;
  metaDescription: string;
  keywords?: string | null;
  metaRobots?: string | null;
  canonicalURL?: string | null;
  metaViewport?: string | null;
  structuredData?: Record<string, unknown> | null;
  metaSocial?: StrapiMetaSocial[];
};

// ─── Shared reusable component types ─────────────────────────────────

export type StrapiPoint = { id: number; title: string; description: string };
export type StrapiStat = { id: number; value: string; label: string };
export type StrapiIconFeature = {
  id: number;
  title: string;
  description?: string | null;
  iconKey?: string | null;
};
export type StrapiBulletPoint = { id: number; key: string; value: string };
export type StrapiBenefitCard = {
  id: number;
  title: string;
  description?: string | null;
  footer?: string | null;
  iconKey?: string | null;
  bullets?: StrapiBulletPoint[];
};
export type StrapiImageCard = {
  id: number;
  title: string;
  description?: string | null;
  href?: string | null;
};
export type StrapiPaymentMethod = {
  id: number;
  name: string;
  description?: string | null;
  fee?: string | null;
  processingTime?: string | null;
};

// ─── New page single-type domain types ───────────────────────────────

export type StrapiAboutPage = {
  id: number;
  documentId: string;

  heroBadge: string;
  heroTitle: string;
  heroDescription: string;
  heroPrimaryCtaLabel: string;
  heroPrimaryCtaHref: string;
  heroSecondaryCtaLabel: string;
  heroSecondaryCtaHref: string;

  recognitionTitlePrefix: string;
  recognitionTitleAccent: string;
  recognitionDescription: string;
  recognitionStatPrimaryValue: string;
  recognitionStatPrimaryLabel: string;

  builtBadge: string;
  builtTitle: string;
  builtDescription: string;
  builtPoints: StrapiPoint[];

  growthBadge: string;
  growthTitle: string;
  growthFeatures: StrapiPoint[];
  growthCtaLabel: string;
  growthCtaHref: string;
  growthStats: StrapiStat[];

  ctaTitle: string;
  ctaDescription: string;
  ctaPrimaryLabel: string;
  ctaPrimaryHref: string;

  seo?: StrapiSeo;
};

export type StrapiCareersPage = {
  id: number;
  documentId: string;

  heroBadge: string;
  heroTitle: string;
  heroDescription: string;
  heroSecondaryCtaLabel: string;
  heroSecondaryCtaHref: string;

  workspaceTitle: string;
  workspaceDescription: string;
  workspaceBenefits: StrapiPoint[];

  formTitle: string;
  formSubmitLabel: string;
  formTermsText: string;

  seo?: StrapiSeo;
};

export type StrapiRewardsPage = {
  id: number;
  documentId: string;

  heroBadge: string;
  heroTitle: string;
  heroDescription: string;
  heroPrimaryCtaLabel: string;
  heroPrimaryCtaHref: string;
  heroSecondaryCtaLabel: string;
  heroSecondaryCtaHref: string;

  promotionsTitle: string;
  promotionsDescription: string;
  promotionsCtaLabel: string;
  promotionsCtaHref: string;
  promotionCards: StrapiIconFeature[];

  loyaltyTitle: string;
  loyaltyDescription: string;
  loyaltyCtaLabel: string;
  loyaltyCtaHref: string;
  loyaltyTiers: StrapiIconFeature[];
  loyaltyPerks: StrapiTagline[];

  ibTitle: string;
  ibDescription: string;
  ibCtaLabel: string;
  ibCtaHref: string;
  ibFeatures: StrapiIconFeature[];
  ibStats: StrapiStat[];

  ctaTitle: string;
  ctaDescription: string;
  ctaPrimaryLabel: string;
  ctaPrimaryHref: string;
};

export type StrapiAccountsPage = {
  id: number;
  documentId: string;

  heroBadge: string;
  heroTitle: string;
  heroDescription: string;
  heroPrimaryCtaLabel: string;
  heroPrimaryCtaHref: string;
  heroSecondaryCtaLabel: string;
  heroSecondaryCtaHref: string;

  compareTitle: string;
  compareDescription: string;

  whyTitle: string;
  whyDescription: string;
  whyFeatures: StrapiIconFeature[];

  onboardingTitle: string;
  onboardingSteps: StrapiIconFeature[];
  onboardingCtaLabel: string;
  onboardingCtaHref: string;

  seo?: StrapiSeo;
};

export type StrapiPaymentsPage = {
  id: number;
  documentId: string;

  heroBadge: string;
  heroTitle: string;
  heroDescription: string;
  heroPrimaryCtaLabel: string;
  heroPrimaryCtaHref: string;

  methodsTitle: string;
  methodsDescription: string;

  ctaTitle: string;
  ctaDescription: string;
  ctaPrimaryLabel: string;
  ctaPrimaryHref: string;

  seo?: StrapiSeo;
};

export type StrapiPlatformBlock = {
  id: number;
  slug: string;
  title: string;
  subtitle: string;
  description: string;
  features: { id: number; text: string }[];
  imagePath: string;
  imageAlt: string;
  ctaLabel?: string;
  ctaHref?: string;
  showAppStores?: boolean;
  reverse?: boolean;
};

export type StrapiPlatformPage = {
  id: number;
  documentId: string;

  heroBadge: string;
  heroTitle: string;
  heroDescription: string;
  heroPrimaryCtaLabel: string;
  heroPrimaryCtaHref: string;

  platformsBadge: string;
  platformsTitle: string;
  platformsDescription: string;
  platforms: StrapiPlatformBlock[];

  seo?: StrapiSeo;
};

export type StrapiPartnershipsPage = {
  id: number;
  documentId: string;

  heroBadge: string;
  heroTitle: string;
  heroDescription: string;
  heroPrimaryCtaLabel: string;
  heroPrimaryCtaHref: string;

  whyBadge: string;
  whyTitle: string;
  whyDescription: string;
  whyCtaLabel: string;
  whyCtaHref: string;
  whyFeatures: StrapiIconFeature[];

  calculatorBadge: string;
  calculatorTitle: string;
  calculatorDescription: string;

  statsBadge: string;
  statsTitle: string;
  statsDescription: string;
  statsCtaLabel: string;
  statsCtaHref: string;
  stats: StrapiStat[];

  howToBadge: string;
  howToTitle: string;
  howToDescription: string;
  howToSteps: StrapiIconFeature[];

  ctaBadge: string;
  ctaTitle: string;
  ctaDescription: string;
  ctaFooterText: string;
  ctaButton1Label: string;
  ctaButton1Href: string;
  ctaButton2Label: string;
  ctaButton2Href: string;
  ctaButton3Label: string;
  ctaButton3Href: string;

  seo?: StrapiSeo;
};

export type StrapiBlogsPage = {
  id: number;
  documentId: string;

  heroBadge: string;
  heroTitle: string;
  heroDescription: string;
  heroPrimaryCtaLabel: string;
  heroPrimaryCtaHref: string;

  seo?: StrapiSeo;
};

export type StrapiContactusPage = {
  id: number;
  documentId: string;

  heroBadge: string;
  heroTitle: string;
  heroDescription: string;
  heroSecondaryCtaLabel: string;
  heroSecondaryCtaHref: string;

  supportTitle: string;
  supportDescription: string;
  supportBenefits: StrapiPoint[];

  formSubmitLabel: string;
  formTermsText: string;

  seo?: StrapiSeo;
};

export type StrapiSocialTradingPage = {
  id: number;
  documentId: string;

  heroBadge: string;
  heroTitle: string;
  heroDescription: string;
  heroPrimaryCtaLabel: string;
  heroPrimaryCtaHref: string;
  heroSecondaryCtaLabel: string;
  heroSecondaryCtaHref: string;
  heroStats: StrapiStat[];

  seo?: StrapiSeo;
};

export type StrapiGlossaryPage = {
  id: number;
  documentId: string;

  heroBadge: string;
  heroTitle: string;
  heroDescription: string;

  seo?: StrapiSeo;
};

export type StrapiLegalPage = {
  id: number;
  documentId: string;
  pageTitle: string;
  seo?: StrapiSeo;
};

/**
 * Regulations page — 2026 redesign. Superset of StrapiLegalPage: every field
 * beyond `pageTitle`/`seo` is optional so the page still renders from local
 * fallbacks when Strapi is unseeded or unreachable.
 */
export type StrapiRegulationsPage = StrapiLegalPage & {
  heroBadge?: string | null;
  heroTitle?: string | null;
  heroDescription?: string | null;
  heroPrimaryCtaLabel?: string | null;
  heroPrimaryCtaHref?: string | null;
  heroSecondaryCtaLabel?: string | null;
  heroSecondaryCtaHref?: string | null;
  heroChips?: StrapiTagline[];
  heroImage?: string | null;

  commitmentTitle?: string | null;
  commitmentDescription?: string | null;
  commitmentCtaLabel?: string | null;
  commitmentCtaHref?: string | null;

  safeguards?: StrapiIconFeature[];

  pillarsTitle?: string | null;
  pillarsDescription?: string | null;
  pillars?: StrapiIconFeature[];

  ctaTitle?: string | null;
  ctaDescription?: string | null;
  ctaPrimaryLabel?: string | null;
  ctaPrimaryHref?: string | null;
  ctaImage?: string | null;
};

// ─── Domain queries ──────────────────────────────────────────────────

export function getAccountTiers() {
  return strapiFetch<StrapiAccountTier[]>(
    "account-tiers?populate=features&sort=order:asc",
    { tags: ["account-tiers"] },
  );
}

export function getFaqs() {
  return strapiFetch<StrapiFaq[]>("faqs?sort=order:asc", { tags: ["faqs"] });
}

export function getFaqsBySection(section: FaqSection) {
  return strapiFetch<StrapiFaq[]>(
    `faqs?filters[section][$eq]=${section}&sort=order:asc`,
    { tags: ["faqs", `faqs-${section}`] },
  );
}

export function getHomepage() {
  return strapiFetch<StrapiHomepage>(
    "homepage?populate[heroTaglines]=*&populate[featureItems]=*&populate[seo][populate]=*",
    { tags: ["homepage"] },
  );
}

export function getMarkets() {
  return strapiFetch<StrapiMarket[]>("markets?sort=order:asc", {
    tags: ["markets"],
  });
}

export function getPlatforms() {
  return strapiFetch<StrapiPlatform[]>("platforms?sort=order:asc", {
    tags: ["platforms"],
  });
}

export function getSteps() {
  return strapiFetch<StrapiStep[]>("steps?sort=order:asc", {
    tags: ["steps"],
  });
}

export function getAwards() {
  return strapiFetch<StrapiAward[]>("awards?sort=order:asc", {
    tags: ["awards"],
  });
}

export function getTestimonials() {
  return strapiFetch<StrapiTestimonial[]>("testimonials?sort=order:asc", {
    tags: ["testimonials"],
  });
}

// ─── Page single-type queries ────────────────────────────────────────

export function getAboutPage() {
  return strapiFetch<StrapiAboutPage>(
    "about-page?populate[builtPoints]=*&populate[growthFeatures]=*&populate[growthStats]=*&populate[seo][populate]=*",
    { tags: ["about-page"] },
  );
}

export function getCareersPage() {
  return strapiFetch<StrapiCareersPage>(
    "careers-page?populate[workspaceBenefits]=*&populate[seo][populate]=*",
    { tags: ["careers-page"] },
  );
}

export function getAccountsPage() {
  return strapiFetch<StrapiAccountsPage>(
    "accounts-page?populate[whyFeatures]=*&populate[onboardingSteps]=*&populate[seo][populate]=*",
    { tags: ["accounts-page"] },
  );
}

export function getPaymentsPage() {
  return strapiFetch<StrapiPaymentsPage>(
    "payments-page?populate[seo][populate]=*",
    { tags: ["payments-page"] },
  );
}

export function getPlatformPage() {
  return strapiFetch<StrapiPlatformPage>(
    "platform-page?populate[platforms][populate][features]=*&populate[seo][populate]=*",
    { tags: ["platform-page"] },
  );
}

export function getPartnershipsPage() {
  return strapiFetch<StrapiPartnershipsPage>(
    "partnerships-page?populate[whyFeatures]=*&populate[stats]=*&populate[howToSteps]=*&populate[seo][populate]=*",
    { tags: ["partnerships-page"] },
  );
}

export function getBlogsPage() {
  return strapiFetch<StrapiBlogsPage>(
    "blogs-page?populate[seo][populate]=*",
    { tags: ["blogs-page"] },
  );
}

export function getContactusPage() {
  return strapiFetch<StrapiContactusPage>(
    "contactus-page?populate[supportBenefits]=*&populate[seo][populate]=*",
    { tags: ["contactus-page"] },
  );
}

function getLegalPage<T extends StrapiLegalPage>(slug: string) {
  return strapiFetch<T>(`${slug}?populate[seo][populate]=*`, {
    tags: [slug],
  });
}

// ─── SEO-only page single types ──────────────────────────────────────
//
// These content types exist in Strapi and are seeded by `backend/src/index.ts`,
// but had no getter — the pages passed a literal `null` to `cmsPageMetadata`,
// so an editor changing e.g. the /forex meta description saw no effect, ever,
// with no error anywhere. They carry only a `seo` component.

export type StrapiSeoOnlyPage = {
  id: number;
  documentId: string;
  seo?: StrapiSeo;
};

function getSeoOnlyPage(slug: string) {
  return strapiFetch<StrapiSeoOnlyPage>(`${slug}?populate[seo][populate]=*`, {
    tags: [slug],
  });
}

export function getToolsPage() {
  return getSeoOnlyPage("tools-page");
}

export function getMt5Page() {
  return getSeoOnlyPage("mt5-page");
}

/** UID is `wordstock-page` for historical reasons; the route is `/stocks`. */
export function getStocksPage() {
  return getSeoOnlyPage("wordstock-page");
}

export function getMetalsPage() {
  return getSeoOnlyPage("metals-page");
}

export function getCommoditiesPage() {
  return getSeoOnlyPage("commodities-page");
}

export function getEnergiesPage() {
  return getSeoOnlyPage("energies-page");
}

export function getForexPage() {
  return getSeoOnlyPage("forex-page");
}

export function getIndicesPage() {
  return getSeoOnlyPage("indices-page");
}

export function getCryptoPage() {
  return getSeoOnlyPage("crypto-page");
}

/**
 * The `rewards-page` content type only has a `seo` field. `StrapiRewardsPage`
 * describes a much richer shape that was never added to the schema, so
 * populating those component fields would 400. Treated as SEO-only until the
 * schema catches up.
 */
export function getRewardsPage() {
  return getSeoOnlyPage("rewards-page");
}

export function getSocialTradingPage() {
  return strapiFetch<StrapiSocialTradingPage>(
    "social-trading-page?populate[heroStats]=*&populate[seo][populate]=*",
    { tags: ["social-trading-page"] },
  );
}

export function getGlossaryPage() {
  return strapiFetch<StrapiGlossaryPage>(
    "glossary-page?populate[seo][populate]=*",
    { tags: ["glossary-page"] },
  );
}

export function getRegulationsPage() {
  // Not getLegalPage(): the redesigned page carries repeatable components
  // (heroChips / safeguards / pillars) that need explicit population.
  return strapiFetch<StrapiRegulationsPage>(
    "regulations-page?populate[heroChips]=*&populate[safeguards]=*&populate[pillars]=*&populate[seo][populate]=*",
    { tags: ["regulations-page"] },
  );
}

export function getPrivacyPolicyPage() {
  return getLegalPage<StrapiLegalPage>("privacy-policy-page");
}

export function getTermsConditionsPage() {
  return getLegalPage<StrapiLegalPage>("terms-conditions-page");
}

export function getRiskDisclosurePage() {
  return getLegalPage<StrapiLegalPage>("risk-disclosure-page");
}

export function getAmlPolicyPage() {
  return getLegalPage<StrapiLegalPage>("aml-policy-page");
}

export function getRefundPolicyPage() {
  return getLegalPage<StrapiLegalPage>("refund-policy-page");
}

export function getClientAgreementPage() {
  return getLegalPage<StrapiLegalPage>("client-agreement-page");
}

export function getUpfrontDisclosurePage() {
  return getLegalPage<StrapiLegalPage>("upfront-disclosure-page");
}

export function getComplaintsManagementPage() {
  return getLegalPage<StrapiLegalPage>("complaints-management-page");
}

export function getConflictsOfInterestPolicyPage() {
  return getLegalPage<StrapiLegalPage>("conflicts-of-interest-policy-page");
}

// ─── SEO → Next.js Metadata adapter ──────────────────────────────────

import type { Metadata } from "next";

/**
 * Convert a Strapi `shared.seo` payload into the Next.js `Metadata` object.
 * Falls back gracefully when fields are missing so the calling page can pass
 * its own defaults via the second argument.
 */
export function seoToMetadata(
  seo: StrapiSeo | undefined | null,
  fallback: { title: string; description: string; url?: string },
): Metadata {
  const title = seo?.metaTitle?.trim() || fallback.title;
  const description = seo?.metaDescription?.trim() || fallback.description;
  const url = seo?.canonicalURL || fallback.url;
  const robots = seo?.metaRobots?.trim() || "index, follow";
  const keywords =
    typeof seo?.keywords === "string" && seo.keywords.trim().length > 0
      ? seo.keywords
          .split(/[,\n]/)
          .map((k) => k.trim())
          .filter(Boolean)
      : undefined;

  const facebook = seo?.metaSocial?.find(
    (s) => s.socialNetwork === "Facebook",
  );
  const twitter = seo?.metaSocial?.find((s) => s.socialNetwork === "Twitter");

  return {
    // `absolute` is essential: a plain-string title inherits the root layout's
    // title template. The CMS value is already the complete, length-optimised
    // title the SEO team signed off on — appending a brand suffix to it breaks
    // both the character budget and keyword placement.
    title: { absolute: title },
    description,
    keywords,
    robots,
    alternates: url ? { canonical: url } : undefined,
    openGraph: {
      title: facebook?.title ?? title,
      description: facebook?.description ?? description,
      url,
      siteName: "Finsai Trade",
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: twitter?.title ?? title,
      description: twitter?.description ?? description,
    },
  };
}
