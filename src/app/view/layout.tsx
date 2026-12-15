import type { ReactNode } from "react";
import Link from "next/link";

export default function ViewLayout({ children }: { children: ReactNode }) {
  return (
    <div className="ocr-shell min-h-screen text-slate-900">
      <div className="ocr-shell-bg" aria-hidden />
      <nav className="relative z-10 border-b border-white/40 bg-white/50 backdrop-blur-md">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-3 sm:px-6">
          <Link
            href="/view"
            className="text-sm font-semibold tracking-tight text-slate-900"
          >
            OCR viewer
          </Link>
          <div className="flex gap-4 text-sm text-slate-500">
            <Link href="/ocr" className="hover:text-slate-800">
              Máy gửi (/ocr)
            </Link>
            <Link href="/" className="hover:text-slate-800">
              Trang chủ
            </Link>
          </div>
        </div>
      </nav>
      <div className="relative z-10">{children}</div>
    </div>
  );
}