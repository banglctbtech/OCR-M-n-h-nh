import type { MetadataRoute } from "next";
import { buildDefaultContent } from "@/lib/content/defaults";
import { getContent } from "@/lib/content/store";
import { canonicalUrl } from "@/lib/seo";

export const dynamic = "force-dynamic";

function resolveLastModified(raw?: string): Date {
  if (raw) {
    const parsed = new Date(raw);
    if (!Number.isNaN(parsed.getTime())) return parsed;
  }
  return new Date();
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const content = await getContent().catch(() => buildDefaultContent());
  const lastModified = resolveLastModified(content.updatedAt);

  const staticEntries: MetadataRoute.Sitemap = [
    {
      url: canonicalUrl("/"),
      lastModified,
      changeFrequency: "weekly",
      priority: 1,
    },
    {
      url: canonicalUrl("/chinh-sach-bao-mat"),
      lastModified,
      changeFrequency: "yearly",
      priority: 0.4,
    },
    {
      url: canonicalUrl("/dieu-khoan-su-dung"),
      lastModified,
      changeFrequency: "yearly",
      priority: 0.4,
    },
    {
      url: canonicalUrl("/chinh-sach-khieu-nai"),
      lastModified,
      changeFrequency: "yearly",
      priority: 0.4,
    },
  ];

  const solutionEntries: MetadataRoute.Sitemap = content.solutions
    .filter((s) => Boolean(s.id?.trim()))
    .map((solution) => ({
      url: canonicalUrl(`/giai-phap/${encodeURIComponent(solution.id)}`),
      lastModified,
      changeFrequency: "monthly",
      priority: 0.9,
    }));

  const projectEntries: MetadataRoute.Sitemap = content.projects
    .filter((p) => Boolean(p.id?.trim()))
    .map((project) => ({
      url: canonicalUrl(`/du-an/${encodeURIComponent(project.id)}`),
      lastModified,
      changeFrequency: "monthly",
      priority: 0.8,
    }));

  return [...staticEntries, ...solutionEntries, ...projectEntries];
}
