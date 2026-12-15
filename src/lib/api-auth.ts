import { NextResponse } from "next/server";
import {
  findActiveApiKeyByPlaintext,
  touchApiKeyLastUsed,
} from "@/lib/api-keys/store";
import type { ApiKeyRecord, ApiKeyScope } from "@/lib/api-keys/types";

export type ApiAuthSuccess = {
  ok: true;
  key: ApiKeyRecord;
};

export type ApiAuthFailure = {
  ok: false;
  response: NextResponse;
};

function extractApiKey(request: Request): string | null {
  const header = request.headers.get("authorization")?.trim() || "";
  if (/^bearer\s+/i.test(header)) {
    return header.replace(/^bearer\s+/i, "").trim() || null;
  }
  const xKey = request.headers.get("x-api-key")?.trim();
  return xKey || null;
}

export async function requireApiKey(
  request: Request,
  requiredScope?: ApiKeyScope | ApiKeyScope[],
): Promise<ApiAuthSuccess | ApiAuthFailure> {
  const plaintext = extractApiKey(request);
  if (!plaintext) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Missing API key", code: "unauthorized" },
        { status: 401 },
      ),
    };
  }

  const key = await findActiveApiKeyByPlaintext(plaintext);
  if (!key) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Invalid or revoked API key", code: "unauthorized" },
        { status: 401 },
      ),
    };
  }

  const needed = requiredScope
    ? Array.isArray(requiredScope)
      ? requiredScope
      : [requiredScope]
    : [];
  if (needed.length && !needed.every((s) => key.scopes.includes(s))) {
    return {
      ok: false,
      response: NextResponse.json(
        {
          error: "API key missing required scope",
          code: "forbidden",
          required: needed,
        },
        { status: 403 },
      ),
    };
  }

  void touchApiKeyLastUsed(key.id);

  return { ok: true, key };
}
