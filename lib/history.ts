import type { HistoryRecord } from "./types";

const KEY = "leafguard.history.v1";
const MAX_RECORDS = 30;
export const HISTORY_EVENT = "leafguard:history";

export function loadHistory(): HistoryRecord[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as HistoryRecord[]) : [];
  } catch {
    return [];
  }
}

function persist(list: HistoryRecord[]) {
  let items = list;
  // If storage quota is exceeded, drop the oldest entries until it fits.
  while (items.length > 0) {
    try {
      window.localStorage.setItem(KEY, JSON.stringify(items));
      break;
    } catch {
      items = items.slice(0, -1);
    }
  }
  if (items.length === 0) {
    try {
      window.localStorage.removeItem(KEY);
    } catch {
      /* ignore */
    }
  }
  window.dispatchEvent(new Event(HISTORY_EVENT));
}

export function addHistory(record: HistoryRecord) {
  if (typeof window === "undefined") return;
  persist([record, ...loadHistory()].slice(0, MAX_RECORDS));
}

export function removeHistory(id: string) {
  if (typeof window === "undefined") return;
  persist(loadHistory().filter((r) => r.id !== id));
}

export function clearHistory() {
  if (typeof window === "undefined") return;
  persist([]);
}
