export interface ErrorEntry {
  id: number;
  message: string;
  source: string;
  timestamp: number;
}

type ErrorListener = (entry: ErrorEntry) => void;

let nextId = 0;
const listeners = new Set<ErrorListener>();
const recentMessages: Record<string, number> = {};
const DEDUPE_MS = 10000;

function normalizeMessage(error: unknown): string {
  if (error instanceof Error && error.message) return error.message;
  if (typeof error === 'string') return error;
  if (error && typeof error === 'object' && 'message' in error) {
    return String((error as { message: unknown }).message);
  }
  return 'An unexpected error occurred.';
}

/** Report an error so subscribed UI (toasts/boundary) can surface it. */
export function reportError(error: unknown, source = 'App'): void {
  const message = normalizeMessage(error);
  const now = Date.now();
  if (recentMessages[message] && now - recentMessages[message] < DEDUPE_MS) {
    return;
  }
  recentMessages[message] = now;
  const entry: ErrorEntry = { id: ++nextId, message, source, timestamp: now };
  listeners.forEach((listener) => listener(entry));
}

export function subscribeErrors(listener: ErrorListener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}