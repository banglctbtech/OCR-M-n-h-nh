"use client";

import { useCallback, useEffect, useState } from "react";
import type { SiteContent } from "@/lib/content/types";

export function useAdminContent() {
  const [content, setContent] = useState<SiteContent | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/admin/content", { cache: "no-store" });
      if (!res.ok) throw new Error("Không tải được nội dung.");
      setContent((await res.json()) as SiteContent);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Lỗi tải");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function save(next: SiteContent) {
    setSaving(true);
    setMessage("");
    setError("");
    try {
      const res = await fetch("/api/admin/content", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(next),
      });
      const raw = await res.text();
      let data: (SiteContent & { error?: string }) | null = null;
      if (raw.trim()) {
        try {
          data = JSON.parse(raw) as SiteContent & { error?: string };
        } catch {
          throw new Error(
            res.ok
              ? "Phản hồi lưu không hợp lệ."
              : `Không lưu được (HTTP ${res.status}).`,
          );
        }
      }
      if (!res.ok) {
        throw new Error(data?.error || `Không lưu được (HTTP ${res.status}).`);
      }
      if (!data) throw new Error("Không lưu được (phản hồi trống).");
      setContent(data);
      setMessage("Đã lưu. Site công khai sẽ phản ánh thay đổi ngay.");
      return data;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Lỗi lưu");
      return null;
    } finally {
      setSaving(false);
    }
  }

  return { content, setContent, loading, saving, message, error, save, load };
}
