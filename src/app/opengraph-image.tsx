import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";
import { getSiteUrl } from "@/lib/seo";

export const alt =
  "TBTech (Thach Bich Co., Ltd) — Industrial Automation & Precision Engineering";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

async function loadLogoDataUrl(): Promise<string | null> {
  try {
    const file = await readFile(
      path.join(process.cwd(), "public/images/brand/tbtech-badge.png"),
      "base64",
    );
    return `data:image/png;base64,${file}`;
  } catch {
    return null;
  }
}

export default async function OpenGraphImage() {
  const logoSrc = await loadLogoDataUrl();
  const host = new URL(getSiteUrl()).host;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "56px 64px",
          background: "linear-gradient(135deg, #0b1929 0%, #10243a 62%, #15354f 100%)",
          color: "#ffffff",
          position: "relative",
        }}
      >
        {/* Top bar */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderBottom: "1px solid rgba(255,255,255,0.16)",
            paddingBottom: "28px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "18px" }}>
            {logoSrc ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={logoSrc}
                alt="TBTech"
                height={54}
                style={{ height: 54, objectFit: "contain" }}
              />
            ) : (
              <div
                style={{
                  fontSize: 34,
                  fontWeight: 700,
                  letterSpacing: "0.06em",
                  color: "#ffffff",
                }}
              >
                TBTECH
              </div>
            )}
          </div>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              border: "1px solid rgba(52, 199, 116, 0.5)",
              padding: "8px 16px",
              fontSize: 16,
              letterSpacing: "0.18em",
              textTransform: "uppercase",
              color: "#34c774",
            }}
          >
            VIETNAM FDI ENGINEERING
          </div>
        </div>

        {/* Center message */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "20px",
            marginTop: "24px",
            marginBottom: "24px",
          }}
        >
          <div
            style={{
              width: "72px",
              height: "4px",
              background: "#1b8a4b",
            }}
          />
          <div
            style={{
              fontSize: 54,
              fontWeight: 700,
              lineHeight: 1.12,
              letterSpacing: "-0.02em",
              maxWidth: "960px",
            }}
          >
            Industrial Automation &amp; Precision Mechanical Engineering
          </div>
          <div
            style={{
              fontSize: 24,
              lineHeight: 1.45,
              color: "rgba(255,255,255,0.78)",
              maxWidth: "920px",
            }}
          >
            Custom Automation Machinery · Industrial Robotics · Conveyors · AGV/AMR · CNC Machining
          </div>
        </div>

        {/* Footer bar */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderTop: "1px solid rgba(255,255,255,0.16)",
            paddingTop: "24px",
            fontSize: 18,
            color: "rgba(255,255,255,0.68)",
          }}
        >
          <div>THACH BICH CO., LTD · SMART SOLUTIONS. DONE RIGHT.</div>
          <div style={{ color: "#34c774", fontWeight: 600 }}>{host}</div>
        </div>
      </div>
    ),
    {
      ...size,
    },
  );
}
