import type { Metadata } from "next";
import { OcrDemo } from "@/components/ocr/ocr-demo";

export const metadata: Metadata = {
  title: "Đọc chữ từ màn hình (OCR)",
  description:
    "So sánh OCR qua camera và chia sẻ màn hình — Tesseract.js tiếng Việt + English, chạy trên trình duyệt.",
  robots: { index: false, follow: false },
};

export default function OcrPage() {
  return <OcrDemo />;
}
