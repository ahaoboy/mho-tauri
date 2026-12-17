// ── Shared Tauri store instance ─────────────────────────────────────────

import { load, type Store } from "@tauri-apps/plugin-store";

const STORE_PATH = "store.json";

let storePromise: Promise<Store> | null = null;

/** Load the shared Tauri store once and reuse it for all persisted state. */
export function getAppStore(): Promise<Store> {
  storePromise ??= load(STORE_PATH, { autoSave: false });
  return storePromise;
}
