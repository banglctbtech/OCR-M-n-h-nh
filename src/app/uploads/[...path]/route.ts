import { serveUploadFile } from "@/lib/serve-upload";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ path: string[] }> };

/** Legacy `/uploads/...` paths (and static public/uploads in dev). */
export async function GET(request: Request, { params }: Params) {
  const { path } = await params;
  return serveUploadFile(path.join("/"), request);
}

export async function HEAD(request: Request, { params }: Params) {
  const { path } = await params;
  const res = await serveUploadFile(path.join("/"), request);
  return new Response(null, { status: res.status, headers: res.headers });
}
