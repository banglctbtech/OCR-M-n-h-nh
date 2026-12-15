import { NextResponse } from "next/server";
import { createUser, listUsers } from "@/lib/admin-users/store";
import {
  isAdminRole,
  toPublicUser,
  validateUsername,
} from "@/lib/admin-users/types";
import { requireRole } from "@/lib/auth";
import { validatePasswordStrength } from "@/lib/password";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireRole("admin");
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  const users = await listUsers();
  return NextResponse.json({
    users: users.map(toPublicUser),
  });
}

export async function POST(request: Request) {
  const auth = await requireRole("admin");
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  let username = "";
  let displayName = "";
  let roleRaw: unknown;
  let password = "";
  try {
    const body = (await request.json()) as {
      username?: string;
      displayName?: string;
      role?: string;
      password?: string;
    };
    username = body.username ?? "";
    displayName = (body.displayName ?? "").trim();
    roleRaw = body.role;
    password = body.password ?? "";
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const usernameError = validateUsername(username);
  if (usernameError) {
    return NextResponse.json({ error: usernameError }, { status: 400 });
  }
  if (!displayName) {
    return NextResponse.json(
      { error: "Tên hiển thị không được để trống." },
      { status: 400 },
    );
  }
  if (!isAdminRole(roleRaw)) {
    return NextResponse.json(
      { error: "Vai trò phải là admin hoặc editor." },
      { status: 400 },
    );
  }
  const passwordError = validatePasswordStrength(password);
  if (passwordError) {
    return NextResponse.json({ error: passwordError }, { status: 400 });
  }

  try {
    const user = await createUser({
      username,
      displayName,
      role: roleRaw,
      password,
    });
    return NextResponse.json({ user: toPublicUser(user) }, { status: 201 });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Không tạo được tài khoản.";
    const status = message.includes("đã tồn tại") ? 409 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
