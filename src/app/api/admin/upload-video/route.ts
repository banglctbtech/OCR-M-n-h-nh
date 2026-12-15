import { randomBytes } from "crypto";
import { createWriteStream, promises as fs } from "fs";
import path from "path";
import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import {
  MAX_VIDEO_UPLOAD_BYTES,
  isMp4Magic,
  isWebmMagic,
} from "@/lib/media/video";
import { getUploadsDir, uploadsPublicPath } from "@/lib/uploads";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

const ALLOWED_MIME = new Set(["video/mp4", "video/webm"]);

type VideoKind = "mp4" | "webm";

function detectKind(file: File): VideoKind | null {
  const name = file.name.toLowerCase();
  if (file.type === "video/mp4" || name.endsWith(".mp4")) return "mp4";
  if (file.type === "video/webm" || name.endsWith(".webm")) return "webm";
  return null;
}

async function streamToTempFile(
  file: File,
  dest: string,
  maxBytes: number,
): Promise<Buffer> {
  await fs.mkdir(path.dirname(dest), { recursive: true });
  const reader = file.stream().getReader();
  const ws = createWriteStream(dest);
  const headerChunks: Buffer[] = [];
  let headerLen = 0;
  let written = 0;

  const fail = async (message: string) => {
    ws.destroy();
    await fs.unlink(dest).catch(() => undefined);
    throw new Error(message);
  };

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      written += value.byteLength;
      if (written > maxBytes) {
        await fail("TOO_LARGE");
      }
      const chunk = Buffer.from(value);
      if (headerLen < 16) {
        headerChunks.push(chunk);
        headerLen += chunk.length;
      }
      const ok = ws.write(chunk);
      if (!ok) {
        await new Promise<void>((resolve, reject) => {
          ws.once("drain", () => resolve());
          ws.once("error", reject);
        });
      }
    }
    await new Promise<void>((resolve, reject) => {
      ws.end(() => resolve());
      ws.on("error", reject);
    });
  } catch (err) {
    ws.destroy();
    await fs.unlink(dest).catch(() => undefined);
    throw err;
  }

  return Buffer.concat(headerChunks).subarray(0, Math.min(16, headerLen));
}

export async function POST(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json(
      { error: "Không đọc được dữ liệu upload. File có thể quá lớn." },
      { status: 400 },
    );
  }

  const file = form.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json(
      { error: "Thiếu file video." },
      { status: 400 },
    );
  }

  const kind = detectKind(file);
  if (!kind) {
    return NextResponse.json(
      { error: "Chỉ nhận video MP4 hoặc WebM." },
      { status: 400 },
    );
  }
  if (file.type && !ALLOWED_MIME.has(file.type) && file.type !== "application/octet-stream") {
    return NextResponse.json(
      { error: "MIME video không hợp lệ. Chỉ nhận video/mp4 hoặc video/webm." },
      { status: 400 },
    );
  }
  if (file.size > MAX_VIDEO_UPLOAD_BYTES) {
    return NextResponse.json(
      { error: "File quá lớn (tối đa 80 MB)." },
      { status: 400 },
    );
  }

  const uploadsRoot = getUploadsDir();
  const videosDir = path.join(uploadsRoot, "videos");
  const name = `${Date.now()}-${randomBytes(6).toString("hex")}.${kind}`;
  const relative = `videos/${name}`;
  const finalPath = path.join(uploadsRoot, relative);
  const tempPath = path.join(videosDir, `.tmp-${name}`);

  try {
    const header = await streamToTempFile(
      file,
      tempPath,
      MAX_VIDEO_UPLOAD_BYTES,
    );
    const magicOk =
      kind === "mp4" ? isMp4Magic(header) : isWebmMagic(header);
    if (!magicOk) {
      await fs.unlink(tempPath).catch(() => undefined);
      return NextResponse.json(
        {
          error:
            "File không phải video hợp lệ (sai định dạng MP4/WebM). Không nhận file giả mạo.",
        },
        { status: 400 },
      );
    }
    await fs.rename(tempPath, finalPath);
    return NextResponse.json({ url: uploadsPublicPath(relative) });
  } catch (err) {
    await fs.unlink(tempPath).catch(() => undefined);
    const message = err instanceof Error ? err.message : "";
    if (message === "TOO_LARGE") {
      return NextResponse.json(
        { error: "File quá lớn (tối đa 80 MB)." },
        { status: 400 },
      );
    }
    return NextResponse.json(
      {
        error:
          "Máy chủ không lưu được video. Kiểm tra quyền ghi thư mục uploads hoặc dung lượng ổ đĩa.",
      },
      { status: 503 },
    );
  }
}
