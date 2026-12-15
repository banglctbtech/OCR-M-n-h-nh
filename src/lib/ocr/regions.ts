export type RegionRole = "label" | "value" | "other";

export type RegionPsm = "single_line" | "block";

export type NamedRegion = {
  id: string;
  name: string;
  role: RegionRole;
  /** Normalized 0–1 rect on the video/frame. */
  x: number;
  y: number;
  width: number;
  height: number;
  /** Tessedit whitelist; empty = no whitelist. */
  whitelist: string;
  psm: RegionPsm;
  grayscale: boolean;
  contrast: boolean;
  color: string;
};

export type RegionPair = {
  id: string;
  labelRegionId: string;
  valueRegionId: string;
  /** Optional validation for value, e.g. ^C\\d{9}$ */
  valueRegex: string;
  /** Accept value only after N consecutive identical OCR reads. */
  stableCount: number;
};

export type RegionTemplate = {
  version: 1;
  name: string;
  updatedAt: number;
  regions: NamedRegion[];
  pairs: RegionPair[];
};

export type RegionOcrReading = {
  regionId: string;
  name: string;
  role: RegionRole;
  text: string;
  rawText: string;
  confidence: number;
  durationMs: number;
  empty: boolean;
  valid: boolean;
};

export type PairRecordDraft = {
  pairId: string;
  layer: string;
  id: string;
  time: string;
  labelConfidence: number;
  valueConfidence: number;
  stableHits: number;
  ready: boolean;
  emptyValue: boolean;
  invalidValue: boolean;
};

export const DEFAULT_WHITELISTS = {
  alphanumeric: "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789",
  layerId: "C0123456789",
  layerLabel: "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789",
  digits: "0123456789",
} as const;

export const REGION_COLORS = [
  "#ef4444",
  "#f59e0b",
  "#10b981",
  "#3b82f6",
  "#8b5cf6",
  "#ec4899",
  "#14b8a6",
  "#f97316",
];

export function newRegionId(): string {
  return `r_${Math.random().toString(36).slice(2, 10)}`;
}

export function newPairId(): string {
  return `p_${Math.random().toString(36).slice(2, 10)}`;
}

export function createNamedRegion(
  partial?: Partial<NamedRegion> & Pick<NamedRegion, "x" | "y" | "width" | "height">,
): NamedRegion {
  const index = Math.floor(Math.random() * REGION_COLORS.length);
  return {
    id: newRegionId(),
    name: partial?.name ?? "Vùng mới",
    role: partial?.role ?? "other",
    x: partial?.x ?? 0.1,
    y: partial?.y ?? 0.1,
    width: partial?.width ?? 0.2,
    height: partial?.height ?? 0.08,
    whitelist: partial?.whitelist ?? "",
    psm: partial?.psm ?? "single_line",
    grayscale: partial?.grayscale ?? true,
    contrast: partial?.contrast ?? true,
    color: partial?.color ?? REGION_COLORS[index],
  };
}

/** Sample layering template inspired by the red-box photo (approx. layout). */
export function sampleLayeringTemplate(): RegionTemplate {
  const labels = ["2Layer", "3Layer", "4Layer", "5Layer"].map((name, i) =>
    createNamedRegion({
      name,
      role: "label",
      x: 0.12,
      y: 0.42 + i * 0.08,
      width: 0.1,
      height: 0.055,
      whitelist: DEFAULT_WHITELISTS.layerLabel,
      psm: "single_line",
      color: REGION_COLORS[i],
    }),
  );
  const values = labels.map((label, i) =>
    createNamedRegion({
      name: `${label.name}_ID`,
      role: "value",
      x: 0.28,
      y: 0.42 + i * 0.08,
      width: 0.22,
      height: 0.055,
      whitelist: DEFAULT_WHITELISTS.layerId,
      psm: "single_line",
      color: REGION_COLORS[i],
    }),
  );
  const pairs: RegionPair[] = labels.map((label, i) => ({
    id: newPairId(),
    labelRegionId: label.id,
    valueRegionId: values[i].id,
    valueRegex: "^C\\d{9}$",
    stableCount: 2,
  }));
  return {
    version: 1,
    name: "Layering ID (mẫu)",
    updatedAt: Date.now(),
    regions: [...labels, ...values],
    pairs,
  };
}
