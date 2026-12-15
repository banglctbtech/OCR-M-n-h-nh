/**
 * Allow only safe href/src values for CMS-controlled links and media paths.
 * Rejects javascript:, data:, vbscript:, protocol-relative // URLs,
 * and relative paths that browsers can reinterpret (tabs, backslashes, etc.).
 */
export function isSafeHref(raw: string | null | undefined): boolean {
  if (typeof raw !== "string") return false;
  const url = raw.trim();
  if (!url) return false;

  if (url.startsWith("#")) {
    if (url.startsWith("#//")) return false;
    return !/[\s\\]/.test(url);
  }

  if (url.startsWith("/") && !url.startsWith("//")) {
    // Reject whitespace / backslash tricks (e.g. "/\tevil" → protocol-relative)
    if (/[\s\\\u0000-\u001f]/.test(url)) return false;
    if (/%0[09adAD]|%5[cC]/.test(url)) return false;
    if (url.includes("://")) return false;
    return true;
  }

  try {
    const parsed = new URL(url);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

/** Same rules as href for image paths (relative /uploads or absolute https). */
export function isSafeSrc(raw: string | null | undefined): boolean {
  return isSafeHref(raw);
}

export function sanitizeHref(raw: string | null | undefined, fallback = "#"): string {
  return isSafeHref(raw) ? raw!.trim() : fallback;
}

export function sanitizeSrc(
  raw: string | null | undefined,
  fallback = "/images/hero-factory.jpg",
): string {
  return isSafeSrc(raw) ? raw!.trim() : fallback;
}

/** Same-site /admin path only (for login ?next=). */
export function sanitizeNextPath(
  raw: string | null | undefined,
  fallback = "/admin",
): string {
  if (typeof raw !== "string") return fallback;
  const value = raw.trim();
  if (value.startsWith("//")) return fallback;
  if (value !== "/admin" && !value.startsWith("/admin/")) return fallback;
  if (/[\s\\\u0000-\u001f]/.test(value)) return fallback;
  if (value.includes("://")) return fallback;
  return value;
}
