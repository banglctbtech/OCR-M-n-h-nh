"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AdminShell } from "@/components/admin/admin-shell";
import {
  roleLabel,
  type AdminRole,
  type PublicAdminUser,
} from "@/lib/admin-users/types";
import { MIN_PASSWORD_LENGTH } from "@/lib/password";

export default function AdminUsersPage() {
  const router = useRouter();
  const [users, setUsers] = useState<PublicAdminUser[]>([]);
  const [meId, setMeId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [username, setUsername] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [role, setRole] = useState<AdminRole>("editor");
  const [password, setPassword] = useState("");
  const [creating, setCreating] = useState(false);

  const load = useCallback(async () => {
    setError("");
    try {
      const [meRes, listRes] = await Promise.all([
        fetch("/api/admin/me"),
        fetch("/api/admin/users"),
      ]);
      if (meRes.status === 401) {
        router.replace("/admin/login");
        return;
      }
      if (listRes.status === 403) {
        router.replace("/admin");
        return;
      }
      if (!listRes.ok) {
        const data = (await listRes.json()) as { error?: string };
        throw new Error(data.error || "Không tải được danh sách tài khoản.");
      }
      const meData = (await meRes.json()) as { user?: PublicAdminUser };
      const listData = (await listRes.json()) as { users?: PublicAdminUser[] };
      setMeId(meData.user?.id ?? null);
      setUsers(listData.users ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Lỗi");
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    void load();
  }, [load]);

  async function onCreate(e: FormEvent) {
    e.preventDefault();
    setCreating(true);
    setMessage("");
    setError("");
    try {
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, displayName, role, password }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error || "Không tạo được tài khoản");
      setUsername("");
      setDisplayName("");
      setRole("editor");
      setPassword("");
      setMessage("Đã thêm tài khoản mới.");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Lỗi");
    } finally {
      setCreating(false);
    }
  }

  async function patchUser(
    id: string,
    body: Record<string, unknown>,
    okMessage: string,
  ) {
    setError("");
    setMessage("");
    const res = await fetch(`/api/admin/users/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = (await res.json()) as { error?: string };
    if (!res.ok) {
      setError(data.error || "Không cập nhật được");
      return;
    }
    setMessage(okMessage);
    await load();
  }

  async function removeUser(id: string) {
    if (!window.confirm("Xóa tài khoản này? Thao tác không hoàn tác.")) return;
    setError("");
    setMessage("");
    const res = await fetch(`/api/admin/users/${id}`, { method: "DELETE" });
    const data = (await res.json()) as { error?: string };
    if (!res.ok) {
      setError(data.error || "Không xóa được");
      return;
    }
    setMessage("Đã xóa tài khoản.");
    await load();
  }

  function resetPassword(id: string, usernameLabel: string) {
    const next = window.prompt(
      `Mật khẩu mới cho “${usernameLabel}” (tối thiểu ${MIN_PASSWORD_LENGTH} ký tự):`,
    );
    if (next == null) return;
    void patchUser(id, { password: next }, "Đã đặt lại mật khẩu.");
  }

  return (
    <AdminShell>
      <h1 className="font-display text-2xl font-semibold">Tài khoản</h1>
      <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
        Quản lý tài khoản CMS. Chỉ Admin mới truy cập trang này. Biên tập viên
        có thể sửa nội dung nhưng không quản lý tài khoản.
      </p>

      {loading ? (
        <p className="mt-8 text-sm text-muted-foreground">Đang tải…</p>
      ) : (
        <>
          {error ? (
            <p className="mt-4 text-sm text-destructive" role="alert">
              {error}
            </p>
          ) : null}
          {message ? (
            <p className="mt-4 text-sm text-brand-deep" role="status">
              {message}
            </p>
          ) : null}

          <section className="mt-8">
            <h2 className="font-display text-lg font-semibold">
              Danh sách tài khoản
            </h2>
            <div className="mt-4 overflow-x-auto border border-border bg-white">
              <table className="min-w-full text-left text-sm">
                <thead className="border-b border-border bg-[#F5F7F8] font-mono text-[0.65rem] tracking-wide text-muted-foreground uppercase">
                  <tr>
                    <th className="px-4 py-3">Tên đăng nhập</th>
                    <th className="px-4 py-3">Tên hiển thị</th>
                    <th className="px-4 py-3">Vai trò</th>
                    <th className="px-4 py-3">Trạng thái</th>
                    <th className="px-4 py-3">Ngày tạo</th>
                    <th className="px-4 py-3">Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((user) => {
                    const isSelf = user.id === meId;
                    return (
                      <tr
                        key={user.id}
                        className="border-b border-border last:border-0"
                      >
                        <td className="px-4 py-3 font-mono text-xs">
                          {user.username}
                        </td>
                        <td className="px-4 py-3">{user.displayName}</td>
                        <td className="px-4 py-3">{roleLabel(user.role)}</td>
                        <td className="px-4 py-3">
                          {user.active ? "Hoạt động" : "Bị khóa"}
                        </td>
                        <td className="px-4 py-3 font-mono text-xs">
                          {new Date(user.createdAt).toLocaleString("vi-VN")}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap gap-2">
                            <button
                              type="button"
                              className="border border-border px-2 py-1 text-xs hover:border-brand/40"
                              onClick={() =>
                                void patchUser(
                                  user.id,
                                  {
                                    role:
                                      user.role === "admin"
                                        ? "editor"
                                        : "admin",
                                  },
                                  "Đã đổi vai trò.",
                                )
                              }
                              disabled={isSelf && user.role === "admin"}
                            >
                              {user.role === "admin"
                                ? "→ Biên tập viên"
                                : "→ Admin"}
                            </button>
                            <button
                              type="button"
                              className="border border-border px-2 py-1 text-xs hover:border-brand/40"
                              onClick={() =>
                                resetPassword(user.id, user.username)
                              }
                            >
                              Đặt lại MK
                            </button>
                            <button
                              type="button"
                              className="border border-border px-2 py-1 text-xs hover:border-brand/40"
                              onClick={() =>
                                void patchUser(
                                  user.id,
                                  { active: !user.active },
                                  user.active
                                    ? "Đã khóa tài khoản."
                                    : "Đã mở khóa tài khoản.",
                                )
                              }
                              disabled={isSelf}
                            >
                              {user.active ? "Khóa" : "Mở khóa"}
                            </button>
                            <button
                              type="button"
                              className="border border-destructive/30 px-2 py-1 text-xs text-destructive hover:border-destructive"
                              onClick={() => void removeUser(user.id)}
                              disabled={isSelf}
                            >
                              Xóa
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          <section className="mt-10 max-w-lg border border-border bg-white p-6">
            <h2 className="font-display text-lg font-semibold">
              Thêm tài khoản mới
            </h2>
            <form onSubmit={onCreate} className="mt-4 space-y-3">
              <label className="block text-sm">
                <span className="font-medium">Tên đăng nhập</span>
                <input
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="mt-1.5 h-10 w-full border border-input px-3 text-sm"
                  placeholder="vd: editor1"
                  required
                />
              </label>
              <label className="block text-sm">
                <span className="font-medium">Tên hiển thị</span>
                <input
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="mt-1.5 h-10 w-full border border-input px-3 text-sm"
                  required
                />
              </label>
              <label className="block text-sm">
                <span className="font-medium">Vai trò</span>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value as AdminRole)}
                  className="mt-1.5 h-10 w-full border border-input px-3 text-sm"
                >
                  <option value="editor">Biên tập viên</option>
                  <option value="admin">Admin</option>
                </select>
              </label>
              <label className="block text-sm">
                <span className="font-medium">Mật khẩu</span>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  minLength={MIN_PASSWORD_LENGTH}
                  className="mt-1.5 h-10 w-full border border-input px-3 text-sm"
                  required
                />
              </label>
              <button
                type="submit"
                disabled={creating}
                className="h-10 bg-brand px-4 text-sm font-semibold text-white hover:bg-brand-deep disabled:opacity-70"
              >
                {creating ? "Đang tạo…" : "Thêm tài khoản"}
              </button>
            </form>
          </section>
        </>
      )}
    </AdminShell>
  );
}
