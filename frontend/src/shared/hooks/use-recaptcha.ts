"use client";

import { useCallback, useEffect } from "react";

declare global {
  interface Window {
    grecaptcha?: {
      ready: (cb: () => void) => void;
      execute: (siteKey: string, options: { action: string }) => Promise<string>;
    };
  }
}

const SITE_KEY = process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY || "";
const SCRIPT_ID = "recaptcha-v3";

let scriptPromise: Promise<void> | null = null;

// Loaded on demand by the forms that need it, so the rest of the site does
// not download or run reCAPTCHA.
function loadRecaptcha(): Promise<void> {
  if (!SITE_KEY || typeof window === "undefined") {
    return Promise.reject(new Error("recaptcha_not_configured"));
  }
  if (window.grecaptcha) return Promise.resolve();
  if (!scriptPromise) {
    scriptPromise = new Promise<void>((resolve, reject) => {
      const script = document.createElement("script");
      script.id = SCRIPT_ID;
      script.src = `https://www.google.com/recaptcha/api.js?render=${encodeURIComponent(SITE_KEY)}`;
      script.async = true;
      script.onload = () => resolve();
      script.onerror = () => {
        script.remove();
        scriptPromise = null;
        reject(new Error("recaptcha_load_failed"));
      };
      document.head.appendChild(script);
    });
  }
  return scriptPromise;
}

export function useRecaptcha() {
  useEffect(() => {
    loadRecaptcha().catch(() => {});
  }, []);

  const execute = useCallback(async (action: string): Promise<string> => {
    try {
      await loadRecaptcha();
    } catch {
      return "";
    }
    const grecaptcha = window.grecaptcha;
    if (!grecaptcha) return "";
    return new Promise((resolve) => {
      grecaptcha.ready(() => {
        grecaptcha.execute(SITE_KEY, { action }).then(resolve).catch(() => resolve(""));
      });
    });
  }, []);

  return { execute };
}
