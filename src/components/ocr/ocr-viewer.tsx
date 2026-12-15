"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import type { RelayMessage } from "@/lib/ocr/types";

export function OcrViewer({
  initialRoom = "default",
}: {
  initialRoom?: string;
}) {
  const [room, setRoom] = useState(initialRoom);
  const [token, setToken] = useState("");
  const [connected, setConnected] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [latest, setLatest] = useState<RelayMessage | null>(null);
  const [listeningRoom, setListeningRoom] = useState(initialRoom);

  const streamUrl = useMemo(() => {
    const qs = new URLSearchParams({ room: listeningRoom });
    if (token.trim()) qs.set("token", token.trim());
    return `/api/ocr-relay/stream?${qs.toString()}`;
  }, [listeningRoom, token]);

  useEffect(() => {
    setError(null);
    setConnected(false);
    const es = new EventSource(streamUrl);

    es.addEventListener("hello", () => {
      setConnected(true);
    });
    es.addEventListener("ocr", (ev) => {
      try {
        const data = JSON.parse((ev as MessageEvent).data) as RelayMessage;
        setLatest(data);
      } catch {
        /* ignore */
      }
    });
    es.onerror = () => {
      setConnected(false);
      setError("Mất kết nối SSE — đang thử lại…");
    };

    return () => {
      es.close();
    };
  }, [streamUrl]);

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-12">
      <header className="mb-8">
        <p className="mb-2 text-sm font-medium tracking-wide text-teal-700">
          Máy nhận (viewer)
        </p>
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">
          Xem chữ OCR trực tiếp
        </h1>
        <p className="mt-3 text-slate-600">
          Trang này không dùng camera. Máy gửi chạy{" "}
          <Link href="/ocr" className="font-medium text-sky-700 underline">
            /ocr
          </Link>{" "}
          (bật «Gửi sau mỗi lần OCR»), máy nhận mở trang này cùng mã phòng.
        </p>
      </header>

      <section className="mb-6 flex flex-wrap items-end gap-3 rounded-xl border border-slate-200 bg-white/80 p-4 shadow-sm">
        <label className="flex flex-col gap-1 text-xs text-slate-500">
          Mã phòng
          <input
            value={room}
            onChange={(e) => setRoom(e.target.value)}
            className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
          />
        </label>
        <label className="flex min-w-[12rem] flex-1 flex-col gap-1 text-xs text-slate-500">
          Token (nếu có)
          <input
            value={token}
            onChange={(e) => setToken(e.target.value)}
            className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
            autoComplete="off"
          />
        </label>
        <button
          type="button"
          onClick={() => setListeningRoom(room.trim() || "default")}
          className="rounded-lg bg-teal-600 px-4 py-2 text-sm font-medium text-white hover:bg-teal-700"
        >
          Kết nối
        </button>
        <span
          className={cn(
            "rounded-md px-2.5 py-1 text-xs font-medium",
            connected
              ? "bg-emerald-50 text-emerald-700"
              : "bg-amber-50 text-amber-700",
          )}
        >
          {connected ? `Đang nghe «${listeningRoom}»` : "Chưa kết nối"}
        </span>
      </section>

      {error ? (
        <p role="alert" className="mb-4 text-sm text-amber-700">
          {error}
        </p>
      ) : null}

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <span>
            Nguồn:{" "}
            <strong className="text-slate-700">
              {latest?.method === "screen" ? "Màn hình" : latest ? "Camera" : "—"}
            </strong>
          </span>
          {latest ? (
            <span>
              {new Date(latest.ts).toLocaleTimeString("vi-VN")} · tin cậy{" "}
              {latest.confidence.toFixed(1)}% · {latest.durationMs}ms
            </span>
          ) : null}
        </div>
        <pre className="min-h-[16rem] whitespace-pre-wrap rounded-xl bg-slate-950 p-4 font-mono text-sm leading-relaxed text-emerald-100">
          {latest?.text || "Chờ máy gửi đẩy kết quả OCR…"}
        </pre>
        {latest?.boxes?.length ? (
          <p className="mt-3 text-xs text-slate-500">
            {latest.boxes.length} hộp chữ (boxes) trong khung gần nhất.
          </p>
        ) : null}
      </section>
    </div>
  );
}
