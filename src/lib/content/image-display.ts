import type {
  ImageFit,
  SiteAbout,
  SiteContent,
  SiteHero,
  SiteProject,
  SiteSolution,
} from "@/lib/content/types";

export type { ImageFit };

export const DEFAULT_IMAGE_FIT: ImageFit = "cover";
export const DEFAULT_IMAGE_POSITION = "50% 50%";

/** Named aspect presets used by the crop dialog. */
export const ASPECT_PRESETS = [
  { id: "slot", label: "Theo khung" },
  { id: "16:10", label: "16:10", ratio: 16 / 10 },
  { id: "16:9", label: "16:9", ratio: 16 / 9 },
  { id: "4:3", label: "4:3", ratio: 4 / 3 },
  { id: "1:1", label: "1:1", ratio: 1 },
  { id: "original", label: "Giữ tỷ lệ gốc" },
] as const;

export type AspectPresetId = (typeof ASPECT_PRESETS)[number]["id"];

/** Slot defaults matching public site frames. */
export const IMAGE_SLOTS = {
  hero: {
    aspectRatio: 16 / 9,
    recommendedWidth: 1920,
    recommendedHeight: 1080,
    label: "Hero (toàn màn hình ~16:9)",
  },
  solution: {
    aspectRatio: 16 / 10,
    recommendedWidth: 1280,
    recommendedHeight: 800,
    label: "Giải pháp (thẻ 16:10)",
  },
  project: {
    aspectRatio: 16 / 10,
    recommendedWidth: 1280,
    recommendedHeight: 800,
    label: "Dự án (thẻ 16:10)",
  },
  about: {
    aspectRatio: 4 / 5,
    recommendedWidth: 960,
    recommendedHeight: 1200,
    label: "Năng lực (cột ~4:5)",
  },
} as const;

export const POSITION_ANCHORS: { label: string; value: string }[] = [
  { label: "Trên trái", value: "0% 0%" },
  { label: "Trên", value: "50% 0%" },
  { label: "Trên phải", value: "100% 0%" },
  { label: "Trái", value: "0% 50%" },
  { label: "Giữa", value: "50% 50%" },
  { label: "Phải", value: "100% 50%" },
  { label: "Dưới trái", value: "0% 100%" },
  { label: "Dưới", value: "50% 100%" },
  { label: "Dưới phải", value: "100% 100%" },
];

const POSITION_RE =
  /^(center|left|right|top|bottom|(\d+(\.\d+)?%|left|center|right|top|bottom)(\s+(\d+(\.\d+)?%|left|center|right|top|bottom))?)$/i;

export function isImageFit(value: unknown): value is ImageFit {
  return value === "cover" || value === "contain";
}

export function isValidImagePosition(value: unknown): value is string {
  if (typeof value !== "string") return false;
  const trimmed = value.trim().replace(/\s+/g, " ");
  if (!trimmed || trimmed.length > 32) return false;
  return POSITION_RE.test(trimmed);
}

export function normalizeImageFit(value: unknown): ImageFit {
  return value === "contain" ? "contain" : DEFAULT_IMAGE_FIT;
}

export function normalizeImagePosition(value: unknown): string {
  if (!isValidImagePosition(value)) return DEFAULT_IMAGE_POSITION;
  return value.trim().replace(/\s+/g, " ");
}

export function resolveImageFit(value: unknown): ImageFit {
  return isImageFit(value) ? value : DEFAULT_IMAGE_FIT;
}

export function resolveImagePosition(value: unknown): string {
  if (typeof value !== "string" || !value.trim()) return DEFAULT_IMAGE_POSITION;
  return normalizeImagePosition(value);
}

type WithImageDisplay = {
  imageFit?: ImageFit;
  imagePosition?: string;
};

function sanitizeDisplayFields<T extends WithImageDisplay>(item: T): T {
  const next = { ...item };
  if (item.imageFit !== undefined) {
    if (!isImageFit(item.imageFit)) {
      delete next.imageFit;
    }
  }
  if (item.imagePosition !== undefined) {
    if (!isValidImagePosition(item.imagePosition)) {
      delete next.imagePosition;
    } else {
      next.imagePosition = normalizeImagePosition(item.imagePosition);
    }
  }
  return next;
}

/** Drop/normalize invalid optional display fields; keep absent fields absent. */
export function sanitizeContentImageDisplay(content: SiteContent): SiteContent {
  return {
    ...content,
    hero: sanitizeDisplayFields(content.hero) as SiteHero,
    about: sanitizeDisplayFields(content.about) as SiteAbout,
    solutions: content.solutions.map(
      (s) => sanitizeDisplayFields(s) as SiteSolution,
    ),
    projects: content.projects.map(
      (p) => sanitizeDisplayFields(p) as SiteProject,
    ),
  };
}

export function imageObjectClassName(fit: ImageFit): string {
  return fit === "contain" ? "object-contain" : "object-cover";
}

export function imageFrameSurfaceClass(fit: ImageFit): string {
  return fit === "contain" ? "bg-[#EEF2F4]" : "bg-muted";
}
