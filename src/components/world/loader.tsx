"use client";

import { useEffect, useRef } from "react";

export type LoaderStrings = {
  title: string;
  tagline: string;
  loading: string;
  ready: string;
  enter: string;
  progressLabel: string;
  disclaimer: string;
};

/**
 * The loading screen: title, progress, the fan-project disclaimer and, on a
 * first visit to the tunnel, "Enter the tunnel" (the click that later allows
 * sound and the gyroscope). Direct links into rooms dismiss it automatically.
 */
export function WorldLoader({
  strings,
  state,
  progress,
  onEnter,
}: {
  strings: LoaderStrings;
  state: "loading" | "ready";
  progress: number;
  onEnter: () => void;
}) {
  const btn = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (state === "ready") btn.current?.focus();
  }, [state]);
  const pct = Math.round(progress * 100);
  return (
    <div
      className="world-loader"
      role="dialog"
      aria-modal="true"
      aria-labelledby="world-loader-title"
    >
      <div className="loader-inner">
        <h2 id="world-loader-title" className="loader-title">
          {strings.title}
        </h2>
        <p className="loader-tagline">{strings.tagline}</p>
        <div
          className="loader-bar"
          role="progressbar"
          aria-label={strings.progressLabel}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={pct}
        >
          <span style={{ inlineSize: `${pct}%` }} />
        </div>
        {state === "ready" ? (
          <button
            ref={btn}
            type="button"
            className="site-btn site-btn-primary loader-enter"
            onClick={onEnter}
          >
            {strings.enter}
          </button>
        ) : (
          <p className="loader-status" role="status">
            {strings.loading}
          </p>
        )}
        <p className="loader-disclaimer">{strings.disclaimer}</p>
      </div>
    </div>
  );
}
