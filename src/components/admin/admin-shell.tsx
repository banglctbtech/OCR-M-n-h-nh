"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { roleLabel, type AdminRole, type PublicAdminUser } from "@/lib/admin-users/types";
import { cn } from "@/lib/utils";

const BASE_NAV = [
  { href: "/admin", label: "Tổng quan", exact: true },
  { href: "/admin/leads", label: "Leads / Phễu" },
  { href: "/admin/hero", label: "Hero" },
  { href: "/admin/solutions", label: "Giải pháp" },
  { href: "/admin/capabilities", label: "Năng lực kỹ thuật" },
  { href: "/admin/industries", label: "Ngành phục vụ" },
  { href: "/admin/projects", label: "Dự án" },
  { href: "/admin/about", label: "About / Xưởng" },
  { href: "/admin/contacts", label: "Liên hệ & báo giá" },
  { href: "/admin/account", label: "Đổi mật khẩu" },
];

const ADMIN_ONLY_NAV = [
  { href: "/admin/integrations", label: "Tích hợp / API" },
];

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<PublicAdminUser | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/admin/me");
        if (!res.ok) {
          if (res.status === 401) {
            router.replace("/admin/login");
          }
          return;
        }
        const data = (await res.json()) as { user?: PublicAdminUser };
        if (!cancelled && data.user) setUser(data.user);
      } catch {
        /* ignore */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [router]);

  async function logout() {
    await fetch("/api/admin/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  }

  const nav = [
    ...BASE_NAV.slice(0, 2),
    ...(user?.role === "admin" ? ADMIN_ONLY_NAV : []),
    ...BASE_NAV.slice(2),
    ...(user?.role === "admin"
      ? [{ href: "/admin/users", label: "Tài khoản" }]
      : []),
  ];

  return (
    <div className="min-h-screen bg-[#F5F7F8] text-steel">
      <header className="border-b border-border bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-5 py-3 md:px-8">
          <div>
            <p className="font-mono text-[0.65rem] tracking-[0.2em] text-brand-deep uppercase">
              TBTech CMS
            </p>
            <p className="font-display text-lg font-semibold">Quản trị nội dung</p>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-sm">
            {user ? (
              <div className="flex items-center gap-2">
                <span className="text-steel">{user.displayName}</span>
                <RoleBadge role={user.role} />
              </div>
            ) : null}
            <a href="/" className="text-muted-foreground hover:text-steel">
              Xem site
            </a>
            <button
              type="button"
              onClick={logout}
              className="border border-border bg-card px-3 py-1.5 hover:border-brand/40"
            >
              Đăng xuất
            </button>
          </div>
        </div>
        <nav className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-5 pb-3 md:px-8">
          {nav.map((item) => {
            const active = "exact" in item && item.exact
              ? pathname === item.href
              : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "shrink-0 border px-3 py-1.5 text-sm transition",
                  active
                    ? "border-brand bg-brand text-white"
                    : "border-transparent bg-transparent text-steel hover:border-border",
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
      </header>
      <main className="mx-auto max-w-6xl px-5 py-8 md:px-8">{children}</main>
    </div>
  );
}

function RoleBadge({ role }: { role: AdminRole }) {
  return (
    <span
      className={cn(
        "border px-2 py-0.5 font-mono text-[0.65rem] tracking-wide uppercase",
        role === "admin"
          ? "border-brand/30 bg-brand/10 text-brand-deep"
          : "border-border bg-[#EEF2F4] text-muted-foreground",
      )}
    >
      {roleLabel(role)}
    </span>
  );
}
