import { createWorker, setLogging, PSM, type Worker } from "tesseract.js";
import type { OcrBox } from "@/lib/ocr/types";
import type { RegionPsm } from "@/lib/ocr/regions";

setLogging(false);

export type OcrRunOptions = {
  whitelist?: string;
  psm?: RegionPsm;
};

export type OcrResult = {
  text: string;
  confidence: number;
  durationMs: number;
  boxes: OcrBox[];
  width: number;
  height: number;
};

let sharedWorker: Worker | null = null;
let workerPromise: Promise<Worker> | null = null;

async function getWorker(
  onProgress?: (status: string, progress: number) => void,
): Promise<Worker> {
  if (sharedWorker) return sharedWorker;
  if (!workerPromise) {
    workerPromise = createWorker(["vie", "eng"], 1, {
      logger: (m) => {
        if (onProgress && typeof m.progress === "number") {
          onProgress(m.status, m.progress);
        }
      },
    }).then((worker) => {
      sharedWorker = worker;
      return worker;
    });
  }
  return workerPromise;
}

function collectBoxes(data: {
  blocks?: Array<{
    paragraphs?: Array<{
      lines?: Array<{
        words?: Array<{
          text: string;
          confidence: number;
          bbox: { x0: number; y0: number; x1: number; y1: number };
        }>;
      }>;
    }>;
  }> | null;
}): OcrBox[] {
  const boxes: OcrBox[] = [];
  for (const block of data.blocks ?? []) {
    for (const paragraph of block.paragraphs ?? []) {
      for (const line of paragraph.lines ?? []) {
        for (const word of line.words ?? []) {
          const text = (word.text ?? "").trim();
          if (!text) continue;
          boxes.push({
            text,
            confidence: word.confidence ?? 0,
            x0: word.bbox.x0,
            y0: word.bbox.y0,
            x1: word.bbox.x1,
            y1: word.bbox.y1,
          });
        }
      }
    }
  }
  return boxes;
}

export async function runOcr(
  image: HTMLCanvasElement | string,
  onProgress?: (status: string, progress: number) => void,
  options?: OcrRunOptions,
): Promise<OcrResult> {
  const started = performance.now();
  const worker = await getWorker(onProgress);

  await worker.setParameters({
    tessedit_char_whitelist: options?.whitelist?.trim() || "",
    tessedit_pageseg_mode:
      options?.psm === "block" ? PSM.AUTO : PSM.SINGLE_LINE,
  });

  const { data } = await worker.recognize(
    image,
    {},
    { text: true, blocks: true },
  );
  const durationMs = Math.round(performance.now() - started);

  let width = 0;
  let height = 0;
  if (typeof image !== "string") {
    width = image.width;
    height = image.height;
  }

  return {
    text: (data.text ?? "").trim(),
    confidence: typeof data.confidence === "number" ? data.confidence : 0,
    durationMs,
    boxes: collectBoxes(data),
    width,
    height,
  };
}

export async function terminateOcrWorker(): Promise<void> {
  if (sharedWorker) {
    await sharedWorker.terminate();
    sharedWorker = null;
    workerPromise = null;
  }
}
