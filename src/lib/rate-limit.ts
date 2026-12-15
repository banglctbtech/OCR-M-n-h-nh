type Bucket = {
  failures: number[];
};

const WINDOW_MS = 15 * 60 * 1000;
const MAX_FAILURES = 5;

const buckets = new Map<string, Bucket>();

function prune(bucket: Bucket, now: number) {
  bucket.failures = bucket.failures.filter((t) => now - t < WINDOW_MS);
}

/**
 * Prefer Cloudflare's CF-Connecting-IP (set by the edge, not spoofable by clients).
 * Then X-Real-IP. For X-Forwarded-For, use the rightmost hop (closest to our edge).
 */
export function getClientIp(request: Request): string {
  const cf = request.headers.get("cf-connecting-ip")?.trim();
  if (cf) return cf;

  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;

  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const parts = forwarded
      .split(",")
      .map((p) => p.trim())
      .filter(Boolean);
    const last = parts[parts.length - 1];
    if (last) return last;
  }

  return "unknown";
}

export function checkLoginRateLimit(key: string): {
  allowed: boolean;
  retryAfterSec: number;
} {
  const now = Date.now();
  const bucket = buckets.get(key) ?? { failures: [] };
  prune(bucket, now);
  buckets.set(key, bucket);
  if (bucket.failures.length >= MAX_FAILURES) {
    const oldest = bucket.failures[0] ?? now;
    const retryAfterSec = Math.max(
      1,
      Math.ceil((WINDOW_MS - (now - oldest)) / 1000),
    );
    return { allowed: false, retryAfterSec };
  }
  return { allowed: true, retryAfterSec: 0 };
}

export function recordLoginFailure(key: string) {
  const now = Date.now();
  const bucket = buckets.get(key) ?? { failures: [] };
  prune(bucket, now);
  bucket.failures.push(now);
  buckets.set(key, bucket);
}

export function resetLoginFailures(key: string) {
  buckets.delete(key);
}
