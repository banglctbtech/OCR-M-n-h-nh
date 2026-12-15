import {
  DEFAULT_CAPABILITIES,
  DEFAULT_HERO_SCOPE_IDS,
  DEFAULT_INDUSTRIES,
  DEFAULT_PILLAR_BY_SOLUTION,
  DEFAULT_VISUAL_STRIP_IDS,
  fuzzyMatchIndustryId,
  slugifyId,
} from "@/lib/content/seed-entities";
import { syncDerivedContent } from "@/lib/content/sync";
import type {
  SiteCapability,
  SiteContent,
  SiteIndustry,
  SiteLegal,
  SiteProject,
  SiteProjectSpec,
  SiteSolution,
  SolutionPillarId,
} from "@/lib/content/types";

function cleanLegalText(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

export function normalizeLegal(raw?: Partial<SiteLegal> | null): SiteLegal {
  return {
    companyName: cleanLegalText(raw?.companyName),
    taxCode: cleanLegalText(raw?.taxCode),
    businessLicense: cleanLegalText(raw?.businessLicense),
    licenseIssuer: cleanLegalText(raw?.licenseIssuer),
    licenseDate: cleanLegalText(raw?.licenseDate),
    representative: cleanLegalText(raw?.representative),
    bctEnabled: Boolean(raw?.bctEnabled),
    bctRegistrationUrl: cleanLegalText(raw?.bctRegistrationUrl),
    bctBadgeLabel: cleanLegalText(raw?.bctBadgeLabel),
  };
}

function asStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((v) => (typeof v === "string" ? v.trim() : ""))
    .filter(Boolean);
}

function normalizeCapability(
  raw: Partial<SiteCapability>,
  index: number,
): SiteCapability | null {
  const id = String(raw.id ?? "").trim();
  const titleVi = String(raw.titleVi ?? "").trim();
  const bodyVi = String(raw.bodyVi ?? "").trim();
  if (!id || !titleVi || !bodyVi) return null;
  return {
    id,
    titleVi,
    titleEn: raw.titleEn?.trim() || undefined,
    bodyVi,
    bodyEn: raw.bodyEn?.trim() || undefined,
    sortOrder:
      typeof raw.sortOrder === "number" ? raw.sortOrder : index,
  };
}

function normalizeIndustry(
  raw: Partial<SiteIndustry>,
  index: number,
): SiteIndustry | null {
  const id = String(raw.id ?? "").trim();
  const titleVi = String(raw.titleVi ?? "").trim();
  if (!id || !titleVi) return null;
  return {
    id,
    titleVi,
    titleEn: raw.titleEn?.trim() || undefined,
    sortOrder:
      typeof raw.sortOrder === "number" ? raw.sortOrder : index,
  };
}

function normalizeSolution(raw: SiteSolution, index: number): SiteSolution {
  const pillarId =
    raw.pillarId ??
    DEFAULT_PILLAR_BY_SOLUTION[raw.id] ??
    ("machinery" as SolutionPillarId);

  const showInHeroScope =
    raw.showInHeroScope ??
    (DEFAULT_HERO_SCOPE_IDS as readonly string[]).includes(raw.id);
  const showInVisualStrip =
    raw.showInVisualStrip ??
    (DEFAULT_VISUAL_STRIP_IDS as readonly string[]).includes(raw.id);

  return {
    ...raw,
    titleVi: raw.titleVi ?? "",
    titleEn: raw.titleEn ?? "",
    copy: raw.copy ?? "",
    copyEn: raw.copyEn?.trim() || undefined,
    bullets: Array.isArray(raw.bullets) ? raw.bullets : [],
    bulletsEn: raw.bulletsEn?.length ? raw.bulletsEn : undefined,
    pillarId,
    industryIds: asStringArray(raw.industryIds),
    capabilityIds: asStringArray(raw.capabilityIds),
    showInHeroScope,
    showInVisualStrip,
    sortOrder: typeof raw.sortOrder === "number" ? raw.sortOrder : index,
  };
}

function ensureCanonicalIndustry(
  industries: SiteIndustry[],
  id: string,
): SiteIndustry[] {
  if (industries.some((i) => i.id === id)) return industries;
  const seed = DEFAULT_INDUSTRIES.find((i) => i.id === id);
  if (!seed) return industries;
  return [...industries, { ...seed, sortOrder: industries.length }];
}

function ensureIndustryFromLegacy(
  industries: SiteIndustry[],
  legacy: string,
): { industries: SiteIndustry[]; id: string | null } {
  const trimmed = legacy.trim();
  if (!trimmed) return { industries, id: null };

  const matched = fuzzyMatchIndustryId(trimmed, [
    ...DEFAULT_INDUSTRIES,
    ...industries,
  ]);
  if (matched && matched !== "khac") {
    return {
      industries: ensureCanonicalIndustry(industries, matched),
      id: matched,
    };
  }
  if (matched === "khac") {
    return { industries, id: null };
  }

  // Last resort: only create a new industry when nothing canonical matches.
  let base = slugifyId(trimmed) || `nganh-${industries.length + 1}`;
  let id = base;
  let n = 2;
  const used = new Set(industries.map((i) => i.id));
  while (used.has(id)) {
    id = `${base}-${n}`;
    n += 1;
  }

  return {
    industries: [
      ...industries,
      {
        id,
        titleVi: trimmed,
        sortOrder: industries.length,
      },
    ],
    id,
  };
}

function normalizeProjectSpecs(raw: unknown): SiteProjectSpec[] {
  if (!Array.isArray(raw)) return [];
  const out: SiteProjectSpec[] = [];
  for (const row of raw) {
    if (!row || typeof row !== "object") continue;
    const r = row as Record<string, unknown>;
    const label = typeof r.label === "string" ? r.label.trim() : "";
    const value = typeof r.value === "string" ? r.value.trim() : "";
    if (!label && !value) continue;
    const labelEn =
      typeof r.labelEn === "string" ? r.labelEn.trim() : undefined;
    const valueEn =
      typeof r.valueEn === "string" ? r.valueEn.trim() : undefined;
    out.push({
      label,
      value,
      ...(labelEn ? { labelEn } : {}),
      ...(valueEn ? { valueEn } : {}),
    });
  }
  return out;
}

function normalizeProject(
  raw: SiteProject,
  industries: SiteIndustry[],
): { project: SiteProject; industries: SiteIndustry[] } {
  let nextIndustries = industries;

  let solutionIds = asStringArray(raw.solutionIds);
  if (!solutionIds.length && raw.category?.trim()) {
    solutionIds = [raw.category.trim()];
  }

  let industryIds = asStringArray(raw.industryIds);
  if (!industryIds.length && raw.industry?.trim()) {
    const ensured = ensureIndustryFromLegacy(nextIndustries, raw.industry);
    nextIndustries = ensured.industries;
    if (ensured.id) industryIds = [ensured.id];
  }

  const quoteSolutionId =
    raw.quoteSolutionId?.trim() ||
    raw.quoteValue?.trim() ||
    solutionIds[0] ||
    raw.category?.trim() ||
    "";

  const category =
    raw.category?.trim() || solutionIds[0] || quoteSolutionId || "";

  const quoteValue = raw.quoteValue?.trim() || quoteSolutionId || category;

  let industry = raw.industry ?? "";
  if (!industry.trim() && industryIds.length) {
    industry =
      nextIndustries.find((i) => i.id === industryIds[0])?.titleVi ?? "";
  }

  const specs = normalizeProjectSpecs(raw.specs);
  const referencePrice =
    typeof raw.referencePrice === "string" ? raw.referencePrice.trim() : "";
  const referencePriceEn =
    typeof raw.referencePriceEn === "string"
      ? raw.referencePriceEn.trim()
      : "";

  return {
    industries: nextIndustries,
    project: {
      ...raw,
      name: raw.name ?? "",
      nameEn: raw.nameEn?.trim() || undefined,
      category,
      industry,
      quoteValue,
      solutionIds,
      industryIds,
      capabilityIds: asStringArray(raw.capabilityIds),
      quoteSolutionId,
      specs,
      referencePrice,
      ...(referencePriceEn ? { referencePriceEn } : { referencePriceEn: "" }),
    },
  };
}

/**
 * Merge near-duplicate / VI-only industries into canonical bilingual ones,
 * drop RFQ-only `khac`, and rewrite project/solution industryIds.
 */
function consolidateIndustries(
  industries: SiteIndustry[],
  projects: SiteProject[],
  solutions: SiteSolution[],
): {
  industries: SiteIndustry[];
  projects: SiteProject[];
  solutions: SiteSolution[];
} {
  const byId = new Map<string, SiteIndustry>();

  // Always include every canonical industry (backfill titleEn).
  for (const seed of DEFAULT_INDUSTRIES) {
    byId.set(seed.id, { ...seed });
  }

  const alias = new Map<string, string>(); // oldId -> canonicalId

  for (const raw of industries) {
    if (raw.id === "khac") {
      alias.set(raw.id, "khac");
      continue;
    }

    const canonical = DEFAULT_INDUSTRIES.find((d) => d.id === raw.id);
    if (canonical) {
      byId.set(raw.id, {
        ...canonical,
        titleVi: raw.titleVi?.trim() || canonical.titleVi,
        titleEn: raw.titleEn?.trim() || canonical.titleEn,
        sortOrder: raw.sortOrder ?? canonical.sortOrder,
      });
      continue;
    }

    const matched =
      fuzzyMatchIndustryId(raw.titleVi, DEFAULT_INDUSTRIES) ||
      fuzzyMatchIndustryId(raw.titleEn ?? "", DEFAULT_INDUSTRIES) ||
      fuzzyMatchIndustryId(raw.id.replace(/-/g, " "), DEFAULT_INDUSTRIES);

    if (matched && matched !== "khac") {
      alias.set(raw.id, matched);
      continue;
    }

    // Keep genuinely custom industries (admin-created, bilingual).
    byId.set(raw.id, {
      ...raw,
      titleEn: raw.titleEn?.trim() || undefined,
    });
  }

  function remapIds(ids: string[] | undefined): string[] {
    const next: string[] = [];
    for (const id of ids ?? []) {
      if (id === "khac") continue;
      const mapped = alias.get(id) ?? id;
      if (mapped === "khac") continue;
      if (!byId.has(mapped)) continue;
      if (!next.includes(mapped)) next.push(mapped);
    }
    return next;
  }

  const nextProjects = projects.map((project) => {
    let industryIds = remapIds(project.industryIds);
    if (!industryIds.length && project.industry?.trim()) {
      const matched = fuzzyMatchIndustryId(
        project.industry,
        DEFAULT_INDUSTRIES,
      );
      if (matched && matched !== "khac") industryIds = [matched];
    }
    const industry =
      industryIds.length > 0
        ? industryIds
            .map((id) => byId.get(id)?.titleVi)
            .filter(Boolean)
            .join(" · ") || project.industry
        : project.industry;
    return { ...project, industryIds, industry };
  });

  const nextSolutions = solutions.map((solution) => ({
    ...solution,
    industryIds: remapIds(solution.industryIds),
  }));

  const nextIndustries = [...byId.values()].sort(
    (a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0),
  );

  return {
    industries: nextIndustries,
    projects: nextProjects,
    solutions: nextSolutions,
  };
}

/**
 * Hydrate a legacy or partial `site_content` payload into the Phase-1
 * relational shape without dropping existing fields/media.
 */
export function normalizeSiteContent(
  input: Partial<SiteContent> &
    Pick<SiteContent, "hero" | "solutions" | "projects" | "about" | "contact">,
): SiteContent {
  let solutions = (input.solutions ?? []).map((s, i) =>
    normalizeSolution(s, i),
  );

  let capabilities: SiteCapability[] = Array.isArray(input.capabilities)
    ? input.capabilities
        .map((c, i) => normalizeCapability(c, i))
        .filter((c): c is SiteCapability => !!c)
    : [];
  if (!capabilities.length) {
    capabilities = DEFAULT_CAPABILITIES.map((c) => ({ ...c }));
  }
  capabilities = [...capabilities].sort(
    (a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0),
  );

  let industries: SiteIndustry[] = Array.isArray(input.industries)
    ? input.industries
        .map((ind, i) => normalizeIndustry(ind, i))
        .filter((ind): ind is SiteIndustry => !!ind)
    : [];
  if (!industries.length) {
    industries = DEFAULT_INDUSTRIES.map((i) => ({ ...i }));
  } else {
    // Ensure newly added canonical industries (e.g. logistics) exist.
    for (const seed of DEFAULT_INDUSTRIES) {
      industries = ensureCanonicalIndustry(industries, seed.id);
    }
  }

  let projects: SiteProject[] = [];
  for (const raw of input.projects ?? []) {
    const result = normalizeProject(raw, industries);
    industries = result.industries;
    projects.push(result.project);
  }

  const consolidated = consolidateIndustries(industries, projects, solutions);
  industries = consolidated.industries;
  projects = consolidated.projects;
  solutions = consolidated.solutions;

  const base: SiteContent = {
    version: input.version ?? 1,
    updatedAt: input.updatedAt ?? new Date().toISOString(),
    hero: input.hero,
    solutions,
    capabilities,
    industries,
    projects,
    projectFilters: Array.isArray(input.projectFilters)
      ? input.projectFilters
      : [],
    about: input.about,
    contact: input.contact,
    legal: normalizeLegal(input.legal),
    quoteOptions: Array.isArray(input.quoteOptions) ? input.quoteOptions : [],
    quoteIntro: input.quoteIntro ?? "",
  };

  return syncDerivedContent(base);
}
