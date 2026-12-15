import { createHash, createHmac, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";
import {
  ensureAdminUsersBootstrapped,
  getUserById,
} from "@/lib/admin-users/store";
import type { AdminRole, AdminUser, PublicAdminUser } from "@/lib/admin-users/types";
import { toPublicUser } from "@/lib/admin-users/types";

export const ADMIN_SESSION_COOKIE = "tbtech_admin_session";
export const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days

export type SessionPayload = {
  userId: string;
  username: string;
  role: AdminRole;
  sessionVersion: number;
  iat: number;
  exp: number;
};

/** Signing secret: SESSION_SECRET preferred, else ADMIN_PASSWORD. */
export function getSessionSecret(): string | null {
  const value =
    process.env.SESSION_SECRET?.trim() || process.env.ADMIN_PASSWORD?.trim();
  return value ? value : null;
}

function sessionSigningKey(): Buffer | null {
  const secret = getSessionSecret();
  if (!secret) return null;
  return createHash("sha256")
    .update(`tbtech-admin-session-v2:${secret}`, "utf8")
    .digest();
}

function encodePayload(payload: SessionPayload): string {
  return Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
}

function decodePayload(raw: string): SessionPayload | null {
  try {
    const json = Buffer.from(raw, "base64url").toString("utf8");
    const data = JSON.parse(json) as SessionPayload;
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

function sign(value: string): string | null {
  const key = sessionSigningKey();
  if (!key) return null;
  return createHmac("sha256", key).update(value).digest("hex");
}

export function createSessionToken(user: AdminUser): string | null {
  if (!sessionSigningKey()) return null;
  const iat = Date.now();
  const payload: SessionPayload = {
    userId: user.id,
    username: user.username,
    role: user.role,
    sessionVersion: user.sessionVersion,
    iat,
    exp: iat + SESSION_TTL_MS,
  };
  const encoded = encodePayload(payload);
  const sig = sign(encoded);
  if (!sig) return null;
  return `${encoded}.${sig}`;
}

/** HMAC + expiry only (no DB). Used by edge and as first pass. */
export function verifySessionTokenShape(
  token: string | undefined | null,
): SessionPayload | null {
  if (!token) return null;
  if (!getSessionSecret()) return null;
  const dot = token.indexOf(".");
  if (dot <= 0) return null;
  const encoded = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  if (!encoded || !sig) return null;
  const expected = sign(encoded);
  if (!expected) return null;
  try {
    const a = Buffer.from(sig);
    const b = Buffer.from(expected);
    if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  } catch {
    return null;
  }
  const payload = decodePayload(encoded);
  if (!payload) return null;
  if (!Number.isFinite(payload.exp) || Date.now() > payload.exp) return null;
  return payload;
}

/** Full verification against user store (active + sessionVersion + role). */
export async function resolveSessionUser(
  token: string | undefined | null,
): Promise<AdminUser | null> {
  const payload = verifySessionTokenShape(token);
  if (!payload) return null;

  const boot = await ensureAdminUsersBootstrapped();
  if (!boot.ready) return null;

  const user = await getUserById(payload.userId);
  if (!user || !user.active) return null;
  if (user.sessionVersion !== payload.sessionVersion) return null;
  return user;
}

export async function getCurrentAdminUser(): Promise<AdminUser | null> {
  const jar = await cookies();
  return resolveSessionUser(jar.get(ADMIN_SESSION_COOKIE)?.value);
}

export async function getCurrentPublicAdminUser(): Promise<PublicAdminUser | null> {
  const user = await getCurrentAdminUser();
  return user ? toPublicUser(user) : null;
}

export async function isAdminAuthenticated() {
  return (await getCurrentAdminUser()) !== null;
}

export async function requireAuthUser(): Promise<
  | { ok: true; user: AdminUser }
  | { ok: false; status: 401 | 503; error: string }
> {
  const boot = await ensureAdminUsersBootstrapped();
  if (!boot.ready) {
    return {
      ok: false,
      status: 503,
      error: boot.reason || "Hệ thống tài khoản chưa sẵn sàng.",
    };
  }
  const user = await getCurrentAdminUser();
  if (!user) {
    return { ok: false, status: 401, error: "Unauthorized" };
  }
  return { ok: true, user };
}

export async function requireRole(
  role: AdminRole,
): Promise<
  | { ok: true; user: AdminUser }
  | { ok: false; status: 401 | 403 | 503; error: string }
> {
  const auth = await requireAuthUser();
  if (!auth.ok) return auth;
  if (role === "admin" && auth.user.role !== "admin") {
    return { ok: false, status: 403, error: "Không có quyền thực hiện thao tác này." };
  }
  return auth;
}
