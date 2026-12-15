"use client";

import Link from "next/link";
import { AdminShell } from "@/components/admin/admin-shell";
import { useAdminContent } from "@/hooks/use-admin-content";

export default function AdminDashboardPage() {
  const { content, loading, error } = useAdminContent();

  return (
    <AdminShell>
      <h1 className="font-display text-2xl font-semibold">Tổng quan</h1>
      <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
        Chỉnh sửa nội dung marketing preview. Thay đổi lưu vào{" "}
        <code className="font-mono text-xs">data/content.json</code> và hiện
        ngay trên trang công khai.
      </p>

      {loading ? (
        <p className="mt-8 text-sm text-muted-foreground">Đang tải nội dung…</p>
      ) : error ? (
        <p className="mt-8 text-sm text-destructive">{error}</p>
      ) : content ? (
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[
            {
              href: "/admin/leads",
              title: "Leads / Phễu",
              meta: "RFQ → Javis AI → Systeme.io",
            },
            {
              href: "/admin/hero",
              title: "Hero",
              meta: content.hero.headline.slice(0, 60) + "…",
            },
            {
              href: "/admin/solutions",
              title: "Giải pháp",
              meta: `${content.solutions.length} hạng mục`,
            },
            {
              href: "/admin/capabilities",
              title: "Năng lực kỹ thuật",
              meta: `${content.capabilities?.length ?? 0} mục`,
            },
            {
              href: "/admin/industries",
              title: "Ngành phục vụ",
              meta: `${content.industries?.length ?? 0} ngành`,
            },
            {
              href: "/admin/projects",
              title: "Dự án tiêu biểu",
              meta: `${content.projects.length} case`,
            },
            {
              href: "/admin/about",
              title: "About / Xưởng",
              meta: content.about.title.slice(0, 50) + "…",
            },
            {
              href: "/admin/contacts",
              title: "Liên hệ & báo giá",
              meta: content.contact.email,
            },
          ].map((card) => (
            <Link
              key={card.href}
              href={card.href}
              className="border border-border bg-white p-5 transition hover:border-brand/40"
            >
              <p className="font-display text-lg font-semibold">{card.title}</p>
              <p className="mt-2 text-sm text-muted-foreground">{card.meta}</p>
            </Link>
          ))}
          <div className="border border-border bg-white p-5 text-sm text-muted-foreground sm:col-span-2 lg:col-span-1">
            <p className="font-medium text-steel">Cập nhật gần nhất</p>
            <p className="mt-2 font-mono text-xs">
              {new Date(content.updatedAt).toLocaleString("vi-VN")}
            </p>
            <p className="mt-1 font-mono text-xs">v{content.version}</p>
          </div>
        </div>
      ) : null}
    </AdminShell>
  );
}
