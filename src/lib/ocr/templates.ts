import type { RegionTemplate } from "@/lib/ocr/regions";

const STORAGE_KEY = "ocr-region-templates-v1";
const ACTIVE_KEY = "ocr-region-active-template-v1";

export function loadTemplates(): RegionTemplate[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as RegionTemplate[];
    return Array.isArray(parsed) ? parsed.filter((t) => t?.version === 1) : [];
  } catch {
    return [];
  }
}

export function saveTemplates(templates: RegionTemplate[]): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(templates));
}

export function loadActiveTemplate(): RegionTemplate | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(ACTIVE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as RegionTemplate;
    return parsed?.version === 1 ? parsed : null;
  } catch {
    return null;
  }
}

export function saveActiveTemplate(template: RegionTemplate | null): void {
  if (typeof window === "undefined") return;
  if (!template) {
    localStorage.removeItem(ACTIVE_KEY);
    return;
  }
  localStorage.setItem(
    ACTIVE_KEY,
    JSON.stringify({ ...template, updatedAt: Date.now() }),
  );
}

export function exportTemplateJson(template: RegionTemplate): string {
  return JSON.stringify({ ...template, updatedAt: Date.now() }, null, 2);
}

export function importTemplateJson(raw: string): RegionTemplate {
  const parsed = JSON.parse(raw) as RegionTemplate;
  if (!parsed || parsed.version !== 1 || !Array.isArray(parsed.regions)) {
    throw new Error("JSON template không hợp lệ");
  }
  return {
    version: 1,
    name: parsed.name || "Imported",
    updatedAt: Date.now(),
    regions: parsed.regions,
    pairs: Array.isArray(parsed.pairs) ? parsed.pairs : [],
  };
}
