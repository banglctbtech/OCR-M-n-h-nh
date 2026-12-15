"use client";

import { FormEvent, Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { sanitizeNextPath } from "@/lib/safe-url";

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [username, setUsername] = useState("admin");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error || "Đăng nhập thất bại");
      router.push(sanitizeNextPath(params.get("next"), "/admin"));
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Lỗi");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#0C161D] px-5">
      <form
        onSubmit={onSubmit}
        className="w-full max-w-sm border border-white/10 bg-white p-7 shadow-xl"
      >
        <p className="font-mono text-[0.65rem] tracking-[0.22em] text-brand-deep uppercase">
          TBTech CMS
        </p>
        <h1 className="mt-2 font-display text-2xl font-semibold text-steel">
          Đăng nhập quản trị
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Dùng tài khoản được cấp. Tài khoản đầu tiên được tạo tự động từ{" "}
          <code className="font-mono text-xs">ADMIN_PASSWORD</code> khi chưa có
          user nào.
        </p>
        <label
          className="mt-6 block text-sm font-medium text-steel"
          htmlFor="username"
        >
          Tên đăng nhập
        </label>
        <input
          id="username"
          type="text"
          autoComplete="username"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          className="mt-1.5 h-11 w-full border border-input px-3 text-sm"
          required
        />
        <label
          className="mt-4 block text-sm font-medium text-steel"
          htmlFor="password"
        >
          Mật khẩu
        </label>
        <input
          id="password"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="mt-1.5 h-11 w-full border border-input px-3 text-sm"
          required
        />
        {error ? (
          <p className="mt-3 text-sm text-destructive" role="alert">
            {error}
          </p>
        ) : null}
        <button
          type="submit"
          disabled={busy}
          className="mt-5 h-11 w-full bg-brand text-sm font-semibold text-white hover:bg-brand-deep disabled:opacity-70"
        >
          {busy ? "Đang đăng nhập…" : "Đăng nhập"}
        </button>
      </form>
    </div>
  );
}

export default function AdminLoginPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#0C161D] text-white">
          Đang tải…
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
