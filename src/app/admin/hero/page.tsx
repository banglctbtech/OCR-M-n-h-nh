"use client";

import { AdminShell } from "@/components/admin/admin-shell";
import { ImageField } from "@/components/admin/image-field";
import { useAdminContent } from "@/hooks/use-admin-content";
import { IMAGE_SLOTS } from "@/lib/content/image-display";

export default function AdminHeroPage() {
  const { content, setContent, loading, saving, message, error, save } =
    useAdminContent();

  if (loading || !content) {
    return (
      <AdminShell>
        <p className="text-sm text-muted-foreground">Đang tải…</p>
      </AdminShell>
    );
  }

  const hero = content.hero;

  function patch<K extends keyof typeof hero>(key: K, value: (typeof hero)[K]) {
    setContent({ ...content!, hero: { ...content!.hero, [key]: value } });
  }

  return (
    <AdminShell>
      <h1 className="font-display text-2xl font-semibold">Hero</h1>
      <div className="mt-6 space-y-4 border border-border bg-white p-5 md:p-6">
        {(
          [
            ["brandName", "Tên thương hiệu"],
            ["brandTag", "Tag / TBTECH"],
            ["headline", "Tiêu đề chính"],
            ["supporting", "Đoạn hỗ trợ"],
            ["primaryCtaLabel", "CTA chính — nhãn"],
            ["primaryCtaHref", "CTA chính — liên kết"],
            ["secondaryCtaLabel", "CTA phụ — nhãn"],
            ["secondaryCtaHref", "CTA phụ — liên kết"],
            ["imageAlt", "Alt ảnh nền"],
          ] as const
        ).map(([key, label]) => (
          <div key={key} className="space-y-1.5">
            <label className="text-sm font-medium">{label}</label>
            {key === "supporting" || key === "headline" ? (
              <textarea
                className="min-h-20 w-full border border-input px-2.5 py-2 text-sm"
                value={hero[key]}
                onChange={(e) => patch(key, e.target.value)}
              />
            ) : (
              <input
                className="h-10 w-full border border-input px-2.5 text-sm"
                value={hero[key]}
                onChange={(e) => patch(key, e.target.value)}
              />
            )}
          </div>
        ))}
        <ImageField
          label="Ảnh nền hero"
          value={hero.image}
          onChange={(url) => patch("image", url)}
          aspectRatio={IMAGE_SLOTS.hero.aspectRatio}
          recommendedWidth={IMAGE_SLOTS.hero.recommendedWidth}
          recommendedHeight={IMAGE_SLOTS.hero.recommendedHeight}
          slotLabel={IMAGE_SLOTS.hero.label}
          imageFit={hero.imageFit}
          imagePosition={hero.imagePosition}
          onDisplayChange={({ imageFit, imagePosition }) =>
            setContent({
              ...content!,
              hero: { ...content!.hero, imageFit, imagePosition },
            })
          }
        />
        <div className="flex flex-wrap items-center gap-3 pt-2">
          <button
            type="button"
            disabled={saving}
            onClick={() => void save(content)}
            className="h-10 bg-brand px-5 text-sm font-semibold text-white hover:bg-brand-deep disabled:opacity-70"
          >
            {saving ? "Đang lưu…" : "Lưu hero"}
          </button>
          {message ? <p className="text-sm text-brand-deep">{message}</p> : null}
          {error ? <p className="text-sm text-destructive">{error}</p> : null}
        </div>
      </div>
    </AdminShell>
  );
}
