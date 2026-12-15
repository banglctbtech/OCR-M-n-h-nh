import {
  drawFrameToCanvas,
  type PreprocessOptions,
} from "@/lib/ocr/preprocess";
import { runOcr } from "@/lib/ocr/run-ocr";
import type { NamedRegion, RegionOcrReading, RegionPair } from "@/lib/ocr/regions";
import { normalizeOcrText, validateValue } from "@/lib/ocr/pairing";

export async function ocrNamedRegions(
  video: HTMLVideoElement,
  regions: NamedRegion[],
  pairs: RegionPair[],
  scratch: HTMLCanvasElement,
): Promise<RegionOcrReading[]> {
  const vw = video.videoWidth;
  const vh = video.videoHeight;
  if (!vw || !vh) return [];

  const pairRegex = new Map(
    pairs.map((p) => [p.valueRegionId, p.valueRegex] as const),
  );

  const out: RegionOcrReading[] = [];
  for (const region of regions) {
    if (region.id === "__draft") continue;
    if (region.width < 0.01 || region.height < 0.01) continue;

    const opts: PreprocessOptions = {
      grayscale: region.grayscale,
      contrast: region.contrast,
    };
    drawFrameToCanvas(video, scratch, opts, {
      sx: region.x * vw,
      sy: region.y * vh,
      sw: region.width * vw,
      sh: region.height * vh,
    });

    const result = await runOcr(scratch, undefined, {
      whitelist: region.whitelist,
      psm: region.psm,
    });

    const uppercase =
      region.role === "value" || region.whitelist.includes("C0123456789");
    const text = normalizeOcrText(result.text, { uppercase });
    const empty = !text;
    const regex = pairRegex.get(region.id) || "";
    const valid =
      empty || !regex.trim() ? true : validateValue(text, regex);

    out.push({
      regionId: region.id,
      name: region.name,
      role: region.role,
      text,
      rawText: result.text,
      confidence: result.confidence,
      durationMs: result.durationMs,
      empty,
      valid,
    });
  }
  return out;
}
