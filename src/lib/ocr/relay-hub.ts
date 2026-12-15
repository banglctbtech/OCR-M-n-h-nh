import type { RelayMessage } from "@/lib/ocr/types";

type Listener = (message: RelayMessage) => void;

type RoomState = {
  listeners: Set<Listener>;
  latest: RelayMessage | null;
};

declare global {
  // Persist across hot reloads in next start / turbopack.
  // eslint-disable-next-line no-var
  var __ocrRelayHub: Map<string, RoomState> | undefined;
}

function rooms(): Map<string, RoomState> {
  if (!globalThis.__ocrRelayHub) {
    globalThis.__ocrRelayHub = new Map();
  }
  return globalThis.__ocrRelayHub;
}

function getRoom(room: string): RoomState {
  const key = normalizeRoom(room);
  let state = rooms().get(key);
  if (!state) {
    state = { listeners: new Set(), latest: null };
    rooms().set(key, state);
  }
  return state;
}

export function normalizeRoom(room: string): string {
  const cleaned = room.trim().toLowerCase().replace(/[^a-z0-9_-]/g, "");
  return cleaned.slice(0, 64) || "default";
}

export function publishRelayMessage(message: RelayMessage): RelayMessage {
  const room = normalizeRoom(message.room);
  const payload: RelayMessage = { ...message, room, ts: Date.now() };
  const state = getRoom(room);
  state.latest = payload;
  for (const listener of state.listeners) {
    try {
      listener(payload);
    } catch {
      /* ignore bad listeners */
    }
  }
  return payload;
}

export function getLatestRelayMessage(room: string): RelayMessage | null {
  return getRoom(room).latest;
}

export function subscribeRelay(
  room: string,
  listener: Listener,
): () => void {
  const state = getRoom(room);
  state.listeners.add(listener);
  return () => {
    state.listeners.delete(listener);
  };
}

/**
 * Shared-secret gate for OCR relay + records APIs.
 * Fails closed: if OCR_RELAY_TOKEN is unset/empty, all callers are denied.
 */
export function checkRelayToken(provided: string | null | undefined): boolean {
  const expected = process.env.OCR_RELAY_TOKEN?.trim() ?? "";
  if (!expected) return false;
  if (!provided) return false;
  return provided === expected;
}

export function isOcrRelayConfigured(): boolean {
  return Boolean(process.env.OCR_RELAY_TOKEN?.trim());
}
