import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SiteFooterV2 } from "@/components/site/site-footer";
import { SiteNav } from "@/components/site/site-nav";
import { SiteShell } from "@/components/site/site-shell";
import { SolutionDetailView } from "@/components/site/solution-detail-view";
import {
  pickLocalized,
  pickLocalizedCopy,
  type Lang,
} from "@/lib/content/localize";
import { publicIndustries } from "@/lib/content/seed-entities";
import { getContent } from "@/lib/content/store";
import type { SiteIndustry } from "@/lib/content/types";
import {
  buildBreadcrumbJsonLd,
  buildPageMetadata,
  buildSolutionServiceJsonLd,
  serializeJsonLd,
} from "@/lib/seo";

export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ lang?: string | string[] }>;
};

function resolveLang(raw: string | string[] | undefined): Lang {
  const val = Array.isArray(raw) ? raw[0] : raw;
  return val === "en" ? "en" : "vi";
}

export async function generateMetadata({
  params,
  searchParams,
}: PageProps): Promise<Metadata> {
  const [{ slug }, sp, content] = await Promise.all([
    params,
    searchParams,
    getContent(),
  ]);
  const lang = resolveLang(sp.lang);
  const solution = content.solutions.find((s) => s.id === slug);

  if (!solution) {
    return {
      title: lang === "en" ? "Solution Not Found" : "Không tìm thấy giải pháp",
      robots: { index: false, follow: false },
    };
  }

  const title = pickLocalized(solution, lang);
  const description = pickLocalizedCopy(solution, lang);

  return buildPageMetadata({
    title,
    description,
    path: `/giai-phap/${solution.id}`,
    image: solution.image,
    imageAlt: solution.imageAlt || title,
    lang,
  });
}

export default async function SolutionDetailPage({
  params,
  searchParams,
}: PageProps) {
  const [{ slug }, sp, content] = await Promise.all([
    params,
    searchParams,
    getContent(),
  ]);
  const lang = resolveLang(sp.lang);
  const solution = content.solutions.find((s) => s.id === slug);

  if (!solution) {
    notFound();
  }

  const relatedProjects = content.projects.filter(
    (p) => p.solutionIds?.includes(solution.id) || p.category === solution.id,
  );

  // Capabilities: use explicitly linked capabilities if present, otherwise core chain.
  const linkedCaps = (solution.capabilityIds ?? [])
    .map((id) => content.capabilities.find((c) => c.id === id))
    .filter((c): c is NonNullable<typeof c> => Boolean(c));
  const capabilities = linkedCaps.length ? linkedCaps : content.capabilities;

  // Industries: combine explicitly linked industries + industries from related projects.
  const industryIds = new Set<string>(solution.industryIds ?? []);
  for (const proj of relatedProjects) {
    for (const id of proj.industryIds ?? []) {
      industryIds.add(id);
    }
  }
  const availableIndustries = publicIndustries(content.industries);
  const relatedIndustries: SiteIndustry[] = availableIndustries.filter((ind) =>
    industryIds.has(ind.id),
  );

  const otherSolutions = content.solutions
    .filter((s) => s.id !== solution.id)
    .slice(0, 4);

  const title = pickLocalized(solution, lang);
  const serviceJsonLd = buildSolutionServiceJsonLd(solution, content, lang);
  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: lang === "en" ? "Home" : "Trang chủ", path: "/" },
    { name: lang === "en" ? "Solutions" : "Giải pháp", path: "/#giai-phap" },
    { name: title, path: `/giai-phap/${solution.id}` },
  ]);

  return (
    <SiteShell initialLang={lang}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(serviceJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbJsonLd) }}
      />
      <SiteNav />
      <SolutionDetailView
        solution={solution}
        capabilities={capabilities}
        industries={relatedIndustries}
        relatedProjects={relatedProjects}
        otherSolutions={otherSolutions}
        contact={content.contact}
      />
      <SiteFooterV2 contact={content.contact} legal={content.legal} />
    </SiteShell>
  );
}
