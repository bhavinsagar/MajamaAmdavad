import { useEffect, useState } from "react";
import {
  DEFAULT_SITE_SETTINGS,
  mergeSiteSettings,
} from "../data/defaultSiteSettings.js";

const STORAGE_KEY = "site_cms_settings_v1";
const ADMIN_TOKEN_KEY = "rebikon_admin_token_v1";
const UPDATE_EVENT = "site-cms-settings-updated";

let remoteSyncPromise = null;

function syncRemoteToServer(merged, options = {}) {
  try {
    const token = window.localStorage.getItem(ADMIN_TOKEN_KEY);
    if (!token) return;
    const headers = {
      "Content-Type": "application/json",
      "X-Admin-Token": token,
    };
    if (options.brandOtpToken) {
      headers["X-Brand-OTP-Token"] = options.brandOtpToken;
    }
    fetch("/api/admin/site-settings", {
      method: "PUT",
      headers,
      body: JSON.stringify({ settings: merged }),
    }).catch(() => {
      // Ignore transient network errors; localStorage already updated
    });
  } catch {
    // Ignore storage errors
  }
}

export function loadRemoteSiteSettings() {
  if (typeof window === "undefined") return Promise.resolve(null);
  if (!remoteSyncPromise) {
    remoteSyncPromise = fetch("/api/site-settings")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.settings && typeof data.settings === "object") {
          const merged = mergeSiteSettings(data.settings);
          try {
            window.localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
          } catch {
            // Ignore quota errors
          }
          window.dispatchEvent(new CustomEvent(UPDATE_EVENT, { detail: merged }));
          return merged;
        }
        return null;
      })
      .catch(() => null);
  }
  return remoteSyncPromise;
}

export function readSiteSettings() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(DEFAULT_SITE_SETTINGS);
    return mergeSiteSettings(JSON.parse(raw));
  } catch {
    return structuredClone(DEFAULT_SITE_SETTINGS);
  }
}

export function saveSiteSettings(nextSettings, options = {}) {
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
  syncRemoteToServer(merged, options);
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
  syncRemoteToServer(fresh);
  return fresh;
}

export function useSiteSettings() {
  const [settings, setSettings] = useState(() => readSiteSettings());

  useEffect(() => {
    const iconHref = settings.logoUrl || "/favicon.ico";
    document.querySelectorAll('link[rel="icon"], link[rel="apple-touch-icon"]').forEach((link) => {
      link.href = settings.logoUrl || (link.rel === "apple-touch-icon" ? "/apple-touch-icon.png" : iconHref);
    });
  }, [settings.logoUrl]);

  useEffect(() => {
    loadRemoteSiteSettings();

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
