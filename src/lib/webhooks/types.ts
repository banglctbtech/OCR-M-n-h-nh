export type WebhookSettings = {
  enabled: boolean;
  url: string | null;
  signingSecret: string | null;
  lastStatus: string | null;
  lastError: string | null;
  lastTriggeredAt: string | null;
  updatedAt: string;
};

export type WebhookDeliveryResult = {
  ok: boolean;
  status: number | null;
  error: string | null;
};
