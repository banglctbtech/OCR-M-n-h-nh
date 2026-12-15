"use client";

import { AdminShell } from "@/components/admin/admin-shell";
import { ImageField } from "@/components/admin/image-field";
import { useAdminContent } from "@/hooks/use-admin-content";
import { IMAGE_SLOTS } from "@/lib/content/image-display";

export default function AdminAboutPage() {
  const { content, setContent, loading, saving, message, error, save } =
    useAdminContent();

  if (loading || !content) {
    return (
      <AdminShell>
        <p className="text-sm text-muted-foreground">Đang tải…</p>
      </AdminShell>
    );
  }

  const about = content.about;

  function patch<K extends keyof typeof about>(key: K, value: (typeof about)[K]) {
    setContent({ ...content!, about: { ...content!.about, [key]: value } });
  }

  return (
    <AdminShell>
      <h1 className="font-display text-2xl font-semibold">About / Xưởng</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Khối storytelling + ảnh xưởng (độc lập với danh sách Năng lực kỹ thuật).
      </p>
      <div className="mt-6 space-y-4 border border-border bg-white p-5 md:p-6">
        <div className="space-y-1.5">
          <label className="text-sm font-medium">Kicker</label>
          <input
            className="h-10 w-full border border-input px-2.5 text-sm"
            value={about.kicker}
            onChange={(e) => patch("kicker", e.target.value)}
          />
        </div>
        <div className="space-y-1.5">
          <label className="text-sm font-medium">Tiêu đề</label>
          <input
            className="h-10 w-full border border-input px-2.5 text-sm"
            value={about.title}
            onChange={(e) => patch("title", e.target.value)}
          />
        </div>
        <div className="space-y-1.5">
          <label className="text-sm font-medium">Nội dung</label>
          <textarea
            className="min-h-28 w-full border border-input px-2.5 py-2 text-sm"
            value={about.body}
            onChange={(e) => patch("body", e.target.value)}
          />
        </div>
        <div className="space-y-1.5">
          <label className="text-sm font-medium">Bullets (mỗi dòng một ý)</label>
          <textarea
            className="min-h-24 w-full border border-input px-2.5 py-2 font-mono text-sm"
            value={about.bullets.join("\n")}
            onChange={(e) =>
              patch(
                "bullets",
                e.target.value
                  .split("\n")
                  .map((l) => l.trim())
                  .filter(Boolean),
              )
            }
          />
        </div>
        <ImageField
          label="Ảnh"
          value={about.image}
          onChange={(url) => patch("image", url)}
          aspectRatio={IMAGE_SLOTS.about.aspectRatio}
          recommendedWidth={IMAGE_SLOTS.about.recommendedWidth}
          recommendedHeight={IMAGE_SLOTS.about.recommendedHeight}
          slotLabel={IMAGE_SLOTS.about.label}
          imageFit={about.imageFit}
          imagePosition={about.imagePosition}
          onDisplayChange={({ imageFit, imagePosition }) =>
            setContent({
              ...content!,
              about: { ...content!.about, imageFit, imagePosition },
            })
          }
        />
        <div className="space-y-1.5">
          <label className="text-sm font-medium">Alt ảnh</label>
          <input
            className="h-10 w-full border border-input px-2.5 text-sm"
            value={about.imageAlt}
            onChange={(e) => patch("imageAlt", e.target.value)}
          />
        </div>
        <div className="flex flex-wrap items-center gap-3 pt-2">
          <button
            type="button"
            disabled={saving}
            onClick={() => void save(content)}
            className="h-10 bg-brand px-5 text-sm font-semibold text-white hover:bg-brand-deep disabled:opacity-70"
          >
            {saving ? "Đang lưu…" : "Lưu năng lực"}
          </button>
          {message ? <p className="text-sm text-brand-deep">{message}</p> : null}
          {error ? <p className="text-sm text-destructive">{error}</p> : null}
        </div>
      </div>
    </AdminShell>
  );
}
