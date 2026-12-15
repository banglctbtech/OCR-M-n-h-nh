import type { Metadata } from "next";
import { OcrDataTable } from "@/components/ocr/ocr-data-table";

export const metadata: Metadata = {
  title: "Dữ liệu OCR layer/ID",
  description: "Bảng bản ghi OCR ghép cặp layer ↔ ID (SQLite).",
  robots: { index: false, follow: false },
};

export default function OcrDataPage() {
  return <OcrDataTable />;
}
