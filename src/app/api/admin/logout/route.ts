import { NextResponse } from "next/server";
import { bumpSessionVersion } from "@/lib/admin-users/store";
import {
  ADMIN_SESSION_COOKIE,
  getCurrentAdminUser,
} from "@/lib/auth";
import { sessionCookieSecure } from "@/lib/session-cookie";

export const dynamic = "force-dynamic";

export async function POST() {
  const user = await getCurrentAdminUser();
  if (user) {
    await bumpSessionVersion(user.id);
  }

  const res = NextResponse.json({ ok: true });
  res.cookies.set(ADMIN_SESSION_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: sessionCookieSecure(),
    maxAge: 0,
  });
  return res;
}
