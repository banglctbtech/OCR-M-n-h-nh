import type { ReactNode } from "react";
import Link from "next/link";

export default function OcrLayout({ children }: { children: ReactNode }) {
  return (
    <div className="ocr-shell min-h-screen text-slate-900">
      <div className="ocr-shell-bg" aria-hidden />
      <nav className="relative z-10 border-b border-white/40 bg-white/50 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
          <Link
            href="/ocr"
            className="text-sm font-semibold tracking-tight text-slate-900"
          >
            OCR màn hình
          </Link>
          <div className="flex gap-4 text-sm text-slate-500">
            <Link href="/ocr/data" className="transition hover:text-slate-800">
              Dữ liệu
            </Link>
            <Link href="/view" className="transition hover:text-slate-800">
              Máy nhận
            </Link>
            <Link href="/" className="transition hover:text-slate-800">
              Trang chủ
            </Link>
          </div>
        </div>
      </nav>
      <div className="relative z-10">{children}</div>
    </div>
  );
}
