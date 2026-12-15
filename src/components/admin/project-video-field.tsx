"use client";

import { useRef, useState } from "react";
import { parseVideoUrl } from "@/lib/media/video";
import { sanitizeSrc } from "@/lib/safe-url";
import { cn } from "@/lib/utils";

type Props = {
  videoUrl?: string;
  videoCaption?: string;
  poster?: string;
  onChange: (next: { videoUrl?: string; videoCaption?: string }) => void;
};

export function ProjectVideoField({
  videoUrl = "",
  videoCaption = "",
  poster,
  onChange,
}: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [urlDraft, setUrlDraft] = useState(videoUrl);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState("");

  const parsed = parseVideoUrl(videoUrl);
  const draftParsed = urlDraft.trim() ? parseVideoUrl(urlDraft) : null;
  const draftFeedback =
    urlDraft.trim() === ""
      ? ""
      : draftParsed
        ? draftParsed.kind === "file"
          ? "Video đã tải lên (MP4/WebM)."
          : draftParsed.kind === "youtube"
            ? "Liên kết YouTube hợp lệ."
            : "Liên kết Vimeo hợp lệ."
        : "URL không hợp lệ — chỉ nhận MP4/WebM đã tải, YouTube hoặc Vimeo.";

  function applyUrl(next: string) {
    setUrlDraft(next);
    const trimmed = next.trim();
    if (!trimmed) {
      setError("");
      onChange({ videoUrl: undefined, videoCaption: videoCaption || undefined });
      return;
    }
    if (!parseVideoUrl(trimmed)) {
      setError("URL video không hợp lệ.");
      return;
    }
    setError("");
    onChange({ videoUrl: trimmed, videoCaption: videoCaption || undefined });
  }

  function clearVideo() {
    setUrlDraft("");
    setError("");
    setProgress(0);
    onChange({ videoUrl: undefined, videoCaption: undefined });
    if (inputRef.current) inputRef.current.value = "";
  }

  function uploadFile(file: File | null) {
    if (!file) return;
    setBusy(true);
    setError("");
    setProgress(0);

    const body = new FormData();
    body.append("file", file);

    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/admin/upload-video");
    xhr.responseType = "json";
    xhr.upload.onprogress = (event) => {
      if (!event.lengthComputable) return;
      setProgress(Math.round((event.loaded / event.total) * 100));
    };
    xhr.onload = () => {
      setBusy(false);
      const data = (xhr.response ?? {}) as { url?: string; error?: string };
      if (xhr.status >= 200 && xhr.status < 300 && data.url) {
        setUrlDraft(data.url);
        setError("");
        onChange({
          videoUrl: data.url,
          videoCaption: videoCaption || undefined,
        });
        setProgress(100);
      } else {
        setError(data.error || "Tải video thất bại.");
        setProgress(0);
      }
      if (inputRef.current) inputRef.current.value = "";
    };
    xhr.onerror = () => {
      setBusy(false);
      setProgress(0);
      setError("Không kết nối được máy chủ khi tải video.");
      if (inputRef.current) inputRef.current.value = "";
    };
    xhr.send(body);
  }

  return (
    <div className="mt-4 space-y-3 border border-border bg-[#F8FAFB] p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-sm font-medium text-steel">Video dự án</p>
          <p className="text-xs text-muted-foreground">
            MP4 / WebM, tối đa 80 MB — hoặc dán liên kết YouTube / Vimeo.
          </p>
        </div>
        {videoUrl ? (
          <button
            type="button"
            onClick={clearVideo}
            className="text-sm text-destructive hover:underline"
          >
            Xóa video
          </button>
        ) : null}
      </div>

      <div className="flex flex-wrap gap-2">
        <label className="inline-flex cursor-pointer items-center border border-border bg-white px-3 py-2 text-sm hover:border-brand/40">
          {busy ? `Đang tải… ${progress}%` : "Tải video lên"}
          <input
            ref={inputRef}
            type="file"
            accept="video/mp4,video/webm,.mp4,.webm"
            className="hidden"
            disabled={busy}
            onChange={(e) => uploadFile(e.target.files?.[0] ?? null)}
          />
        </label>
      </div>

      {busy || progress > 0 ? (
        <div className="h-2 w-full overflow-hidden border border-border bg-white">
          <div
            className="h-full bg-brand transition-[width]"
            style={{ width: `${Math.min(100, progress)}%` }}
          />
        </div>
      ) : null}

      <div className="space-y-1.5">
        <label className="text-xs font-medium text-muted-foreground">
          Liên kết YouTube / Vimeo hoặc URL video đã tải
        </label>
        <input
          className="h-10 w-full border border-input bg-white px-2.5 text-sm"
          value={urlDraft}
          onChange={(e) => applyUrl(e.target.value)}
          placeholder="https://youtu.be/… hoặc /api/uploads/videos/…"
        />
        {draftFeedback ? (
          <p
            className={cn(
              "text-xs",
              draftParsed ? "text-brand-deep" : "text-destructive",
            )}
          >
            {draftFeedback}
          </p>
        ) : null}
      </div>

      <div className="space-y-1.5">
        <label className="text-xs font-medium text-muted-foreground">
          Chú thích video (tuỳ chọn)
        </label>
        <input
          className="h-10 w-full border border-input bg-white px-2.5 text-sm"
          value={videoCaption}
          onChange={(e) =>
            onChange({
              videoUrl: videoUrl || undefined,
              videoCaption: e.target.value || undefined,
            })
          }
          placeholder="Mô tả ngắn hiển thị dưới video"
          maxLength={300}
        />
      </div>

      {parsed ? (
        <div className="overflow-hidden border border-border bg-[#0C161D]">
          <div className="relative aspect-video w-full">
            {parsed.kind === "file" ? (
              // eslint-disable-next-line jsx-a11y/media-has-caption
              <video
                key={parsed.url}
                className="h-full w-full object-contain"
                controls
                playsInline
                preload="metadata"
                poster={poster ? sanitizeSrc(poster) : undefined}
                src={parsed.url}
              />
            ) : (
              <iframe
                key={parsed.embedUrl}
                title="Xem trước video"
                src={parsed.embedUrl}
                className="h-full w-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                allowFullScreen
                referrerPolicy="strict-origin-when-cross-origin"
              />
            )}
          </div>
        </div>
      ) : null}

      {error ? (
        <p className="text-sm text-destructive" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
