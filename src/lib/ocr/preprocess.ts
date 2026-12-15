export type PreprocessOptions = {
  grayscale: boolean;
  contrast: boolean;
};

/** Draw a video/image frame onto a canvas, optionally grayscale + contrast. */
export function drawFrameToCanvas(
  source: CanvasImageSource,
  canvas: HTMLCanvasElement,
  options: PreprocessOptions,
  sourceRect?: { sx: number; sy: number; sw: number; sh: number },
): ImageData {
  const width = sourceRect?.sw
    ? Math.round(sourceRect.sw)
    : "videoWidth" in source && typeof source.videoWidth === "number"
      ? source.videoWidth
      : "width" in source && typeof source.width === "number"
        ? Number(source.width)
        : canvas.width;
  const height = sourceRect?.sh
    ? Math.round(sourceRect.sh)
    : "videoHeight" in source && typeof source.videoHeight === "number"
      ? source.videoHeight
      : "height" in source && typeof source.height === "number"
        ? Number(source.height)
        : canvas.height;

  canvas.width = Math.max(1, width);
  canvas.height = Math.max(1, height);
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) {
    throw new Error("Không tạo được canvas 2D context");
  }

  if (sourceRect) {
    ctx.drawImage(
      source,
      sourceRect.sx,
      sourceRect.sy,
      sourceRect.sw,
      sourceRect.sh,
      0,
      0,
      canvas.width,
      canvas.height,
    );
  } else {
    ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
  }

  if (!options.grayscale && !options.contrast) {
    return ctx.getImageData(0, 0, canvas.width, canvas.height);
  }

  const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const data = imageData.data;
  const contrastFactor = options.contrast ? 1.35 : 1;

  for (let i = 0; i < data.length; i += 4) {
    let r = data[i];
    let g = data[i + 1];
    let b = data[i + 2];

    if (options.grayscale) {
      const gray = 0.299 * r + 0.587 * g + 0.114 * b;
      r = g = b = gray;
    }

    if (options.contrast) {
      r = clampByte(((r / 255 - 0.5) * contrastFactor + 0.5) * 255);
      g = clampByte(((g / 255 - 0.5) * contrastFactor + 0.5) * 255);
      b = clampByte(((b / 255 - 0.5) * contrastFactor + 0.5) * 255);
    }

    data[i] = r;
    data[i + 1] = g;
    data[i + 2] = b;
  }

  ctx.putImageData(imageData, 0, 0);
  return imageData;
}

function clampByte(value: number): number {
  return Math.max(0, Math.min(255, Math.round(value)));
}

export function canvasToDataUrl(canvas: HTMLCanvasElement): string {
  return canvas.toDataURL("image/png");
}
