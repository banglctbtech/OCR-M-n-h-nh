/** Cheap fingerprint to skip OCR when the frame barely changed. */
export function frameFingerprint(imageData: ImageData): string {
  const { data, width, height } = imageData;
  let h1 = 2166136261;
  let h2 = 0;
  // Sample ~1/64 of pixels; FNV-ish mix.
  for (let i = 0; i < data.length; i += 64) {
    const v = data[i] ^ (data[i + 1] << 8) ^ (data[i + 2] << 16);
    h1 ^= v;
    h1 = Math.imul(h1, 16777619);
    h2 = (h2 + data[i] + data[i + 1] + data[i + 2]) >>> 0;
  }
  return `${width}x${height}:${h1 >>> 0}:${h2}`;
}
