import type { Metadata } from "next";
import { OcrViewer } from "@/components/ocr/ocr-viewer";

export const metadata: Metadata = {
  title: "Xem OCR trực tiếp",
  description: "Máy nhận — xem chữ OCR realtime qua SSE từ máy gửi.",
  robots: { index: false, follow: false },
};

type Props = {
  searchParams: Promise<{ room?: string }>;
};

export default async function ViewPage({ searchParams }: Props) {
  const params = await searchParams;
  const room = params.room?.trim() || "default";
  return <OcrViewer initialRoom={room} />;
}
