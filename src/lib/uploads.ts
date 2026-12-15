import path from "path";

/**
 * Runtime upload directory.
 * - Docker / self-host: UPLOADS_DIR=/app/uploads (volume-mounted)
 * - Local / Cursor: defaults to public/uploads for static serving in dev
 */
export function getUploadsDir() {
  const configured = process.env.UPLOADS_DIR?.trim();
  if (configured) return path.resolve(configured);
  return path.join(process.cwd(), "public", "uploads");
}

/** Public URL path returned to the CMS after upload (served by route handlers). */
export function uploadsPublicPath(filename: string) {
  const safe = filename.replace(/^\/+/, "");
  return `/api/uploads/${safe}`;
}

/**
 * Resolve a safe relative path under the uploads dir (blocks path traversal).
 * Allows bare filenames or `videos/<name>`.
 * Returns null when the name is unsafe.
 */
export function safeUploadFilename(raw: string): string | null {
  const normalized = raw.trim().replace(/\\/g, "/").replace(/^\/+/, "");
  if (!normalized || normalized.includes("..") || normalized.includes("\0")) {
    return null;
  }
  const parts = normalized.split("/").filter(Boolean);
  if (parts.length === 1) {
    if (!/^[a-zA-Z0-9._-]+$/.test(parts[0])) return null;
    return parts[0];
  }
  if (
    parts.length === 2 &&
    parts[0] === "videos" &&
    /^[a-zA-Z0-9._-]+$/.test(parts[1])
  ) {
    return `videos/${parts[1]}`;
  }
  return null;
}
