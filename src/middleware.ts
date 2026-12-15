import { NextResponse, type NextRequest } from "next/server";
import {
  ADMIN_SESSION_COOKIE,
  decodeSessionToken,
} from "@/lib/auth-edge";
import { sanitizeNextPath } from "@/lib/safe-url";

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname === "/admin/login") {
    return NextResponse.next();
  }

  const token = request.cookies.get(ADMIN_SESSION_COOKIE)?.value;
  const session = await decodeSessionToken(token);
  if (!session) {
    const login = new URL("/admin/login", request.url);
    const next = sanitizeNextPath(pathname, "/admin");
    login.searchParams.set("next", next);
    return NextResponse.redirect(login);
  }

  // Soft RBAC gate for user-management UI (APIs still enforce fully).
  if (
    (pathname === "/admin/users" || pathname.startsWith("/admin/users/")) &&
    session.role !== "admin"
  ) {
    return NextResponse.redirect(new URL("/admin", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin", "/admin/:path*"],
};
