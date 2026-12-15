import { NextResponse } from "next/server";
import {
  ensureAdminUsersBootstrapped,
  getUserByUsername,
} from "@/lib/admin-users/store";
import { normalizeUsername } from "@/lib/admin-users/types";
import {
  ADMIN_SESSION_COOKIE,
  createSessionToken,
  getSessionSecret,
  SESSION_TTL_MS,
} from "@/lib/auth";
import {
  checkLoginRateLimit,
  getClientIp,
  recordLoginFailure,
  resetLoginFailures,
} from "@/lib/rate-limit";
import { verifyPasswordHash } from "@/lib/password";
import { sessionCookieSecure } from "@/lib/session-cookie";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const boot = await ensureAdminUsersBootstrapped();
  if (!boot.ready) {
    return NextResponse.json(
      { error: boot.reason || "Hệ thống tài khoản chưa sẵn sàng." },
      { status: 503 },
    );
  }

  if (!getSessionSecret()) {
    return NextResponse.json(
      {
        error:
          "Chưa cấu hình SESSION_SECRET hoặc ADMIN_PASSWORD để ký phiên đăng nhập.",
      },
      { status: 503 },
    );
  }

  const ip = getClientIp(request);
  const rateKey = `login:${ip}`;
  const rate = checkLoginRateLimit(rateKey);
  if (!rate.allowed) {
    return NextResponse.json(
      {
        error: `Quá nhiều lần đăng nhập sai. Thử lại sau ${rate.retryAfterSec} giây.`,
      },
      {
        status: 429,
        headers: { "Retry-After": String(rate.retryAfterSec) },
      },
    );
  }

  let username = "";
  let password = "";
  try {
    const body = (await request.json()) as {
      username?: string;
      password?: string;
    };
    username = normalizeUsername(body.username ?? "");
    password = body.password ?? "";
  } catch {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 });
  }

  if (!username || !password) {
    recordLoginFailure(rateKey);
    return NextResponse.json(
      { error: "Tên đăng nhập hoặc mật khẩu không đúng." },
      { status: 401 },
    );
  }

  const user = await getUserByUsername(username);
  const ok =
    !!user &&
    user.active &&
    verifyPasswordHash(password, user.passwordHash);

  if (!ok || !user) {
    recordLoginFailure(rateKey);
    return NextResponse.json(
      { error: "Tên đăng nhập hoặc mật khẩu không đúng." },
      { status: 401 },
    );
  }

  const token = createSessionToken(user);
  if (!token) {
    return NextResponse.json(
      {
        error:
          "Chưa cấu hình SESSION_SECRET hoặc ADMIN_PASSWORD để ký phiên đăng nhập.",
      },
      { status: 503 },
    );
  }

  resetLoginFailures(rateKey);
  const res = NextResponse.json({
    ok: true,
    user: {
      id: user.id,
      username: user.username,
      displayName: user.displayName,
      role: user.role,
    },
  });
  res.cookies.set(ADMIN_SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: sessionCookieSecure(),
    maxAge: Math.floor(SESSION_TTL_MS / 1000),
  });
  return res;
}
