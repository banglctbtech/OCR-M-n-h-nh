import { NextResponse } from "next/server";
import { setUserPassword } from "@/lib/admin-users/store";
import { toPublicUser } from "@/lib/admin-users/types";
import {
  ADMIN_SESSION_COOKIE,
  createSessionToken,
  requireAuthUser,
  SESSION_TTL_MS,
} from "@/lib/auth";
import {
  MIN_PASSWORD_LENGTH,
  validatePasswordStrength,
  verifyPasswordHash,
} from "@/lib/password";
import { sessionCookieSecure } from "@/lib/session-cookie";

export const dynamic = "force-dynamic";

export async function PUT(request: Request) {
  const auth = await requireAuthUser();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  let currentPassword = "";
  let newPassword = "";
  let confirmPassword = "";
  try {
    const body = (await request.json()) as {
      currentPassword?: string;
      newPassword?: string;
      confirmPassword?: string;
    };
    currentPassword = body.currentPassword ?? "";
    newPassword = body.newPassword ?? "";
    confirmPassword = body.confirmPassword ?? "";
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  if (!verifyPasswordHash(currentPassword, auth.user.passwordHash)) {
    return NextResponse.json(
      { error: "Mật khẩu hiện tại không đúng." },
      { status: 401 },
    );
  }

  const strengthError = validatePasswordStrength(newPassword);
  if (strengthError) {
    return NextResponse.json({ error: strengthError }, { status: 400 });
  }
  if (newPassword !== confirmPassword) {
    return NextResponse.json(
      { error: "Mật khẩu mới nhập lại không khớp." },
      { status: 400 },
    );
  }
  if (newPassword === currentPassword) {
    return NextResponse.json(
      { error: "Mật khẩu mới phải khác mật khẩu hiện tại." },
      { status: 400 },
    );
  }

  const updated = await setUserPassword(auth.user.id, newPassword, {
    bumpSession: true,
  });
  if (!updated) {
    return NextResponse.json(
      { error: "Không cập nhật được mật khẩu." },
      { status: 500 },
    );
  }

  const token = createSessionToken(updated);
  if (!token) {
    return NextResponse.json(
      { error: "Không tạo được phiên đăng nhập mới." },
      { status: 503 },
    );
  }

  const res = NextResponse.json({
    ok: true,
    user: toPublicUser(updated),
    minPasswordLength: MIN_PASSWORD_LENGTH,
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
