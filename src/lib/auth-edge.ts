export const ADMIN_SESSION_COOKIE = "tbtech_admin_session";

export type EdgeSessionPayload = {
  userId: string;
  username: string;
  role: "admin" | "editor";
  sessionVersion: number;
  iat: number;
  exp: number;
};

function getSessionSecret(): string | null {
  const value =
    process.env.SESSION_SECRET?.trim() || process.env.ADMIN_PASSWORD?.trim();
  return value ? value : null;
}

async function sessionSigningKey(): Promise<CryptoKey | null> {
  const secret = getSessionSecret();
  if (!secret) return null;
  const material = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(`tbtech-admin-session-v2:${secret}`),
  );
  return crypto.subtle.importKey(
    "raw",
    material,
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
}

async function hmacHex(value: string): Promise<string | null> {
  const key = await sessionSigningKey();
  if (!key) return null;
  const sig = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(value),
  );
  return [...new Uint8Array(sig)]
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function decodeBase64Url(raw: string): string | null {
  try {
    const padded = raw.replace(/-/g, "+").replace(/_/g, "/");
    const pad = padded.length % 4 === 0 ? "" : "=".repeat(4 - (padded.length % 4));
    return atob(padded + pad);
  } catch {
    return null;
  }
}

function decodePayload(raw: string): EdgeSessionPayload | null {
  const json = decodeBase64Url(raw);
  if (!json) return null;
  try {
    const data = JSON.parse(json) as EdgeSessionPayload;
    if (
      typeof data.userId !== "string" ||
      typeof data.username !== "string" ||
      (data.role !== "admin" && data.role !== "editor") ||
      typeof data.sessionVersion !== "number" ||
      typeof data.iat !== "number" ||
      typeof data.exp !== "number"
    ) {
      return null;
    }
    return data;
  } catch {
    return null;
  }
}

export async function verifySessionToken(
  token: string | undefined | null,
): Promise<boolean> {
  return (await decodeSessionToken(token)) !== null;
}

export async function decodeSessionToken(
  token: string | undefined | null,
): Promise<EdgeSessionPayload | null> {
  if (!token) return null;
  if (!getSessionSecret()) return null;
  const dot = token.indexOf(".");
  if (dot <= 0) return null;
  const encoded = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  if (!encoded || !sig) return null;
  const expected = await hmacHex(encoded);
  if (!expected || expected !== sig) return null;
  const payload = decodePayload(encoded);
  if (!payload) return null;
  if (!Number.isFinite(payload.exp) || Date.now() > payload.exp) return null;
  return payload;
}
