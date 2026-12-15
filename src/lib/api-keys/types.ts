export const API_KEY_SCOPES = ["leads:read", "leads:write", "cms:read"] as const;
export type ApiKeyScope = (typeof API_KEY_SCOPES)[number];
export type ApiKeyStatus = "active" | "revoked";

export type ApiKeyRecord = {
  id: string;
  name: string;
  keyPrefix: string;
  keyHash: string;
  scopes: ApiKeyScope[];
  status: ApiKeyStatus;
  createdBy: string | null;
  createdAt: string;
  lastUsedAt: string | null;
  revokedAt: string | null;
};

/** Safe for admin UI — never includes keyHash or plaintext. */
export type PublicApiKey = Omit<ApiKeyRecord, "keyHash">;

export type CreateApiKeyResult = {
  key: PublicApiKey;
  /** Full plaintext key — shown once only. */
  plaintext: string;
};
