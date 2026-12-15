export type OcrBox = {
  text: string;
  confidence: number;
  /** Pixel coords in the OCR source image (canvas). */
  x0: number;
  y0: number;
  x1: number;
  y1: number;
};

export type OcrResultPayload = {
  text: string;
  confidence: number;
  durationMs: number;
  boxes: OcrBox[];
  /** Source canvas size used for box mapping. */
  width: number;
  height: number;
  /** Optional crop on the original video (normalized 0–1). */
  region: { x: number; y: number; width: number; height: number } | null;
  method: "camera" | "screen";
  skipped?: boolean;
};

export type RelayMessage = {
  room: string;
  ts: number;
  text: string;
  confidence: number;
  durationMs: number;
  boxes: OcrBox[];
  width: number;
  height: number;
  region: OcrResultPayload["region"];
  method: "camera" | "screen";
};
