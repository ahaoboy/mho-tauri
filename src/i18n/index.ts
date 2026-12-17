// ── i18n setup ──────────────────────────────────────────────────────────
//
// English is the fallback; Chinese is detected from the system language.
// The user's choice is persisted in the Tauri store, so the next launch starts
// in the same language. `system` means "follow the OS/browser preference".

import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import en from "./en";
import zh from "./zh";
import { getAppStore } from "../utils/appStore";

/** Languages shipped with the app. */
export const LANGUAGES = ["en", "zh"] as const;
export type Language = (typeof LANGUAGES)[number];

/** Persisted preference: a concrete language or `system`. */
export const SYSTEM = "system";
export type LanguagePreference = Language | typeof SYSTEM;

const STORAGE_KEY = "mho:language";

let preference: LanguagePreference = SYSTEM;

function isLanguage(value: unknown): value is Language {
  return LANGUAGES.includes(value as Language);
}

/** Best match for the OS/browser language list; English when unknown. */
export function systemLanguage(): Language {
  const tags = [navigator.language, ...(navigator.languages ?? [])];
  for (const tag of tags) {
    const base = tag?.toLowerCase().split("-")[0];
    if (base === "zh") return "zh";
    if (base === "en") return "en";
    // Anything else falls through to the next tag, then to English.
  }
  return "en";
}

/** Stored preference, or `system` when the user never picked one. */
export function getPreference(): LanguagePreference {
  return preference;
}

/** Language a preference resolves to right now. */
export function resolve(value: LanguagePreference): Language {
  return value === SYSTEM ? systemLanguage() : value;
}

function apply() {
  i18n.changeLanguage(resolve(preference));
}

/** Load the persisted preference from the Tauri store. */
export async function loadLanguagePreference(): Promise<void> {
  try {
    const store = await getAppStore();
    const stored = await store.get<string>(STORAGE_KEY);
    preference = isLanguage(stored) ? stored : SYSTEM;
    apply();
  } catch (e) {
    console.warn("Failed to load language preference:", e);
  }
}

/**
 * Persist and apply a preference. `system` clears the stored value so a later
 * OS language change is picked up again.
 */
export async function setLanguagePreference(next: LanguagePreference) {
  preference = next;
  apply();
  try {
    const store = await getAppStore();
    if (next === SYSTEM) {
      await store.delete(STORAGE_KEY);
    } else {
      await store.set(STORAGE_KEY, next);
    }
    await store.save();
  } catch (e) {
    console.warn("Failed to save language preference:", e);
  }
}

i18n.use(initReactI18next).init({
  resources: { en: { translation: en }, zh: { translation: zh } },
  lng: resolve(SYSTEM),
  fallbackLng: "en",
  supportedLngs: [...LANGUAGES],
  load: "currentOnly",
  interpolation: { escapeValue: false },
});

loadLanguagePreference();

// Keep <html lang> in sync for accessibility and native rendering.
i18n.on("languageChanged", (lng) => {
  document.documentElement.lang = lng;
});
document.documentElement.lang = i18n.language;

// Follow the OS/browser language while the preference is `system`.
if (typeof window !== "undefined") {
  window.addEventListener("languagechange", () => {
    if (getPreference() === SYSTEM) apply();
  });
}

export default i18n;
