"use client";

import { useEffect } from "react";

export const CONTENT_READY = "goat:content-ready";

/**
 * Whether the panels have hydrated at least once. The signal is an event, which a listener that
 * attaches later would miss (React runs a child's effects before its parent's; on slow phones
 * the world shell often attaches after the event), leaving the anchored hotspots unregistered.
 */
let hydrated = false;
export function contentHydrated() {
  return hydrated;
}

/**
 * Rendered at the end of each world page's panels. Its effect runs only once
 * the panels above it have hydrated, so the world never touches server HTML
 * that React has not adopted yet (which would cause hydration mismatches).
 */
export function ContentReady() {
  useEffect(() => {
    hydrated = true;
    window.dispatchEvent(new Event(CONTENT_READY));
  }, []);
  return null;
}
