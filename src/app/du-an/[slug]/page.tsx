import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProjectDetailView } from "@/components/site/project-detail-view";
import { SiteFooterV2 } from "@/components/site/site-footer";
import { SiteNav } from "@/components/site/site-nav";
import { SiteShell } from "@/components/site/site-shell";
import { pickLocalizedName, type Lang } from "@/lib/content/localize";
import { publicIndustries } from "@/lib/content/seed-entities";
import { getContent } from "@/lib/content/store";
import type {
  SiteCapability,
  SiteIndustry,
  SiteSolution,
} from "@/lib/content/types";
import {
  buildBreadcrumbJsonLd,
  buildPageMetadata,
  buildProjectCreativeWorkJsonLd,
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
  const project = content.projects.find((p) => p.id === slug);

  if (!project) {
    return {
      title: lang === "en" ? "Project Not Found" : "Không tìm thấy dự án",
      robots: { index: false, follow: false },
    };
  }

  const title = pickLocalizedName(project, lang);
  const description = project.detail || project.outcome;

  return buildPageMetadata({
    title,
    description,
    path: `/du-an/${project.id}`,
    image: project.image,
    imageAlt: project.imageAlt || title,
    lang,
  });
}

export default async function ProjectDetailPage({
  params,
  searchParams,
}: PageProps) {
  const [{ slug }, sp, content] = await Promise.all([
    params,
    searchParams,
    getContent(),
  ]);
  const lang = resolveLang(sp.lang);
  const project = content.projects.find((p) => p.id === slug);

  if (!project) {
    notFound();
  }

  const solIds = project.solutionIds?.length
    ? project.solutionIds
    : project.category
      ? [project.category]
      : [];
  const linkedSolutions: SiteSolution[] = solIds
    .map((id) => content.solutions.find((s) => s.id === id))
    .filter((s): s is SiteSolution => Boolean(s));

  const availableIndustries = publicIndustries(content.industries);
  const linkedIndustries: SiteIndustry[] = (project.industryIds ?? [])
    .map((id) => availableIndustries.find((i) => i.id === id))
    .filter((i): i is SiteIndustry => Boolean(i));

  const capIds = new Set<string>(project.capabilityIds ?? []);
  if (capIds.size === 0) {
    for (const sol of linkedSolutions) {
      for (const cid of sol.capabilityIds ?? []) capIds.add(cid);
    }
  }
  const linkedCapabilities: SiteCapability[] = capIds.size
    ? content.capabilities.filter((c) => capIds.has(c.id))
    : [];

  const relatedProjects = content.projects
    .filter((other) => other.id !== project.id)
    .sort((a, b) => {
      const aMatch =
        (a.solutionIds ?? [a.category]).some((id) => solIds.includes(id))
          ? 1
          : 0;
      const bMatch =
        (b.solutionIds ?? [b.category]).some((id) => solIds.includes(id))
          ? 1
          : 0;
      return bMatch - aMatch;
    })
    .slice(0, 3);

  const name = pickLocalizedName(project, lang);
  const projectJsonLd = buildProjectCreativeWorkJsonLd(project, content, lang);
  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: lang === "en" ? "Home" : "Trang chủ", path: "/" },
    { name: lang === "en" ? "Projects" : "Dự án", path: "/#du-an" },
    { name, path: `/du-an/${project.id}` },
  ]);

  return (
    <SiteShell initialLang={lang}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(projectJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbJsonLd) }}
      />
      <SiteNav />
      <ProjectDetailView
        project={project}
        linkedSolutions={linkedSolutions}
        linkedIndustries={linkedIndustries}
        linkedCapabilities={linkedCapabilities}
        relatedProjects={relatedProjects}
        contact={content.contact}
      />
      <SiteFooterV2 contact={content.contact} legal={content.legal} />
    </SiteShell>
  );
}
