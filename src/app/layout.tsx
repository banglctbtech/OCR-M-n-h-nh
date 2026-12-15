import type { Metadata } from "next";
import { Be_Vietnam_Pro, JetBrains_Mono } from "next/font/google";
import { buildDefaultContent } from "@/lib/content/defaults";
import { getContent } from "@/lib/content/store";
import {
  SITE_BRAND_NAME,
  buildOrganizationJsonLd,
  canonicalUrl,
  getSiteUrl,
  serializeJsonLd,
} from "@/lib/seo";
import "./globals.css";

const beVietnam = Be_Vietnam_Pro({
  variable: "--font-be-vietnam",
  subsets: ["vietnamese", "latin"],
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  display: "swap",
});

const DEFAULT_TITLE =
  "Thạch Bích (TBTech) — Tự động hóa công nghiệp & Cơ khí chính xác | Vietnam FDI";
const DEFAULT_DESCRIPTION =
  "Giải pháp máy tự động chuyên dụng, robot công nghiệp, băng tải, AGV/AMR, gia công CNC chính xác và tích hợp hệ thống cho nhà máy FDI tại Việt Nam.";

export const metadata: Metadata = {
  metadataBase: new URL(getSiteUrl()),
  title: {
    default: DEFAULT_TITLE,
    template: "%s | TBTech — Thạch Bích",
  },
  description: DEFAULT_DESCRIPTION,
  alternates: {
    canonical: canonicalUrl("/"),
  },
  openGraph: {
    type: "website",
    locale: "vi_VN",
    alternateLocale: ["en_US"],
    url: canonicalUrl("/"),
    siteName: SITE_BRAND_NAME,
    title: DEFAULT_TITLE,
    description: DEFAULT_DESCRIPTION,
  },
  twitter: {
    card: "summary_large_image",
    title: DEFAULT_TITLE,
    description: DEFAULT_DESCRIPTION,
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const content = await getContent().catch(() => buildDefaultContent());
  const orgJsonLd = buildOrganizationJsonLd(content);

  return (
    <html lang="vi">
      <body
        className={`${beVietnam.className} ${beVietnam.variable} ${jetbrainsMono.variable} antialiased`}
      >
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: serializeJsonLd(orgJsonLd) }}
        />
        {children}
      </body>
    </html>
  );
}
