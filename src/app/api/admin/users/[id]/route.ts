import { NextResponse } from "next/server";
import {
  countActiveAdmins,
  deleteUser,
  getUserById,
  saveUser,
  setUserPassword,
} from "@/lib/admin-users/store";
import {
  isAdminRole,
  toPublicUser,
  type AdminRole,
} from "@/lib/admin-users/types";
import { requireRole } from "@/lib/auth";
import { validatePasswordStrength } from "@/lib/password";

export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ id: string }> };

async function loadTarget(id: string) {
  const user = await getUserById(id);
  if (!user) {
    return {
      error: NextResponse.json(
        { error: "Không tìm thấy tài khoản." },
        { status: 404 },
      ),
    };
  }
  return { user };
}

export async function PATCH(request: Request, context: RouteContext) {
  const auth = await requireRole("admin");
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { id } = await context.params;
  const loaded = await loadTarget(id);
  if ("error" in loaded) return loaded.error;
  const target = loaded.user;

  let body: {
    role?: string;
    active?: boolean;
    displayName?: string;
    password?: string;
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const nextRole: AdminRole | undefined = body.role
    ? isAdminRole(body.role)
      ? body.role
      : undefined
    : undefined;
  if (body.role !== undefined && nextRole === undefined) {
    return NextResponse.json(
      { error: "Vai trò phải là admin hoặc editor." },
      { status: 400 },
    );
  }

  const nextActive =
    typeof body.active === "boolean" ? body.active : undefined;
  const nextDisplayName =
    typeof body.displayName === "string"
      ? body.displayName.trim()
      : undefined;
  const nextPassword =
    typeof body.password === "string" ? body.password : undefined;

  if (
    nextRole === undefined &&
    nextActive === undefined &&
    nextDisplayName === undefined &&
    nextPassword === undefined
  ) {
    return NextResponse.json(
      { error: "Không có thay đổi nào." },
      { status: 400 },
    );
  }

  if (nextDisplayName !== undefined && !nextDisplayName) {
    return NextResponse.json(
      { error: "Tên hiển thị không được để trống." },
      { status: 400 },
    );
  }

  if (nextPassword !== undefined) {
    const passwordError = validatePasswordStrength(nextPassword);
    if (passwordError) {
      return NextResponse.json({ error: passwordError }, { status: 400 });
    }
  }

  const wouldDemote =
    target.role === "admin" &&
    target.active &&
    ((nextRole === "editor") || nextActive === false);

  if (wouldDemote) {
    const otherAdmins = await countActiveAdmins(target.id);
    if (otherAdmins < 1) {
      return NextResponse.json(
        {
          error:
            "Không thể hạ quyền hoặc khóa admin cuối cùng còn hoạt động.",
        },
        { status: 400 },
      );
    }
  }

  if (
    target.id === auth.user.id &&
    (nextActive === false || (nextRole !== undefined && nextRole !== "admin"))
  ) {
    return NextResponse.json(
      { error: "Không thể tự khóa hoặc tự hạ quyền tài khoản của bạn." },
      { status: 400 },
    );
  }

  let updated = target;
  if (
    nextRole !== undefined ||
    nextActive !== undefined ||
    nextDisplayName !== undefined
  ) {
    updated = await saveUser({
      ...target,
      role: nextRole ?? target.role,
      active: nextActive ?? target.active,
      displayName: nextDisplayName ?? target.displayName,
      // Role/active changes invalidate existing sessions immediately.
      sessionVersion:
        nextRole !== undefined || nextActive !== undefined
          ? target.sessionVersion + 1
          : target.sessionVersion,
    });
  }

  if (nextPassword !== undefined) {
    const withPassword = await setUserPassword(updated.id, nextPassword, {
      bumpSession: true,
    });
    if (!withPassword) {
      return NextResponse.json(
        { error: "Không đặt lại được mật khẩu." },
        { status: 500 },
      );
    }
    updated = withPassword;
  }

  return NextResponse.json({ user: toPublicUser(updated) });
}

export async function DELETE(_request: Request, context: RouteContext) {
  const auth = await requireRole("admin");
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { id } = await context.params;
  const loaded = await loadTarget(id);
  if ("error" in loaded) return loaded.error;
  const target = loaded.user;

  if (target.id === auth.user.id) {
    return NextResponse.json(
      { error: "Không thể tự xóa tài khoản của bạn." },
      { status: 400 },
    );
  }

  if (target.role === "admin" && target.active) {
    const otherAdmins = await countActiveAdmins(target.id);
    if (otherAdmins < 1) {
      return NextResponse.json(
        { error: "Không thể xóa admin cuối cùng còn hoạt động." },
        { status: 400 },
      );
    }
  }

  const deleted = await deleteUser(target.id);
  if (!deleted) {
    return NextResponse.json(
      { error: "Không xóa được tài khoản." },
      { status: 500 },
    );
  }
  return NextResponse.json({ ok: true });
}
