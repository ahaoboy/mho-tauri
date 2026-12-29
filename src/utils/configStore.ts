// ── Configuration persistence using the Tauri store plugin ──────────────

import type { SavedConfig } from "../types";
import { getAppStore } from "./appStore";

const CONFIGS_KEY = "mho:configs";
const LAST_USED_KEY = "mho:last-used";
const AUTO_LOGIN_KEY = "mho:auto-login";

/** Load all saved configurations in order. */
export async function loadAllConfigs(): Promise<SavedConfig[]> {
  const store = await getAppStore();
  const configs = await store.get<SavedConfig[]>(CONFIGS_KEY);
  return Array.isArray(configs) ? configs : [];
}

/** Load a single configuration by id. */
export async function loadConfig(id: string): Promise<SavedConfig | null> {
  const configs = await loadAllConfigs();
  return configs.find((c) => c.id === id) ?? null;
}

/** Save a configuration (creates or updates). */
export async function saveConfig(config: SavedConfig): Promise<void> {
  const store = await getAppStore();
  const configs = await loadAllConfigs();
  const index = configs.findIndex((c) => c.id === config.id);
  if (index >= 0) configs[index] = config;
  else configs.push(config);

  await store.set(CONFIGS_KEY, configs);
  await store.save();
}

/** Delete a configuration by id. */
export async function deleteConfig(id: string): Promise<void> {
  const store = await getAppStore();
  const configs = (await loadAllConfigs()).filter((c) => c.id !== id);
  await store.set(CONFIGS_KEY, configs);
  await store.save();
}

/** Remember the last successfully connected config ID. */
export async function setLastUsedConfigId(id: string): Promise<void> {
  const store = await getAppStore();
  await store.set(LAST_USED_KEY, id);
  await store.save();
}

/** Retrieve the last successfully connected config ID, if any. */
export async function getLastUsedConfigId(): Promise<string | null> {
  const store = await getAppStore();
  const id = await store.get<string>(LAST_USED_KEY);
  if (!id) return null;

  // Validate that the config still exists.
  const configs = await loadAllConfigs();
  if (!configs.some((c) => c.id === id)) {
    await store.delete(LAST_USED_KEY);
    await store.save();
    return null;
  }
  return id;
}

/** Whether the app should automatically log in on startup. */
export async function getAutoLogin(): Promise<boolean> {
  const store = await getAppStore();
  return (await store.get<boolean>(AUTO_LOGIN_KEY)) ?? false;
}

/** Persist whether the app should automatically log in on startup. */
export async function setAutoLogin(enabled: boolean): Promise<void> {
  const store = await getAppStore();
  await store.set(AUTO_LOGIN_KEY, enabled);
  await store.save();
}

/** Generate a unique id for a new config based on timestamp. */
export function generateConfigId(): string {
  return `cfg_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}
