export const MAX_VIDEO_UPLOAD_BYTES = 80 * 1024 * 1024; // 80 MB
export const MAX_VIDEO_CAPTION_LENGTH = 300;

export type DirectVideoKind = "mp4" | "webm";

export type ParsedVideo =
  | {
      kind: "file";
      url: string;
      ext: DirectVideoKind;
      contentType: "video/mp4" | "video/webm";
    }
  | {
      kind: "youtube";
      id: string;
      embedUrl: string;
      watchUrl: string;
    }
  | {
      kind: "vimeo";
      id: string;
      embedUrl: string;
      watchUrl: string;
    };

const DIRECT_VIDEO_RE =
  /^\/(?:api\/)?uploads\/(?:videos\/)?[a-zA-Z0-9._-]+\.(mp4|webm)$/i;

function youtubeEmbedUrl(id: string): string {
  return `https://www.youtube-nocookie.com/embed/${id}?rel=0`;
}

function vimeoEmbedUrl(id: string): string {
  return `https://player.vimeo.com/video/${id}`;
}

function extractYouTubeId(url: URL): string | null {
  const host = url.hostname.replace(/^www\./, "").toLowerCase();
  if (host === "youtu.be") {
    const id = url.pathname.split("/").filter(Boolean)[0] ?? "";
    return /^[\w-]{6,32}$/.test(id) ? id : null;
  }
  if (host === "youtube.com" || host === "m.youtube.com" || host === "music.youtube.com") {
    if (url.pathname === "/watch") {
      const id = url.searchParams.get("v") ?? "";
      return /^[\w-]{6,32}$/.test(id) ? id : null;
    }
    const parts = url.pathname.split("/").filter(Boolean);
    if (
      (parts[0] === "embed" || parts[0] === "shorts" || parts[0] === "live") &&
      parts[1] &&
      /^[\w-]{6,32}$/.test(parts[1])
    ) {
      return parts[1];
    }
  }
  return null;
}

function extractVimeoId(url: URL): string | null {
  const host = url.hostname.replace(/^www\./, "").toLowerCase();
  if (host === "vimeo.com") {
    const parts = url.pathname.split("/").filter(Boolean);
    // /123456789 or /video/123456789 or /channels/.../123
    const candidate =
      parts[0] === "video" || parts[0] === "channels" || parts[0] === "groups"
        ? parts[parts.length - 1]
        : parts[0];
    return candidate && /^\d{6,12}$/.test(candidate) ? candidate : null;
  }
  if (host === "player.vimeo.com") {
    const parts = url.pathname.split("/").filter(Boolean);
    if (parts[0] === "video" && parts[1] && /^\d{6,12}$/.test(parts[1])) {
      return parts[1];
    }
  }
  return null;
}

/** Parse a CMS videoUrl into a safe playable source, or null if invalid. */
export function parseVideoUrl(raw: string | null | undefined): ParsedVideo | null {
  if (typeof raw !== "string") return null;
  const value = raw.trim();
  if (!value) return null;

  // Reject dangerous schemes / protocol-relative / whitespace tricks early.
  if (/[\s\\\u0000-\u001f]/.test(value)) return null;
  if (/^(javascript|data|vbscript|file):/i.test(value)) return null;
  if (value.startsWith("//")) return null;

  const direct = value.match(DIRECT_VIDEO_RE);
  if (direct) {
    const ext = direct[1].toLowerCase() as DirectVideoKind;
    return {
      kind: "file",
      url: value.startsWith("/uploads/")
        ? value.replace(/^\/uploads\//, "/api/uploads/")
        : value,
      ext,
      contentType: ext === "webm" ? "video/webm" : "video/mp4",
    };
  }

  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return null;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return null;

  const yt = extractYouTubeId(url);
  if (yt) {
    return {
      kind: "youtube",
      id: yt,
      embedUrl: youtubeEmbedUrl(yt),
      watchUrl: `https://www.youtube.com/watch?v=${yt}`,
    };
  }

  const vimeo = extractVimeoId(url);
  if (vimeo) {
    return {
      kind: "vimeo",
      id: vimeo,
      embedUrl: vimeoEmbedUrl(vimeo),
      watchUrl: `https://vimeo.com/${vimeo}`,
    };
  }

  return null;
}

export function isValidVideoUrl(raw: string | null | undefined): boolean {
  if (raw === undefined || raw === null || raw.trim() === "") return true;
  return parseVideoUrl(raw) !== null;
}

export function normalizeVideoCaption(
  raw: string | null | undefined,
): string | undefined {
  if (typeof raw !== "string") return undefined;
  const trimmed = raw.trim().replace(/\s+/g, " ");
  if (!trimmed) return undefined;
  return trimmed.slice(0, MAX_VIDEO_CAPTION_LENGTH);
}

/** Validate MP4 magic: `ftyp` box type at bytes 4..7. */
export function isMp4Magic(header: Buffer): boolean {
  if (header.length < 8) return false;
  return (
    header[4] === 0x66 &&
    header[5] === 0x74 &&
    header[6] === 0x79 &&
    header[7] === 0x70
  );
}

/** Validate WebM/EBML magic: `1A 45 DF A3`. */
export function isWebmMagic(header: Buffer): boolean {
  if (header.length < 4) return false;
  return (
    header[0] === 0x1a &&
    header[1] === 0x45 &&
    header[2] === 0xdf &&
    header[3] === 0xa3
  );
}
