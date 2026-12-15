import type {
  NamedRegion,
  PairRecordDraft,
  RegionOcrReading,
  RegionPair,
} from "@/lib/ocr/regions";

export function normalizeOcrText(
  text: string,
  opts?: { uppercase?: boolean },
): string {
  let t = text.replace(/\s+/g, "").trim();
  if (opts?.uppercase) {
    t = t.toUpperCase().replace(/O/g, "0").replace(/\|/g, "I");
  }
  return t;
}

export function validateValue(text: string, regex: string): boolean {
  if (!text) return false;
  if (!regex.trim()) return true;
  try {
    return new RegExp(regex).test(text);
  } catch {
    return true;
  }
}

export type StabilityState = Record<
  string,
  { value: string; hits: number; lastAccepted?: string }
>;

export function updateStability(
  state: StabilityState,
  pairId: string,
  value: string,
  needed: number,
): { state: StabilityState; ready: boolean; hits: number } {
  const prev = state[pairId];
  if (!value) {
    return {
      state: { ...state, [pairId]: { value: "", hits: 0, lastAccepted: prev?.lastAccepted } },
      ready: false,
      hits: 0,
    };
  }
  if (prev && prev.value === value) {
    const hits = prev.hits + 1;
    const ready = hits >= Math.max(1, needed);
    return {
      state: {
        ...state,
        [pairId]: { value, hits, lastAccepted: prev.lastAccepted },
      },
      ready,
      hits,
    };
  }
  return {
    state: {
      ...state,
      [pairId]: { value, hits: 1, lastAccepted: prev?.lastAccepted },
    },
    ready: Math.max(1, needed) <= 1,
    hits: 1,
  };
}

export function buildPairDrafts(
  pairs: RegionPair[],
  regions: NamedRegion[],
  readings: RegionOcrReading[],
  stability: StabilityState,
): PairRecordDraft[] {
  const byId = new Map(readings.map((r) => [r.regionId, r]));
  const regionById = new Map(regions.map((r) => [r.id, r]));
  const now = new Date().toISOString();

  return pairs.map((pair) => {
    const labelR = byId.get(pair.labelRegionId);
    const valueR = byId.get(pair.valueRegionId);
    const labelName =
      labelR?.text ||
      regionById.get(pair.labelRegionId)?.name ||
      "";
    const rawValue = valueR?.text || "";
    const emptyValue = !rawValue;
    const invalidValue =
      !emptyValue && !validateValue(rawValue, pair.valueRegex);
    const stab = stability[pair.id];
    const hits = stab?.hits ?? 0;
    const ready =
      !emptyValue &&
      !invalidValue &&
      hits >= Math.max(1, pair.stableCount) &&
      stab?.value === rawValue &&
      stab?.lastAccepted !== rawValue;

    return {
      pairId: pair.id,
      layer: labelName,
      id: rawValue,
      time: now,
      labelConfidence: labelR?.confidence ?? 0,
      valueConfidence: valueR?.confidence ?? 0,
      stableHits: hits,
      ready,
      emptyValue,
      invalidValue,
    };
  });
}

export function markAccepted(
  state: StabilityState,
  pairId: string,
  value: string,
): StabilityState {
  const prev = state[pairId] ?? { value, hits: 0 };
  return {
    ...state,
    [pairId]: { ...prev, value, lastAccepted: value },
  };
}
