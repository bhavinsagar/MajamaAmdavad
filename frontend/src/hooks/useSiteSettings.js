import { useEffect, useState } from "react";
import {
  DEFAULT_SITE_SETTINGS,
  mergeSiteSettings,
} from "../data/defaultSiteSettings.js";

const STORAGE_KEY = "site_cms_settings_v1";
const UPDATE_EVENT = "site-cms-settings-updated";

export function readSiteSettings() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(DEFAULT_SITE_SETTINGS);
    return mergeSiteSettings(JSON.parse(raw));
  } catch {
    return structuredClone(DEFAULT_SITE_SETTINGS);
  }
}

export function saveSiteSettings(nextSettings) {
  const merged = mergeSiteSettings(nextSettings);
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
  } catch (err) {
    console.warn("Failed to persist site settings:", err);
    window.dispatchEvent(new CustomEvent(UPDATE_EVENT, { detail: merged }));
    throw new Error(
      "Storage full! Please use smaller images (JPG/compressed PNG) or fewer uploaded banner images.",
    );
  }
  window.dispatchEvent(new CustomEvent(UPDATE_EVENT, { detail: merged }));
  return merged;
}

export function resetSiteSettings() {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
  const fresh = structuredClone(DEFAULT_SITE_SETTINGS);
  window.dispatchEvent(new CustomEvent(UPDATE_EVENT, { detail: fresh }));
  return fresh;
}

export function useSiteSettings() {
  const [settings, setSettings] = useState(() => readSiteSettings());

  useEffect(() => {
    function handleCustom(e) {
      setSettings(e.detail ? mergeSiteSettings(e.detail) : readSiteSettings());
    }
    function handleStorage(e) {
      if (!e.key || e.key === STORAGE_KEY) {
        setSettings(readSiteSettings());
      }
    }
    window.addEventListener(UPDATE_EVENT, handleCustom);
    window.addEventListener("storage", handleStorage);
    return () => {
      window.removeEventListener(UPDATE_EVENT, handleCustom);
      window.removeEventListener("storage", handleStorage);
    };
  }, []);

  return settings;
}
