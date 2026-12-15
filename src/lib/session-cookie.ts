/**
 * Session cookie `secure` flag.
 * - Production (HTTPS via Cloudflare Tunnel): secure cookies.
 * - LAN HTTP smoke-test before tunnel: set ALLOW_INSECURE_HTTP_COOKIE=1.
 */
export function sessionCookieSecure() {
  if (process.env.ALLOW_INSECURE_HTTP_COOKIE === "1") return false;
  return process.env.NODE_ENV === "production";
}
