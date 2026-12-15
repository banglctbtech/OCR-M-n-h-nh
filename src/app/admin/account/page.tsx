"use client";

import { FormEvent, useState } from "react";
import { AdminShell } from "@/components/admin/admin-shell";
import { MIN_PASSWORD_LENGTH } from "@/lib/password";

export default function AdminAccountPage() {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setSuccess("");
    try {
      const res = await fetch("/api/admin/account/password", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentPassword,
          newPassword,
          confirmPassword,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error || "Không đổi được mật khẩu");
      setSuccess("Đã đổi mật khẩu. Phiên hiện tại vẫn đăng nhập.");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Lỗi");
    } finally {
      setBusy(false);
    }
  }

  return (
    <AdminShell>
      <h1 className="font-display text-2xl font-semibold">Đổi mật khẩu</h1>
      <p className="mt-2 max-w-xl text-sm text-muted-foreground">
        Mật khẩu mới tối thiểu {MIN_PASSWORD_LENGTH} ký tự. Đổi mật khẩu sẽ thu
        hồi các phiên đăng nhập khác; trình duyệt này được cấp phiên mới ngay.
      </p>

      <form
        onSubmit={onSubmit}
        className="mt-8 max-w-md space-y-4 border border-border bg-white p-6"
      >
        <Field
          id="currentPassword"
          label="Mật khẩu hiện tại"
          type="password"
          autoComplete="current-password"
          value={currentPassword}
          onChange={setCurrentPassword}
        />
        <Field
          id="newPassword"
          label="Mật khẩu mới"
          type="password"
          autoComplete="new-password"
          value={newPassword}
          onChange={setNewPassword}
          minLength={MIN_PASSWORD_LENGTH}
        />
        <Field
          id="confirmPassword"
          label="Nhập lại mật khẩu mới"
          type="password"
          autoComplete="new-password"
          value={confirmPassword}
          onChange={setConfirmPassword}
          minLength={MIN_PASSWORD_LENGTH}
        />

        {error ? (
          <p className="text-sm text-destructive" role="alert">
            {error}
          </p>
        ) : null}
        {success ? (
          <p className="text-sm text-brand-deep" role="status">
            {success}
          </p>
        ) : null}

        <button
          type="submit"
          disabled={busy}
          className="h-11 bg-brand px-5 text-sm font-semibold text-white hover:bg-brand-deep disabled:opacity-70"
        >
          {busy ? "Đang lưu…" : "Cập nhật mật khẩu"}
        </button>
      </form>
    </AdminShell>
  );
}

function Field({
  id,
  label,
  type,
  value,
  onChange,
  autoComplete,
  minLength,
}: {
  id: string;
  label: string;
  type: string;
  value: string;
  onChange: (v: string) => void;
  autoComplete?: string;
  minLength?: number;
}) {
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-steel">
        {label}
      </label>
      <input
        id={id}
        type={type}
        autoComplete={autoComplete}
        value={value}
        minLength={minLength}
        onChange={(e) => onChange(e.target.value)}
        className="mt-1.5 h-11 w-full border border-input px-3 text-sm"
        required
      />
    </div>
  );
}
