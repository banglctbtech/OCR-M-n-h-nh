export type AdminRole = "admin" | "editor";

export type AdminUser = {
  id: string;
  username: string;
  displayName: string;
  role: AdminRole;
  passwordHash: string;
  active: boolean;
  sessionVersion: number;
  createdAt: string;
  updatedAt: string;
};

export type PublicAdminUser = Omit<AdminUser, "passwordHash">;

export const USERNAME_RE = /^[a-z0-9._-]{3,32}$/;

export function normalizeUsername(raw: string): string {
  return raw.trim().toLowerCase();
}

export function validateUsername(raw: string): string | null {
  const username = normalizeUsername(raw);
  if (!USERNAME_RE.test(username)) {
    return "Tên đăng nhập phải 3–32 ký tự: a-z, 0-9, dấu chấm, gạch dưới hoặc gạch ngang.";
  }
  return null;
}

export function isAdminRole(value: unknown): value is AdminRole {
  return value === "admin" || value === "editor";
}

export function toPublicUser(user: AdminUser): PublicAdminUser {
  const { passwordHash: _omit, ...rest } = user;
  void _omit;
  return rest;
}

export function roleLabel(role: AdminRole): string {
  return role === "admin" ? "Admin" : "Biên tập viên";
}
