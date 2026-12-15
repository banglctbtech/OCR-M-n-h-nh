import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import { sanitizeContentImageDisplay } from "@/lib/content/image-display";
import type { SiteContent } from "@/lib/content/types";
import { getContent, saveContent } from "@/lib/content/store";
import { normalizeSiteContent } from "@/lib/content/normalize";
import { validateSiteContent } from "@/lib/content/validate";
import {
  normalizeVideoCaption,
  parseVideoUrl,
} from "@/lib/media/video";

export const dynamic = "force-dynamic";

function sanitizeProjectVideos(content: SiteContent): SiteContent {
  return {
    ...content,
    projects: content.projects.map((project) => {
      const next = { ...project };
      if (next.videoUrl !== undefined) {
        const trimmed = String(next.videoUrl).trim();
        if (!trimmed) {
          delete next.videoUrl;
        } else {
          const parsed = parseVideoUrl(trimmed);
          next.videoUrl = parsed
            ? parsed.kind === "file"
              ? parsed.url
              : parsed.watchUrl
            : trimmed;
        }
      }
      if (next.videoCaption !== undefined) {
        const caption = normalizeVideoCaption(next.videoCaption);
        if (!caption) delete next.videoCaption;
        else next.videoCaption = caption;
      }
      return next;
    }),
  };
}

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    return NextResponse.json(await getContent());
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Không tải được nội dung.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: SiteContent;
  try {
    body = (await request.json()) as SiteContent;
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const synced = sanitizeProjectVideos(
    sanitizeContentImageDisplay(normalizeSiteContent(body)),
  );
  const validationError = validateSiteContent(synced);
  if (validationError) {
    return NextResponse.json({ error: validationError }, { status: 400 });
  }

  try {
    const saved = await saveContent(synced);
    return NextResponse.json(saved);
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : "Không lưu được nội dung. Thử lại sau.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
