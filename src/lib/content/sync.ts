import type {
  SiteContent,
  SiteProjectFilter,
  SiteQuoteOption,
  SiteSolution,
} from "@/lib/content/types";

const EXTRA_QUOTE_OPTIONS: SiteQuoteOption[] = [
  { value: "che-tao-jig", label: "Chế tạo jig", labelEn: "Jig & fixture" },
  {
    value: "tu-van",
    label: "Tư vấn tổng thể / kết hợp nhiều giải pháp",
    labelEn: "Overall consulting / multi-solution scope",
  },
];

const EXTRA_FILTER_LABELS: Record<string, { vi: string; en: string }> = {
  "che-tao-jig": { vi: "Chế tạo jig", en: "Jig & fixture" },
};

function slugify(input: string) {
  return input
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 48);
}

export function createSolutionId(existing: SiteSolution[], titleVi: string) {
  const base = slugify(titleVi) || `giai-phap-${Date.now()}`;
  let id = base;
  let n = 2;
  const used = new Set(existing.map((s) => s.id));
  while (used.has(id)) {
    id = `${base}-${n}`;
    n += 1;
  }
  return id;
}

export function createEntityId(
  existingIds: string[],
  titleVi: string,
  prefix: string,
) {
  const base = slugify(titleVi) || `${prefix}-${Date.now()}`;
  let id = base;
  let n = 2;
  const used = new Set(existingIds);
  while (used.has(id)) {
    id = `${base}-${n}`;
    n += 1;
  }
  return id;
}

/** Rebuild project filters + quote options from the solutions list. */
export function syncDerivedContent(content: SiteContent): SiteContent {
  const solutions = [...content.solutions].sort(
    (a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0),
  );

  const filters: SiteProjectFilter[] = [
    { id: "all", label: "Tất cả", labelEn: "All" },
    ...solutions.map((s) => ({
      id: s.id,
      label: s.titleVi.length > 28 ? s.titleVi.slice(0, 26) + "…" : s.titleVi,
      labelEn: s.titleEn
        ? s.titleEn.length > 28
          ? s.titleEn.slice(0, 26) + "…"
          : s.titleEn
        : undefined,
    })),
  ];

  const solutionIds = new Set(solutions.map((s) => s.id));
  for (const project of content.projects) {
    const cats = [
      ...(project.solutionIds?.length
        ? project.solutionIds
        : project.category
          ? [project.category]
          : []),
    ];
    for (const category of cats) {
      if (
        category &&
        category !== "all" &&
        !solutionIds.has(category) &&
        !filters.some((f) => f.id === category)
      ) {
        const extra = EXTRA_FILTER_LABELS[category];
        filters.push({
          id: category,
          label: extra?.vi ?? category,
          labelEn: extra?.en,
        });
      }
    }
  }

  if (
    content.projects.some(
      (p) =>
        p.category === "che-tao-jig" ||
        p.solutionIds?.includes("che-tao-jig"),
    ) &&
    !filters.some((f) => f.id === "che-tao-jig")
  ) {
    filters.push({
      id: "che-tao-jig",
      label: "Chế tạo jig",
      labelEn: "Jig & fixture",
    });
  }

  const quoteOptions: SiteQuoteOption[] = [
    ...solutions.map((s) => ({
      value: s.id,
      label: s.titleVi,
      labelEn: s.titleEn || undefined,
    })),
    ...EXTRA_QUOTE_OPTIONS.filter(
      (extra) => !solutions.some((s) => s.id === extra.value),
    ),
  ];

  return {
    ...content,
    solutions,
    capabilities: [...(content.capabilities ?? [])].sort(
      (a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0),
    ),
    industries: [...(content.industries ?? [])].sort(
      (a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0),
    ),
    projectFilters: filters,
    quoteOptions,
  };
}
