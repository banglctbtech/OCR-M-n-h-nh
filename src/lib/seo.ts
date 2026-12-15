import type { Metadata } from "next";
import {
  pickLocalized,
  pickLocalizedCopy,
  pickLocalizedName,
  type Lang,
} from "@/lib/content/localize";
import type {
  SiteContent,
  SiteProject,
  SiteSolution,
} from "@/lib/content/types";
import { isSafeHref } from "@/lib/safe-url";
import { pillarForSolutionId } from "@/lib/solutions-pillars";

const DEFAULT_SITE_URL = "https://tbtechgroup.com";

export const SITE_BRAND_NAME = "TBTech — Công ty TNHH Thạch Bích";
export const SITE_BRAND_SHORT = "TBTech";

export function getSiteUrl(): string {
  const raw = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (raw) {
    try {
      const parsed = new URL(raw);
      if (parsed.protocol === "http:" || parsed.protocol === "https:") {
        return parsed.origin + parsed.pathname.replace(/\/+$/, "");
      }
    } catch {
      /* fall through to default */
    }
  }
  return DEFAULT_SITE_URL;
}

export function canonicalUrl(pathname = "/"): string {
  const base = getSiteUrl().replace(/\/+$/, "");
  if (!pathname || pathname === "/") return `${base}/`;
  const normalized = pathname.startsWith("/") ? pathname : `/${pathname}`;
  return `${base}${normalized}`;
}

export function absoluteMediaUrl(src?: string | null): string {
  const base = getSiteUrl().replace(/\/+$/, "");
  const trimmed = src?.trim() ?? "";
  if (!trimmed) return `${base}/opengraph-image`;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (trimmed.startsWith("/")) return `${base}${trimmed}`;
  return `${base}/${trimmed}`;
}

/** Escape `<` so JSON-LD embedded inside `<script>` cannot break out. */
export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

export function isValidExternalHttpUrl(raw?: string | null): boolean {
  if (!raw?.trim()) return false;
  const trimmed = raw.trim();
  return isSafeHref(trimmed) && /^https?:\/\//i.test(trimmed);
}

const PILLAR_SERVICE_TYPE: Record<string, { vi: string; en: string }> = {
  machinery: {
    vi: "Máy tự động chuyên dụng & gia công chính xác",
    en: "Custom Automation Machinery & Precision Machining",
  },
  robotics: {
    vi: "Robot công nghiệp & cell lắp ráp tự động",
    en: "Industrial Robotics & Automated Assembly Cells",
  },
  conveyor: {
    vi: "Hệ thống băng tải & xử lý vật liệu",
    en: "Conveyor & Material Handling Systems",
  },
  integration: {
    vi: "Tích hợp hệ thống tự động hóa công nghiệp",
    en: "Industrial Automation System Integration",
  },
};

export function buildOrganizationJsonLd(content: SiteContent) {
  const siteUrl = getSiteUrl();
  const companyName =
    content.legal?.companyName?.trim() || "Công ty TNHH Thạch Bích (TBTech)";
  const sameAs: string[] = [];
  if (isValidExternalHttpUrl(content.contact.zaloUrl)) {
    sameAs.push(content.contact.zaloUrl.trim());
  }

  const org: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: companyName,
    alternateName: "TBTech",
    url: `${siteUrl}/`,
    logo: absoluteMediaUrl("/images/brand/tbtech-badge.png"),
    description:
      content.about.body?.trim() ||
      "Công ty TNHH Thạch Bích (TBTech) cung cấp giải pháp tự động hóa nhà xưởng, cơ khí chính xác, jig, băng tải, AGV/AMR và tích hợp hệ thống tại Việt Nam.",
    email: content.contact.email,
    telephone: content.contact.phoneTel,
    address: {
      "@type": "PostalAddress",
      streetAddress: content.contact.address,
      addressLocality: "Hà Nội",
      addressCountry: "VN",
    },
    contactPoint: [
      {
        "@type": "ContactPoint",
        telephone: content.contact.phoneTel,
        email: content.contact.email,
        contactType: "sales",
        areaServed: "VN",
        availableLanguage: ["Vietnamese", "English"],
      },
    ],
  };

  if (sameAs.length > 0) {
    org.sameAs = sameAs;
  }

  // Only include real tax ID when filled in CMS — never fabricate.
  const taxCode = content.legal?.taxCode?.trim();
  if (taxCode) {
    org.taxID = taxCode;
  }

  return org;
}

export function buildBreadcrumbJsonLd(
  items: Array<{ name: string; path: string }>,
) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: item.name,
      item: canonicalUrl(item.path),
    })),
  };
}

export function buildSolutionServiceJsonLd(
  solution: SiteSolution,
  content: SiteContent,
  lang: Lang,
) {
  const companyName =
    content.legal?.companyName?.trim() || "Công ty TNHH Thạch Bích (TBTech)";
  const pillarId = pillarForSolutionId(solution.id, solution.pillarId);
  const serviceType =
    PILLAR_SERVICE_TYPE[pillarId]?.[lang] ?? PILLAR_SERVICE_TYPE.machinery[lang];
  const name = pickLocalized(solution, lang);
  const alternateName =
    lang === "en" ? solution.titleVi : solution.titleEn || undefined;

  return {
    "@context": "https://schema.org",
    "@type": "Service",
    name,
    ...(alternateName && alternateName !== name ? { alternateName } : {}),
    description: pickLocalizedCopy(solution, lang),
    serviceType,
    url: canonicalUrl(`/giai-phap/${solution.id}`),
    image: absoluteMediaUrl(solution.image),
    areaServed: {
      "@type": "Country",
      name: "Vietnam",
    },
    provider: {
      "@type": "Organization",
      name: companyName,
      url: canonicalUrl("/"),
    },
  };
}

export function buildProjectCreativeWorkJsonLd(
  project: SiteProject,
  content: SiteContent,
  lang: Lang,
) {
  const companyName =
    content.legal?.companyName?.trim() || "Công ty TNHH Thạch Bích (TBTech)";
  const name = pickLocalizedName(project, lang);
  const solutionLabels = (
    project.solutionIds?.length
      ? project.solutionIds
      : project.category
        ? [project.category]
        : []
  )
    .map((id) => content.solutions.find((s) => s.id === id))
    .filter((s): s is SiteSolution => Boolean(s))
    .map((s) => pickLocalized(s, lang));

  const industryLabels = (project.industryIds ?? [])
    .map((id) => content.industries.find((i) => i.id === id))
    .filter(Boolean)
    .map((i) => pickLocalized(i!, lang));

  const keywords = [...solutionLabels, ...industryLabels].filter(Boolean);

  return {
    "@context": "https://schema.org",
    "@type": "CreativeWork",
    name,
    description: project.detail || project.outcome,
    url: canonicalUrl(`/du-an/${project.id}`),
    image: absoluteMediaUrl(project.image),
    inLanguage: lang === "en" ? "en" : "vi",
    creator: {
      "@type": "Organization",
      name: companyName,
      url: canonicalUrl("/"),
    },
    ...(keywords.length > 0 ? { keywords: keywords.join(", ") } : {}),
  };
}

export function buildPageMetadata(opts: {
  title: string;
  description: string;
  path: string;
  image?: string;
  imageAlt?: string;
  lang?: Lang;
}): Metadata {
  const url = canonicalUrl(opts.path);
  const ogImage = absoluteMediaUrl(opts.image);
  const locale = opts.lang === "en" ? "en_US" : "vi_VN";

  return {
    title: opts.title,
    description: opts.description,
    alternates: {
      canonical: url,
    },
    openGraph: {
      type: "website",
      url,
      siteName: SITE_BRAND_NAME,
      locale,
      title: opts.title,
      description: opts.description,
      images: [
        {
          url: ogImage,
          alt: opts.imageAlt || opts.title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: opts.title,
      description: opts.description,
      images: [ogImage],
    },
  };
}
