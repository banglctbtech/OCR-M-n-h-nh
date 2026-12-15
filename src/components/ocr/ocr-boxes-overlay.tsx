"use client";

import type { OcrBox } from "@/lib/ocr/types";
import type { Region } from "@/components/ocr/region-overlay";

type Props = {
  boxes: OcrBox[];
  /** OCR canvas size. */
  sourceWidth: number;
  sourceHeight: number;
  /** Video intrinsic size. */
  videoWidth: number;
  videoHeight: number;
  /** If OCR used a crop, boxes are in crop space — map back onto video. */
  region: Region | null;
  showLabels?: boolean;
};

/**
 * Maps OCR word boxes onto an object-contain video preview.
 */
export function OcrBoxesOverlay({
  boxes,
  sourceWidth,
  sourceHeight,
  videoWidth,
  videoHeight,
  region,
  showLabels = true,
}: Props) {
  if (
    !boxes.length ||
    !sourceWidth ||
    !sourceHeight ||
    !videoWidth ||
    !videoHeight
  ) {
    return null;
  }

  const crop = region && region.width > 0.02 && region.height > 0.02
    ? region
    : null;

  return (
    <div className="pointer-events-none absolute inset-0 z-[5]">
      <div className="relative h-full w-full">
        {boxes.map((box, i) => {
          const mapped = mapBoxToVideoPercent(
            box,
            sourceWidth,
            sourceHeight,
            videoWidth,
            videoHeight,
            crop,
          );
          if (!mapped) return null;
          return (
            <div
              key={`${i}-${box.text.slice(0, 12)}`}
              className="absolute border border-amber-300/90 bg-amber-300/15"
              style={{
                left: `${mapped.left}%`,
                top: `${mapped.top}%`,
                width: `${mapped.width}%`,
                height: `${mapped.height}%`,
              }}
            >
              {showLabels ? (
                <span className="absolute -top-4 left-0 max-w-[12rem] truncate rounded bg-slate-950/80 px-1 text-[10px] leading-4 text-amber-100">
                  {box.text}
                </span>
              ) : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function mapBoxToVideoPercent(
  box: OcrBox,
  sourceWidth: number,
  sourceHeight: number,
  videoWidth: number,
  videoHeight: number,
  crop: Region | null,
) {
  // Box → full video pixel space
  let x0 = box.x0;
  let y0 = box.y0;
  let x1 = box.x1;
  let y1 = box.y1;

  if (crop) {
    x0 = crop.x * videoWidth + (box.x0 / sourceWidth) * crop.width * videoWidth;
    y0 =
      crop.y * videoHeight + (box.y0 / sourceHeight) * crop.height * videoHeight;
    x1 = crop.x * videoWidth + (box.x1 / sourceWidth) * crop.width * videoWidth;
    y1 =
      crop.y * videoHeight + (box.y1 / sourceHeight) * crop.height * videoHeight;
  } else {
    // Source canvas may match video; scale just in case.
    x0 = (box.x0 / sourceWidth) * videoWidth;
    y0 = (box.y0 / sourceHeight) * videoHeight;
    x1 = (box.x1 / sourceWidth) * videoWidth;
    y1 = (box.y1 / sourceHeight) * videoHeight;
  }

  // object-contain letterboxing inside the preview element
  const containerAspect = 16 / 9; // aspect-video parent
  const videoAspect = videoWidth / videoHeight;
  let contentW = 1;
  let contentH = 1;
  let offsetX = 0;
  let offsetY = 0;
  if (videoAspect > containerAspect) {
    contentW = 1;
    contentH = containerAspect / videoAspect;
    offsetY = (1 - contentH) / 2;
  } else {
    contentH = 1;
    contentW = videoAspect / containerAspect;
    offsetX = (1 - contentW) / 2;
  }

  const left = offsetX + (x0 / videoWidth) * contentW;
  const top = offsetY + (y0 / videoHeight) * contentH;
  const width = ((x1 - x0) / videoWidth) * contentW;
  const height = ((y1 - y0) / videoHeight) * contentH;

  if (width <= 0 || height <= 0) return null;
  return {
    left: left * 100,
    top: top * 100,
    width: width * 100,
    height: height * 100,
  };
}
