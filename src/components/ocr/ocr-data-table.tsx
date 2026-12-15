"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import type { OcrDbRecord } from "@/lib/ocr/sqlite-store";
import { publishOcrToRelay } from "@/lib/ocr/publish-client";
import { cn } from "@/lib/utils";

export function OcrDataTable() {
  const [rows, setRows] = useState<OcrDbRecord[]>([]);
  const [backend, setBackend] = useState<string>("");
  const [token, setToken] = useState("");
  const [room, setRoom] = useState("default");
  const [error, setError] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  const headers = useCallback(() => {
    return token.trim()
      ? { "x-ocr-relay-token": token.trim() }
      : ({} as Record<string, string>);
  }, [token]);

  const refresh = useCallback(async () => {
    setError(null);
    try {
      const res = await fetch("/api/ocr-records?limit=300", {
        headers: headers(),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        rows?: OcrDbRecord[];
        backend?: string;
      };
      if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
      setRows(data.rows || []);
      setBackend(data.backend || "");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không tải được DB");
    }
  }, [headers]);

  useEffect(() => {
    void refresh();
    const id = window.setInterval(() => void refresh(), 4000);
    return () => window.clearInterval(id);
  }, [refresh]);

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <header className="mb-6">
        <p className="text-sm font-medium text-sky-700">Cơ sở dữ liệu OCR</p>
        <h1 className="text-3xl font-bold text-slate-900">Bản ghi layer ↔ ID</h1>
        <p className="mt-2 text-slate-600">
          Self-host dùng SQLite (volume Docker). Cursor preview có thể chỉ ghi
          được file tạm / JSON fallback — nên kiểm tra dòng backend bên dưới.{" "}
          <Link href="/ocr" className="text-sky-700 underline">
            Quay lại /ocr
          </Link>
        </p>
      </header>

      <section className="mb-4 flex flex-wrap items-end gap-3 rounded-xl border border-slate-200 bg-white p-4">
        <label className="text-xs text-slate-500">
          Token
          <input
            className="mt-1 block rounded-lg border border-slate-200 px-3 py-2 text-sm"
            value={token}
            onChange={(e) => setToken(e.target.value)}
          />
        </label>
        <label className="text-xs text-slate-500">
          Phòng relay
          <input
            className="mt-1 block rounded-lg border border-slate-200 px-3 py-2 text-sm"
            value={room}
            onChange={(e) => setRoom(e.target.value)}
          />
        </label>
        <button
          type="button"
          onClick={() => void refresh()}
          className="rounded-lg bg-slate-900 px-3 py-2 text-sm text-white"
        >
          Làm mới
        </button>
        <a
          href={`/api/ocr-records?format=csv${token ? `&token=${encodeURIComponent(token)}` : ""}`}
          className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
        >
          Export CSV
        </a>
        <a
          href={`/api/ocr-records?limit=1000${token ? `` : ""}`}
          className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
          onClick={async (e) => {
            e.preventDefault();
            const res = await fetch("/api/ocr-records?limit=1000", {
              headers: headers(),
            });
            const data = await res.json();
            const blob = new Blob([JSON.stringify(data.rows || [], null, 2)], {
              type: "application/json",
            });
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = "ocr-records.json";
            a.click();
            URL.revokeObjectURL(url);
          }}
        >
          Export JSON
        </a>
        <button
          type="button"
          className="rounded-lg border border-teal-200 bg-teal-50 px-3 py-2 text-sm text-teal-800"
          onClick={async () => {
            try {
              const text = rows
                .slice(0, 50)
                .map((r) => `${r.layer}\t${r.value_id}\t${r.captured_at}`)
                .join("\n");
              await publishOcrToRelay({
                room,
                token,
                text: text || "(không có bản ghi)",
                confidence: 100,
                durationMs: 0,
                boxes: [],
                width: 0,
                height: 0,
                region: null,
                method: "screen",
              });
              setMsg(`Đã gửi ${Math.min(50, rows.length)} dòng tới /view phòng «${room}»`);
            } catch (err) {
              setError(err instanceof Error ? err.message : "Gửi relay lỗi");
            }
          }}
        >
          Gửi bảng → /view
        </button>
      </section>

      <p className="mb-3 text-xs text-slate-500">
        Backend:{" "}
        <strong className="text-slate-700">{backend || "…"}</strong>
        {" · "}
        Cần nhập token khớp OCR_RELAY_TOKEN trên server.
      </p>
      {error ? (
        <p className="mb-3 text-sm text-red-600" role="alert">
          {error}
        </p>
      ) : null}
      {msg ? <p className="mb-3 text-sm text-emerald-700">{msg}</p> : null}

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
        <table className="min-w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-3 py-2">ID</th>
              <th className="px-3 py-2">Layer</th>
              <th className="px-3 py-2">Value</th>
              <th className="px-3 py-2">Thời gian</th>
              <th className="px-3 py-2">Tin cậy</th>
              <th className="px-3 py-2" />
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="border-t border-slate-100">
                <td className="px-3 py-2 text-slate-400">{r.id}</td>
                <td className="px-3 py-2 font-medium">{r.layer}</td>
                <td className="px-3 py-2 font-mono">{r.value_id}</td>
                <td className="px-3 py-2 text-xs text-slate-500">
                  {new Date(r.captured_at).toLocaleString("vi-VN")}
                </td>
                <td className="px-3 py-2 text-xs">
                  {r.label_confidence.toFixed(0)}% / {r.value_confidence.toFixed(0)}%
                </td>
                <td className="px-3 py-2">
                  <button
                    type="button"
                    className={cn("text-xs text-red-600")}
                    onClick={async () => {
                      const res = await fetch(`/api/ocr-records/${r.id}`, {
                        method: "DELETE",
                        headers: headers(),
                      });
                      if (!res.ok) {
                        const data = (await res.json()) as { error?: string };
                        setError(data.error || "Xóa lỗi");
                        return;
                      }
                      void refresh();
                    }}
                  >
                    Xóa
                  </button>
                </td>
              </tr>
            ))}
            {!rows.length ? (
              <tr>
                <td colSpan={6} className="px-3 py-8 text-center text-slate-400">
                  Chưa có bản ghi — chạy realtime cặp vùng trên /ocr.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </div>
  );
}
