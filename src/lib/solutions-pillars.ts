/**
 * Map CMS solution ids onto the four public redesign pillars.
 * Prefer explicit `pillarId` on the solution; fall back to the static map.
 */
export type PillarId =
  | "machinery"
  | "robotics"
  | "conveyor"
  | "integration";

const MAP: Record<string, PillarId> = {
  "gia-cong": "machinery",
  "may-quan-mang": "machinery",
  "bang-tai": "conveyor",
  "palletizing-quan-mang": "integration",
  "agv-amr": "robotics",
  "tu-dong-lap-rap": "robotics",
  "tu-dong-day-dien": "integration",
  "tu-dong-duc": "robotics",
  "che-tao-jig": "machinery",
};

export function pillarForSolutionId(
  id: string,
  pillarId?: PillarId | null,
): PillarId {
  if (pillarId) return pillarId;
  return MAP[id] ?? "machinery";
}
