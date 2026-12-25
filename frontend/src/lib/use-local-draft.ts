"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";

const DRAFT_EVENT = "cphl-draft-updated";
function subscribe(listener: () => void) {
  window.addEventListener("storage", listener);
  window.addEventListener(DRAFT_EVENT, listener);
  return () => {
    window.removeEventListener("storage", listener);
    window.removeEventListener(DRAFT_EVENT, listener);
  };
}

/** Hydration-safe local drafts, with a debounced save and a truthful saved indicator. */
export function useLocalDraft(key: string) {
  const snapshot = useCallback(() => {
    try {
      return window.localStorage.getItem(key) ?? "";
    } catch {
      return "";
    }
  }, [key]);
  const stored = useSyncExternalStore(subscribe, snapshot, () => "");
  const [edited, setEdited] = useState<string | null>(null);
  const value = edited ?? stored;
  useEffect(() => {
    if (edited === null) return;
    const timer = setTimeout(() => {
      try {
        if (edited) window.localStorage.setItem(key, edited);
        else window.localStorage.removeItem(key);
        window.dispatchEvent(new Event(DRAFT_EVENT));
      } catch {
        /* Storage may be unavailable; the editable draft stays in memory. */
      }
    }, 400);
    return () => clearTimeout(timer);
  }, [edited, key]);
  const clear = () => {
    setEdited("");
    try {
      window.localStorage.removeItem(key);
      window.dispatchEvent(new Event(DRAFT_EVENT));
    } catch {
      /* The submitted draft is still cleared from memory. */
    }
  };
  return {
    value,
    setValue: setEdited,
    saved: value.length > 0 && value === stored,
    clear,
  };
}
