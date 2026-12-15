import { createReadStream, promises as fs } from "fs";
import path from "path";
import { Readable } from "stream";
import { NextResponse } from "next/server";
import { getUploadsDir, safeUploadFilename } from "@/lib/uploads";

const CONTENT_TYPES: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
};

const VIDEO_EXTS = new Set([".mp4", ".webm"]);

function parseRange(
  rangeHeader: string,
  size: number,
): { start: number; end: number } | "unsatisfiable" | null {
  const match = /^bytes=(\d*)-(\d*)$/i.exec(rangeHeader.trim());
  if (!match) return null;
  const startRaw = match[1];
  const endRaw = match[2];
  if (startRaw === "" && endRaw === "") return null;

  let start: number;
  let end: number;
  if (startRaw === "") {
    // suffix bytes: bytes=-N
    const suffix = Number(endRaw);
    if (!Number.isFinite(suffix) || suffix <= 0) return "unsatisfiable";
    start = Math.max(0, size - suffix);
    end = size - 1;
  } else {
    start = Number(startRaw);
    end = endRaw === "" ? size - 1 : Number(endRaw);
    if (!Number.isFinite(start) || !Number.isFinite(end)) return "unsatisfiable";
    if (start >= size) return "unsatisfiable";
    if (end >= size) end = size - 1;
    if (start > end) return "unsatisfiable";
  }
  return { start, end };
}

function commonHeaders(contentType: string): Record<string, string> {
  return {
    "Content-Type": contentType,
    "Accept-Ranges": "bytes",
    "Cache-Control": "public, max-age=31536000, immutable",
    "X-Content-Type-Options": "nosniff",
  };
}

export async function serveUploadFile(
  rawName: string,
  request?: Request,
) {
  const name = safeUploadFilename(rawName);
  if (!name) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const filePath = path.join(getUploadsDir(), name);
  let stat: Awaited<ReturnType<typeof fs.stat>>;
  try {
    stat = await fs.stat(filePath);
  } catch {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  if (!stat.isFile()) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const ext = path.extname(name).toLowerCase();
  const contentType = CONTENT_TYPES[ext] ?? "application/octet-stream";
  const size = stat.size;
  const isVideo = VIDEO_EXTS.has(ext);

  // Images: small enough to buffer; videos always stream with Range support.
  if (!isVideo) {
    try {
      const buf = await fs.readFile(filePath);
      return new NextResponse(buf, {
        status: 200,
        headers: {
          ...commonHeaders(contentType),
          "Content-Length": String(buf.byteLength),
        },
      });
    } catch {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
  }

  const rangeHeader = request?.headers.get("range");
  if (rangeHeader) {
    const parsed = parseRange(rangeHeader, size);
    if (parsed === "unsatisfiable") {
      return new NextResponse(null, {
        status: 416,
        headers: {
          ...commonHeaders(contentType),
          "Content-Range": `bytes */${size}`,
        },
      });
    }
    if (parsed) {
      const { start, end } = parsed;
      const chunkSize = end - start + 1;
      const nodeStream = createReadStream(filePath, { start, end });
      const webStream = Readable.toWeb(nodeStream) as ReadableStream;
      return new NextResponse(webStream, {
        status: 206,
        headers: {
          ...commonHeaders(contentType),
          "Content-Range": `bytes ${start}-${end}/${size}`,
          "Content-Length": String(chunkSize),
        },
      });
    }
  }

  const nodeStream = createReadStream(filePath);
  const webStream = Readable.toWeb(nodeStream) as ReadableStream;
  return new NextResponse(webStream, {
    status: 200,
    headers: {
      ...commonHeaders(contentType),
      "Content-Length": String(size),
    },
  });
}
