"use client";

import { useEffect } from "react";

export const CONTENT_READY = "goat:content-ready";

/**
 * Rendered at the end of each world page's panels. Its effect runs only once
 * the panels above it have hydrated, so the world never touches server HTML
 * that React has not adopted yet (which would cause hydration mismatches).
 */
export function ContentReady() {
  useEffect(() => {
    window.dispatchEvent(new Event(CONTENT_READY));
  }, []);
  return null;
}
