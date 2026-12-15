"use client";

import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type Dispatch,
  type ReactNode,
  type RefObject,
  type SetStateAction,
} from "react";
import Link from "next/link";
import {
  Camera,
  Check,
  Copy,
  MonitorUp,
  Radio,
  RefreshCw,
  SquareDashedMousePointer,
  StopCircle,
  Wand2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  canvasToDataUrl,
  drawFrameToCanvas,
  type PreprocessOptions,
} from "@/lib/ocr/preprocess";
import { ocrNamedRegions } from "@/lib/ocr/capture-regions";
import { frameFingerprint } from "@/lib/ocr/frame-hash";
import { publishOcrToRelay } from "@/lib/ocr/publish-client";
import type { StabilityState } from "@/lib/ocr/pairing";
import type {
  NamedRegion,
  RegionOcrReading,
  RegionPair,
} from "@/lib/ocr/regions";
import { runOcr } from "@/lib/ocr/run-ocr";
import type { OcrBox } from "@/lib/ocr/types";
import { MultiRegionOverlay } from "@/components/ocr/multi-region-overlay";
import { OcrBoxesOverlay } from "@/components/ocr/ocr-boxes-overlay";
import { RegionOverlay, type Region } from "@/components/ocr/region-overlay";
import { RegionWorkspace } from "@/components/ocr/region-workspace";

type MethodKey = "camera" | "screen";

type MethodState = {
  imageUrl: string | null;
  text: string;
  confidence: number | null;
  durationMs: number | null;
  status: string;
  progress: number;
  busy: boolean;
  error: string | null;
  copied: boolean;
  boxes: OcrBox[];
  sourceWidth: number;
  sourceHeight: number;
  videoWidth: number;
  videoHeight: number;
  realtime: boolean;
  lastSkipped: boolean;
};

const emptyState = (): MethodState => ({
  imageUrl: null,
  text: "",
  confidence: null,
  durationMs: null,
  status: "",
  progress: 0,
  busy: false,
  error: null,
  copied: false,
  boxes: [],
  sourceWidth: 0,
  sourceHeight: 0,
  videoWidth: 0,
  videoHeight: 0,
  realtime: false,
  lastSkipped: false,
});

export function OcrDemo() {
  const [preprocess, setPreprocess] = useState<PreprocessOptions>({
    grayscale: false,
    contrast: false,
  });
  const [cropEnabled, setCropEnabled] = useState(false);
  const [multiRegion, setMultiRegion] = useState(true);
  const [namedRegions, setNamedRegions] = useState<NamedRegion[]>([]);
  const [pairs, setPairs] = useState<RegionPair[]>([]);
  const [selectedRegionId, setSelectedRegionId] = useState<string | null>(null);
  const [regionReadings, setRegionReadings] = useState<RegionOcrReading[]>([]);
  const [stability, setStability] = useState<StabilityState>({});
  const [intervalSec, setIntervalSec] = useState(2);
  const [skipUnchanged, setSkipUnchanged] = useState(true);
  const [showBoxes, setShowBoxes] = useState(true);
  const [senderOn, setSenderOn] = useState(false);
  const [room, setRoom] = useState("default");
  const [relayToken, setRelayToken] = useState("");
  const [relayStatus, setRelayStatus] = useState<string | null>(null);
  const [dbStatus, setDbStatus] = useState<string | null>(null);

  const [cameraDevices, setCameraDevices] = useState<MediaDeviceInfo[]>([]);
  const [selectedCameraId, setSelectedCameraId] = useState<string>("");
  const [cameraLive, setCameraLive] = useState(false);
  const [screenLive, setScreenLive] = useState(false);
  const [cameraRegion, setCameraRegion] = useState<Region | null>(null);
  const [screenRegion, setScreenRegion] = useState<Region | null>(null);
  const [camera, setCamera] = useState<MethodState>(emptyState);
  const [screen, setScreen] = useState<MethodState>(emptyState);
  const [workerWarm, setWorkerWarm] = useState(false);

  const cameraVideoRef = useRef<HTMLVideoElement>(null);
  const screenVideoRef = useRef<HTMLVideoElement>(null);
  const cameraStreamRef = useRef<MediaStream | null>(null);
  const screenStreamRef = useRef<MediaStream | null>(null);
  const scratchCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const cameraHashRef = useRef<string>("");
  const screenHashRef = useRef<string>("");
  const cameraBusyRef = useRef(false);
  const screenBusyRef = useRef(false);
  const preprocessRef = useRef(preprocess);
  const cropEnabledRef = useRef(cropEnabled);
  const multiRegionRef = useRef(multiRegion);
  const namedRegionsRef = useRef(namedRegions);
  const pairsRef = useRef(pairs);
  const cameraRegionRef = useRef(cameraRegion);
  const screenRegionRef = useRef(screenRegion);
  const skipUnchangedRef = useRef(skipUnchanged);
  const senderOnRef = useRef(senderOn);
  const roomRef = useRef(room);
  const relayTokenRef = useRef(relayToken);
  const acceptedKeysRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    preprocessRef.current = preprocess;
  }, [preprocess]);
  useEffect(() => {
    cropEnabledRef.current = cropEnabled;
  }, [cropEnabled]);
  useEffect(() => {
    multiRegionRef.current = multiRegion;
  }, [multiRegion]);
  useEffect(() => {
    namedRegionsRef.current = namedRegions;
  }, [namedRegions]);
  useEffect(() => {
    pairsRef.current = pairs;
  }, [pairs]);
  useEffect(() => {
    cameraRegionRef.current = cameraRegion;
  }, [cameraRegion]);
  useEffect(() => {
    screenRegionRef.current = screenRegion;
  }, [screenRegion]);
  useEffect(() => {
    skipUnchangedRef.current = skipUnchanged;
  }, [skipUnchanged]);
  useEffect(() => {
    senderOnRef.current = senderOn;
  }, [senderOn]);
  useEffect(() => {
    roomRef.current = room;
  }, [room]);
  useEffect(() => {
    relayTokenRef.current = relayToken;
  }, [relayToken]);

  const persistRecord = useCallback(
    async (draft: {
      layer: string;
      value_id: string;
      label_confidence: number;
      value_confidence: number;
    }) => {
      const key = `${draft.layer}::${draft.value_id}`;
      if (!draft.value_id || acceptedKeysRef.current.has(key)) return;
      acceptedKeysRef.current.add(key);
      try {
        const res = await fetch("/api/ocr-records", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(relayTokenRef.current
              ? { "x-ocr-relay-token": relayTokenRef.current }
              : {}),
          },
          body: JSON.stringify({
            ...draft,
            token: relayTokenRef.current || undefined,
            method: "multi-region",
            room: roomRef.current,
            captured_at: new Date().toISOString(),
          }),
        });
        const data = (await res.json()) as {
          ok?: boolean;
          error?: string;
          backend?: string;
        };
        if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
        setDbStatus(
          `Đã lưu ${draft.layer}=${draft.value_id} (${data.backend || "db"})`,
        );
        if (senderOnRef.current) {
          await publishOcrToRelay({
            room: roomRef.current,
            token: relayTokenRef.current,
            text: `${draft.layer}\t${draft.value_id}`,
            confidence: draft.value_confidence,
            durationMs: 0,
            boxes: [],
            width: 0,
            height: 0,
            region: null,
            method: "screen",
          });
        }
      } catch (err) {
        acceptedKeysRef.current.delete(key);
        // Browser fallback when API unavailable (e.g. some hosted previews)
        try {
          const raw = localStorage.getItem("ocr-records-local") || "[]";
          const rows = JSON.parse(raw) as Array<typeof draft & { time: string }>;
          rows.unshift({ ...draft, time: new Date().toISOString() });
          localStorage.setItem(
            "ocr-records-local",
            JSON.stringify(rows.slice(0, 500)),
          );
          setDbStatus(
            `API lỗi — đã lưu localStorage: ${draft.layer}=${draft.value_id}`,
          );
        } catch {
          setDbStatus(
            err instanceof Error ? err.message : "Không lưu được bản ghi",
          );
        }
      }
    },
    [],
  );

  const stopCamera = useCallback(() => {
    cameraStreamRef.current?.getTracks().forEach((t) => t.stop());
    cameraStreamRef.current = null;
    if (cameraVideoRef.current) cameraVideoRef.current.srcObject = null;
    setCameraLive(false);
    setCamera((s) => ({ ...s, realtime: false }));
  }, []);

  const stopScreen = useCallback(() => {
    screenStreamRef.current?.getTracks().forEach((t) => t.stop());
    screenStreamRef.current = null;
    if (screenVideoRef.current) screenVideoRef.current.srcObject = null;
    setScreenLive(false);
    setScreen((s) => ({ ...s, realtime: false }));
  }, []);

  useEffect(() => {
    return () => {
      stopCamera();
      stopScreen();
    };
  }, [stopCamera, stopScreen]);

  useEffect(() => {
    let cancelled = false;
    void runOcr(
      (() => {
        const c = document.createElement("canvas");
        c.width = 8;
        c.height = 8;
        return c;
      })(),
    )
      .then(() => {
        if (!cancelled) setWorkerWarm(true);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const refreshCameras = useCallback(async () => {
    if (!navigator.mediaDevices?.enumerateDevices) return;
    const devices = await navigator.mediaDevices.enumerateDevices();
    const cams = devices.filter((d) => d.kind === "videoinput");
    setCameraDevices(cams);
    setSelectedCameraId((prev) => {
      if (prev && cams.some((c) => c.deviceId === prev)) return prev;
      return cams[0]?.deviceId ?? "";
    });
  }, []);

  const startCamera = async () => {
    setCamera((s) => ({ ...s, error: null }));
    try {
      stopCamera();
      const constraints: MediaStreamConstraints = {
        audio: false,
        video: selectedCameraId
          ? { deviceId: { exact: selectedCameraId }, width: { ideal: 1280 } }
          : { facingMode: "environment", width: { ideal: 1280 } },
      };
      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      cameraStreamRef.current = stream;
      if (cameraVideoRef.current) {
        cameraVideoRef.current.srcObject = stream;
        await cameraVideoRef.current.play();
      }
      setCameraLive(true);
      await refreshCameras();
    } catch (err) {
      setCamera((s) => ({
        ...s,
        error:
          err instanceof Error
            ? err.message
            : "Không mở được camera. Hãy cấp quyền truy cập.",
      }));
    }
  };

  const startScreen = async () => {
    setScreen((s) => ({ ...s, error: null }));
    try {
      stopScreen();
      const stream = await navigator.mediaDevices.getDisplayMedia({
        audio: false,
        video: {
          width: { ideal: 1920 },
          height: { ideal: 1080 },
          frameRate: { ideal: 5, max: 15 },
        },
      });
      screenStreamRef.current = stream;
      stream.getVideoTracks()[0]?.addEventListener("ended", () => {
        stopScreen();
      });
      if (screenVideoRef.current) {
        screenVideoRef.current.srcObject = stream;
        await screenVideoRef.current.play();
      }
      setScreenLive(true);
    } catch (err) {
      setScreen((s) => ({
        ...s,
        error:
          err instanceof Error
            ? err.message
            : "Không chia sẻ được màn hình. Người dùng có thể đã hủy.",
      }));
    }
  };

  const getScratch = () => {
    if (!scratchCanvasRef.current) {
      scratchCanvasRef.current = document.createElement("canvas");
    }
    return scratchCanvasRef.current;
  };

  const captureAndOcr = useCallback(
    async (
      method: MethodKey,
      videoRef: RefObject<HTMLVideoElement | null>,
      region: Region | null,
      setState: Dispatch<SetStateAction<MethodState>>,
      busyRef: { current: boolean },
      hashRef: { current: string },
      opts?: { quiet?: boolean },
    ) => {
      const video = videoRef.current;
      if (!video || video.videoWidth === 0) {
        if (!opts?.quiet) {
          setState((s) => ({
            ...s,
            error: "Chưa có khung hình. Hãy bật nguồn trước.",
          }));
        }
        return;
      }
      if (busyRef.current) return;
      busyRef.current = true;

      setState((s) => ({
        ...s,
        busy: true,
        error: null,
        status: opts?.quiet ? "Realtime…" : "Đang chuẩn bị…",
        progress: 0,
        copied: false,
        lastSkipped: false,
        videoWidth: video.videoWidth,
        videoHeight: video.videoHeight,
      }));

      try {
        const canvas = getScratch();
        const vw = video.videoWidth;
        const vh = video.videoHeight;

        // Fingerprint full frame (cheap skip) before multi/single OCR.
        const probe = drawFrameToCanvas(video, canvas, { grayscale: false, contrast: false });
        const fp = frameFingerprint(probe);
        if (skipUnchangedRef.current && fp === hashRef.current) {
          setState((s) => ({
            ...s,
            busy: false,
            status: "Bỏ qua (khung không đổi)",
            lastSkipped: true,
            progress: 1,
          }));
          busyRef.current = false;
          return;
        }
        hashRef.current = fp;

        const regions = namedRegionsRef.current.filter((r) => r.id !== "__draft");
        if (multiRegionRef.current && regions.length > 0) {
          setState((s) => ({
            ...s,
            imageUrl: canvasToDataUrl(canvas),
            status: `OCR ${regions.length} vùng…`,
          }));
          const readings = await ocrNamedRegions(
            video,
            regions,
            pairsRef.current,
            canvas,
          );
          setRegionReadings(readings);
          const summary = readings
            .map((r) => `${r.name}: ${r.empty ? "∅" : r.text}`)
            .join("\n");
          const avgConf =
            readings.reduce((a, r) => a + r.confidence, 0) /
            Math.max(1, readings.length);
          const totalMs = readings.reduce((a, r) => a + r.durationMs, 0);
          setState((s) => ({
            ...s,
            text: summary || "(Không có chữ)",
            confidence: avgConf,
            durationMs: totalMs,
            boxes: [],
            sourceWidth: vw,
            sourceHeight: vh,
            status: "Hoàn tất (multi-region)",
            progress: 1,
            busy: false,
            lastSkipped: false,
          }));
          if (senderOnRef.current && summary.trim()) {
            try {
              await publishOcrToRelay({
                room: roomRef.current,
                token: relayTokenRef.current,
                text: summary,
                confidence: avgConf,
                durationMs: totalMs,
                boxes: [],
                width: vw,
                height: vh,
                region: null,
                method,
              });
              setRelayStatus(`Đã gửi multi-region → «${roomRef.current}»`);
            } catch (err) {
              setRelayStatus(
                err instanceof Error ? err.message : "Gửi relay thất bại",
              );
            }
          }
          return;
        }

        const activeRegion =
          cropEnabledRef.current &&
          region &&
          region.width > 0.02 &&
          region.height > 0.02
            ? region
            : null;
        const sourceRect = activeRegion
          ? {
              sx: activeRegion.x * vw,
              sy: activeRegion.y * vh,
              sw: activeRegion.width * vw,
              sh: activeRegion.height * vh,
            }
          : undefined;

        drawFrameToCanvas(
          video,
          canvas,
          preprocessRef.current,
          sourceRect,
        );

        const imageUrl = canvasToDataUrl(canvas);
        setState((s) => ({ ...s, imageUrl, status: "Đang OCR…" }));

        const result = await runOcr(
          canvas,
          opts?.quiet
            ? undefined
            : (status, progress) => {
                setState((s) => ({
                  ...s,
                  status: statusLabel(status),
                  progress,
                }));
              },
        );

        const text = result.text || "(Không nhận diện được chữ)";
        setState((s) => ({
          ...s,
          text,
          confidence: result.confidence,
          durationMs: result.durationMs,
          boxes: result.boxes,
          sourceWidth: result.width || canvas.width,
          sourceHeight: result.height || canvas.height,
          status: "Hoàn tất",
          progress: 1,
          busy: false,
          lastSkipped: false,
        }));

        if (senderOnRef.current && result.text.trim()) {
          try {
            await publishOcrToRelay({
              room: roomRef.current,
              token: relayTokenRef.current,
              text: result.text,
              confidence: result.confidence,
              durationMs: result.durationMs,
              boxes: result.boxes,
              width: result.width || canvas.width,
              height: result.height || canvas.height,
              region: activeRegion,
              method,
            });
            setRelayStatus(`Đã gửi → phòng «${roomRef.current}»`);
          } catch (err) {
            setRelayStatus(
              err instanceof Error ? err.message : "Gửi relay thất bại",
            );
          }
        }
      } catch (err) {
        setState((s) => ({
          ...s,
          busy: false,
          error:
            err instanceof Error ? err.message : "OCR thất bại. Thử lại sau.",
          status: "",
        }));
      } finally {
        busyRef.current = false;
      }
    },
    [],
  );

  // Realtime loops
  useEffect(() => {
    if (!camera.realtime || !cameraLive) return;
    const tick = () => {
      void captureAndOcr(
        "camera",
        cameraVideoRef,
        cameraRegionRef.current,
        setCamera,
        cameraBusyRef,
        cameraHashRef,
        { quiet: true },
      );
    };
    tick();
    const id = window.setInterval(tick, Math.max(1, intervalSec) * 1000);
    return () => window.clearInterval(id);
  }, [camera.realtime, cameraLive, intervalSec, captureAndOcr]);

  useEffect(() => {
    if (!screen.realtime || !screenLive) return;
    const tick = () => {
      void captureAndOcr(
        "screen",
        screenVideoRef,
        screenRegionRef.current,
        setScreen,
        screenBusyRef,
        screenHashRef,
        { quiet: true },
      );
    };
    tick();
    const id = window.setInterval(tick, Math.max(1, intervalSec) * 1000);
    return () => window.clearInterval(id);
  }, [screen.realtime, screenLive, intervalSec, captureAndOcr]);

  const copyText = async (
    text: string,
    setState: Dispatch<SetStateAction<MethodState>>,
  ) => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setState((s) => ({ ...s, copied: true }));
      window.setTimeout(() => {
        setState((s) => ({ ...s, copied: false }));
      }, 1600);
    } catch {
      setState((s) => ({
        ...s,
        error: "Không sao chép được. Hãy chọn và copy thủ công.",
      }));
    }
  };

  return (
    <div className="ocr-demo mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
      <header className="ocr-hero mb-8 sm:mb-10">
        <p className="mb-2 text-sm font-medium tracking-wide text-sky-700">
          Thử nghiệm OCR trên trình duyệt
        </p>
        <h1 className="text-balance text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
          Đọc chữ từ màn hình
        </h1>
        <p className="mt-3 max-w-2xl text-pretty text-base leading-relaxed text-slate-600 sm:text-lg">
          Vẽ nhiều vùng có tên (nhãn/giá trị), OCR realtime từng vùng, ghép cặp
          layer↔ID, lưu SQLite và xem tại{" "}
          <Link href="/ocr/data" className="font-semibold text-sky-700 underline">
            /ocr/data
          </Link>{" "}
          hoặc relay{" "}
          <Link href="/view" className="font-semibold text-sky-700 underline">
            /view
          </Link>
          .
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-3 text-sm text-slate-500">
          <span
            className={cn(
              "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1",
              workerWarm
                ? "bg-emerald-50 text-emerald-700"
                : "bg-amber-50 text-amber-700",
            )}
          >
            <span
              className={cn(
                "size-1.5 rounded-full",
                workerWarm ? "bg-emerald-500" : "animate-pulse bg-amber-500",
              )}
            />
            {workerWarm ? "Engine OCR sẵn sàng" : "Đang tải model OCR…"}
          </span>
          <span>Ngôn ngữ: vie + eng</span>
        </div>
      </header>

      <section className="mb-4 flex flex-wrap items-center gap-3 rounded-xl border border-slate-200/80 bg-white/70 p-3 shadow-sm backdrop-blur-sm sm:gap-4 sm:p-4">
        <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-slate-700">
          <input
            type="checkbox"
            className="size-4 rounded border-slate-300 text-sky-600 focus:ring-sky-500"
            checked={preprocess.grayscale}
            onChange={(e) =>
              setPreprocess((p) => ({ ...p, grayscale: e.target.checked }))
            }
          />
          <Wand2 className="size-4 text-slate-400" aria-hidden />
          Xám hóa
        </label>
        <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-slate-700">
          <input
            type="checkbox"
            className="size-4 rounded border-slate-300 text-sky-600 focus:ring-sky-500"
            checked={preprocess.contrast}
            onChange={(e) =>
              setPreprocess((p) => ({ ...p, contrast: e.target.checked }))
            }
          />
          Tăng tương phản
        </label>
        <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-slate-700">
          <input
            type="checkbox"
            className="size-4 rounded border-slate-300 text-sky-600 focus:ring-sky-500"
            checked={multiRegion}
            onChange={(e) => setMultiRegion(e.target.checked)}
          />
          <SquareDashedMousePointer
            className="size-4 text-slate-400"
            aria-hidden
          />
          Nhiều vùng (multi-region)
        </label>
        <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-slate-700">
          <input
            type="checkbox"
            className="size-4 rounded border-slate-300 text-sky-600 focus:ring-sky-500"
            checked={cropEnabled}
            disabled={multiRegion}
            onChange={(e) => {
              setCropEnabled(e.target.checked);
              if (!e.target.checked) {
                setCameraRegion(null);
                setScreenRegion(null);
              }
            }}
          />
          Một vùng (cũ)
        </label>
        <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-slate-700">
          <input
            type="checkbox"
            className="size-4 rounded border-slate-300 text-sky-600 focus:ring-sky-500"
            checked={skipUnchanged}
            onChange={(e) => setSkipUnchanged(e.target.checked)}
          />
          Bỏ qua khung không đổi
        </label>
        <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-slate-700">
          <input
            type="checkbox"
            className="size-4 rounded border-slate-300 text-sky-600 focus:ring-sky-500"
            checked={showBoxes}
            onChange={(e) => setShowBoxes(e.target.checked)}
          />
          Hiện hộp chữ
        </label>
        <label className="inline-flex items-center gap-2 text-sm text-slate-700">
          Chu kỳ
          <select
            className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-sm"
            value={intervalSec}
            onChange={(e) => setIntervalSec(Number(e.target.value))}
          >
            <option value={1}>1 giây</option>
            <option value={2}>2 giây</option>
            <option value={3}>3 giây</option>
          </select>
        </label>
      </section>

      <section className="mb-6 rounded-xl border border-slate-200/80 bg-white/70 p-3 shadow-sm backdrop-blur-sm sm:p-4">
        <div className="mb-2 flex flex-wrap items-center gap-2 text-sm font-medium text-slate-800">
          <Radio className="size-4 text-sky-600" aria-hidden />
          Gửi kết quả sang máy khác (relay SSE)
        </div>
        <div className="flex flex-wrap items-end gap-3">
          <label className="flex flex-col gap-1 text-xs text-slate-500">
            Mã phòng
            <input
              value={room}
              onChange={(e) => setRoom(e.target.value || "default")}
              className="rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-800"
              placeholder="default"
            />
          </label>
          <label className="flex min-w-[12rem] flex-1 flex-col gap-1 text-xs text-slate-500">
            Token (bắt buộc — khớp OCR_RELAY_TOKEN)
            <input
              value={relayToken}
              onChange={(e) => setRelayToken(e.target.value)}
              className="rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-800"
              placeholder="nhập token server"
              autoComplete="off"
            />
          </label>
          <label className="inline-flex cursor-pointer items-center gap-2 pb-2 text-sm text-slate-700">
            <input
              type="checkbox"
              className="size-4 rounded border-slate-300 text-sky-600 focus:ring-sky-500"
              checked={senderOn}
              onChange={(e) => setSenderOn(e.target.checked)}
            />
            Bật gửi sau mỗi lần OCR
          </label>
          <Link
            href={`/view?room=${encodeURIComponent(room || "default")}`}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Mở /view
          </Link>
        </div>
        {relayStatus ? (
          <p className="mt-2 text-xs text-slate-500">{relayStatus}</p>
        ) : null}
        {dbStatus ? (
          <p className="mt-1 text-xs text-emerald-700">{dbStatus}</p>
        ) : null}
        <p className="mt-2 text-xs text-slate-500">
          <Link href="/ocr/data" className="underline">
            Mở bảng dữ liệu /ocr/data
          </Link>
        </p>
      </section>

      {multiRegion ? (
        <div className="mb-6">
          <RegionWorkspace
            regions={namedRegions}
            pairs={pairs}
            selectedId={selectedRegionId}
            readings={regionReadings}
            onRegionsChange={setNamedRegions}
            onPairsChange={setPairs}
            onSelect={setSelectedRegionId}
            stability={stability}
            onStabilityChange={setStability}
            onAcceptRecord={(draft) => void persistRecord(draft)}
          />
        </div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-2 lg:gap-8">
        <MethodPanel
          title="Camera"
          subtitle="getUserMedia — webcam"
          icon={<Camera className="size-5" aria-hidden />}
          accent="sky"
          live={cameraLive}
          state={camera}
          region={cameraRegion}
          cropEnabled={cropEnabled && !multiRegion}
          showBoxes={showBoxes}
          multiRegion={multiRegion}
          namedRegions={namedRegions}
          selectedRegionId={selectedRegionId}
          regionReadings={regionReadings}
          onNamedRegionsChange={setNamedRegions}
          onSelectRegion={setSelectedRegionId}
          onRegionChange={setCameraRegion}
          videoRef={cameraVideoRef}
          toolbar={
            <>
              <label className="sr-only" htmlFor="camera-device">
                Chọn camera
              </label>
              <select
                id="camera-device"
                className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 shadow-sm focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-200"
                value={selectedCameraId}
                onChange={(e) => setSelectedCameraId(e.target.value)}
                onFocus={() => void refreshCameras()}
              >
                {cameraDevices.length === 0 ? (
                  <option value="">Camera mặc định</option>
                ) : (
                  cameraDevices.map((d, i) => (
                    <option key={d.deviceId || i} value={d.deviceId}>
                      {d.label || `Camera ${i + 1}`}
                    </option>
                  ))
                )}
              </select>
              {cameraLive ? (
                <button
                  type="button"
                  onClick={stopCamera}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  <StopCircle className="size-4" aria-hidden />
                  Tắt
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => void startCamera()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 px-3 py-2 text-sm font-medium text-white hover:bg-sky-700"
                >
                  <Camera className="size-4" aria-hidden />
                  Bật camera
                </button>
              )}
              <button
                type="button"
                disabled={!cameraLive || camera.busy}
                onClick={() =>
                  void captureAndOcr(
                    "camera",
                    cameraVideoRef,
                    cameraRegion,
                    setCamera,
                    cameraBusyRef,
                    cameraHashRef,
                  )
                }
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <RefreshCw
                  className={cn("size-4", camera.busy && "animate-spin")}
                  aria-hidden
                />
                Chụp & OCR
              </button>
              <button
                type="button"
                disabled={!cameraLive}
                onClick={() =>
                  setCamera((s) => ({ ...s, realtime: !s.realtime }))
                }
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium disabled:opacity-40",
                  camera.realtime
                    ? "bg-amber-500 text-white hover:bg-amber-600"
                    : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50",
                )}
              >
                {camera.realtime ? "Dừng realtime" : "Realtime"}
              </button>
            </>
          }
          onCopy={() => void copyText(camera.text, setCamera)}
        />

        <MethodPanel
          title="Chia sẻ màn hình"
          subtitle="getDisplayMedia — cửa sổ / tab / màn hình"
          icon={<MonitorUp className="size-5" aria-hidden />}
          accent="teal"
          live={screenLive}
          state={screen}
          region={screenRegion}
          cropEnabled={cropEnabled && !multiRegion}
          showBoxes={showBoxes}
          multiRegion={multiRegion}
          namedRegions={namedRegions}
          selectedRegionId={selectedRegionId}
          regionReadings={regionReadings}
          onNamedRegionsChange={setNamedRegions}
          onSelectRegion={setSelectedRegionId}
          onRegionChange={setScreenRegion}
          videoRef={screenVideoRef}
          toolbar={
            <>
              {screenLive ? (
                <button
                  type="button"
                  onClick={stopScreen}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  <StopCircle className="size-4" aria-hidden />
                  Dừng chia sẻ
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => void startScreen()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-3 py-2 text-sm font-medium text-white hover:bg-teal-700"
                >
                  <MonitorUp className="size-4" aria-hidden />
                  Chia sẻ màn hình
                </button>
              )}
              <button
                type="button"
                disabled={!screenLive || screen.busy}
                onClick={() =>
                  void captureAndOcr(
                    "screen",
                    screenVideoRef,
                    screenRegion,
                    setScreen,
                    screenBusyRef,
                    screenHashRef,
                  )
                }
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <RefreshCw
                  className={cn("size-4", screen.busy && "animate-spin")}
                  aria-hidden
                />
                Chụp khung & OCR
              </button>
              <button
                type="button"
                disabled={!screenLive}
                onClick={() =>
                  setScreen((s) => ({ ...s, realtime: !s.realtime }))
                }
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium disabled:opacity-40",
                  screen.realtime
                    ? "bg-amber-500 text-white hover:bg-amber-600"
                    : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50",
                )}
              >
                {screen.realtime ? "Dừng realtime" : "Realtime"}
              </button>
            </>
          }
          onCopy={() => void copyText(screen.text, setScreen)}
        />
      </div>

      <footer className="mt-10 border-t border-slate-200/80 pt-6 text-sm leading-relaxed text-slate-500">
        <p>
          Realtime sẽ chụp theo chu kỳ đã chọn; khung giống nhau có thể bỏ qua.
          Máy gửi giữ camera/màn hình; máy nhận chỉ mở{" "}
          <Link href="/view" className="underline">
            /view
          </Link>{" "}
          cùng mã phòng. Cần HTTPS (ví dụ Tailscale Serve) khi không chạy
          localhost.
        </p>
      </footer>
    </div>
  );
}

function statusLabel(status: string): string {
  const map: Record<string, string> = {
    "loading tesseract core": "Đang tải core…",
    "initializing tesseract": "Khởi tạo…",
    "loading language traineddata": "Tải model ngôn ngữ…",
    "initializing api": "Khởi tạo API…",
    "recognizing text": "Nhận diện chữ…",
  };
  return map[status] ?? status;
}

function MethodPanel({
  title,
  subtitle,
  icon,
  accent,
  live,
  state,
  region,
  cropEnabled,
  showBoxes,
  multiRegion,
  namedRegions,
  selectedRegionId,
  regionReadings,
  onNamedRegionsChange,
  onSelectRegion,
  onRegionChange,
  videoRef,
  toolbar,
  onCopy,
}: {
  title: string;
  subtitle: string;
  icon: ReactNode;
  accent: "sky" | "teal";
  live: boolean;
  state: MethodState;
  region: Region | null;
  cropEnabled: boolean;
  showBoxes: boolean;
  multiRegion: boolean;
  namedRegions: NamedRegion[];
  selectedRegionId: string | null;
  regionReadings: RegionOcrReading[];
  onNamedRegionsChange: (regions: NamedRegion[]) => void;
  onSelectRegion: (id: string | null) => void;
  onRegionChange: (r: Region | null) => void;
  videoRef: RefObject<HTMLVideoElement | null>;
  toolbar: ReactNode;
  onCopy: () => void;
}) {
  const titleId = useId();
  const ring =
    accent === "sky"
      ? "ring-sky-200/80 border-sky-100"
      : "ring-teal-200/80 border-teal-100";
  const badge =
    accent === "sky" ? "bg-sky-50 text-sky-700" : "bg-teal-50 text-teal-700";

  return (
    <section
      aria-labelledby={titleId}
      className={cn(
        "flex flex-col overflow-hidden rounded-2xl border bg-white/90 shadow-sm ring-1 backdrop-blur-sm",
        ring,
      )}
    >
      <div className="border-b border-slate-100 px-4 py-4 sm:px-5">
        <div className="flex items-start gap-3">
          <div
            className={cn(
              "mt-0.5 flex size-9 items-center justify-center rounded-lg",
              badge,
            )}
          >
            {icon}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 id={titleId} className="text-lg font-semibold text-slate-900">
                {title}
              </h2>
              <span
                className={cn(
                  "rounded-md px-2 py-0.5 text-xs font-medium",
                  live
                    ? "bg-emerald-50 text-emerald-700"
                    : "bg-slate-100 text-slate-500",
                )}
              >
                {live ? "Đang xem" : "Chưa bật"}
              </span>
              {state.realtime ? (
                <span className="rounded-md bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-700">
                  Realtime
                </span>
              ) : null}
            </div>
            <p className="mt-0.5 text-sm text-slate-500">{subtitle}</p>
          </div>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">{toolbar}</div>
      </div>

      <div className="relative aspect-video bg-slate-950">
        <video
          ref={videoRef}
          muted
          playsInline
          className="h-full w-full object-contain"
        />
        {!live ? (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-gradient-to-br from-slate-900 via-slate-800 to-slate-950">
            <p className="px-6 text-center text-sm text-slate-400">
              Preview sẽ hiện ở đây sau khi bạn bật nguồn.
            </p>
          </div>
        ) : null}
        {showBoxes && live && !multiRegion ? (
          <OcrBoxesOverlay
            boxes={state.boxes}
            sourceWidth={state.sourceWidth}
            sourceHeight={state.sourceHeight}
            videoWidth={state.videoWidth}
            videoHeight={state.videoHeight}
            region={
              cropEnabled && region && region.width > 0.02 ? region : null
            }
          />
        ) : null}
        {multiRegion ? (
          <MultiRegionOverlay
            enabled={live}
            regions={namedRegions}
            selectedId={selectedRegionId}
            readings={Object.fromEntries(
              regionReadings.map((r) => [r.regionId, r.empty ? "" : r.text]),
            )}
            onChange={onNamedRegionsChange}
            onSelect={onSelectRegion}
          />
        ) : (
          <RegionOverlay
            enabled={cropEnabled && live}
            region={region}
            onChange={onRegionChange}
          />
        )}
      </div>

      {state.error ? (
        <p
          role="alert"
          className="border-t border-red-100 bg-red-50 px-4 py-2 text-sm text-red-700"
        >
          {state.error}
        </p>
      ) : null}

      {state.busy || state.realtime ? (
        <div className="border-t border-slate-100 px-4 py-3">
          <div className="mb-1.5 flex justify-between text-xs text-slate-500">
            <span>
              {state.lastSkipped
                ? "Bỏ qua (khung không đổi)"
                : state.status || (state.realtime ? "Realtime…" : "Đang xử lý…")}
            </span>
            <span>{Math.round(state.progress * 100)}%</span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
            <div
              className={cn(
                "h-full rounded-full transition-all duration-300",
                accent === "sky" ? "bg-sky-500" : "bg-teal-500",
              )}
              style={{ width: `${Math.max(4, state.progress * 100)}%` }}
            />
          </div>
        </div>
      ) : null}

      <div className="grid flex-1 gap-4 border-t border-slate-100 p-4 sm:p-5">
        <div>
          <p className="mb-2 text-xs font-medium uppercase tracking-wide text-slate-400">
            Ảnh đã chụp
          </p>
          {state.imageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={state.imageUrl}
              alt={`Khung hình đã chụp — ${title}`}
              className="max-h-40 w-full rounded-lg border border-slate-200 bg-slate-50 object-contain"
            />
          ) : (
            <div className="flex h-24 items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50 text-sm text-slate-400">
              Chưa chụp
            </div>
          )}
        </div>

        <div>
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
              Văn bản nhận diện (live)
            </p>
            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
              {state.confidence != null ? (
                <span>
                  Độ tin cậy:{" "}
                  <strong className="font-semibold text-slate-700">
                    {state.confidence.toFixed(1)}%
                  </strong>
                </span>
              ) : null}
              {state.durationMs != null ? (
                <span>
                  Thời gian:{" "}
                  <strong className="font-semibold text-slate-700">
                    {(state.durationMs / 1000).toFixed(2)}s
                  </strong>
                </span>
              ) : null}
              <button
                type="button"
                disabled={!state.text}
                onClick={onCopy}
                className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
              >
                {state.copied ? (
                  <Check className="size-3.5 text-emerald-600" aria-hidden />
                ) : (
                  <Copy className="size-3.5" aria-hidden />
                )}
                {state.copied ? "Đã copy" : "Copy"}
              </button>
            </div>
          </div>
          <textarea
            readOnly
            value={state.text}
            placeholder="Kết quả OCR sẽ hiện ở đây…"
            rows={8}
            className="w-full resize-y rounded-lg border border-slate-200 bg-slate-50/80 px-3 py-2 font-mono text-sm leading-relaxed text-slate-800 placeholder:text-slate-400 focus:border-sky-300 focus:outline-none focus:ring-2 focus:ring-sky-100"
          />
        </div>
      </div>
    </section>
  );
}
