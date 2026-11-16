"use client";

import { useEffect, useRef, useState } from "react";

export type LoaderStrings = {
  title: string;
  tagline: string;
  loading: string;
  ready: string;
  enter: string;
  opening: string;
  progressLabel: string;
  disclaimer: string;
};

const TICKS = 72;
const PERCENT = "%";

/**
 * The arrival HUD, drawn over the 3D portal: a progress ring at the centre of the
 * airlock, the disclaimer, and (once everything is ready) "Enter the tunnel", the
 * click that opens the portal and later allows sound and the gyroscope.
 *
 * The percentage only follows real readiness stages (fonts, 3D engine, room code,
 * portal assets); it glides toward the latest stage but never runs ahead of it.
 * Before the 3D portal exists (and for direct links) the HUD has its own dark backdrop.
 */
export function WorldLoader({
  strings,
  state,
  progress,
  cinematic,
  onEnter,
}: {
  strings: LoaderStrings;
  state: "loading" | "ready" | "opening";
  progress: number;
  /** The 3D portal is on screen behind the HUD (transparent backdrop). */
  cinematic: boolean;
  onEnter: () => void;
}) {
  const btn = useRef<HTMLButtonElement>(null);
  const [shown, setShown] = useState(0);
  const target = useRef(progress);

  useEffect(() => {
    target.current = progress;
  }, [progress]);
  // Glide the displayed value toward the real target (never past it).
  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const step = (now: number) => {
      const dt = Math.min(1, (now - last) / 1000);
      last = now;
      setShown((v) => {
        const t = target.current;
        if (v >= t) return t;
        // About a third of a second to catch up with each stage, at any frame rate.
        return Math.min(t, v + Math.max(0.6 * dt, (t - v) * (1 - Math.exp(-dt * 6))));
      });
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, []);
  useEffect(() => {
    if (state === "ready") btn.current?.focus();
  }, [state]);

  const pct = Math.round(shown * 100);
  const R = 92;
  const C = 2 * Math.PI * R;
  const status =
    state === "opening" ? strings.opening : state === "ready" ? strings.ready : strings.loading;

  return (
    <div
      className="world-loader"
      data-cinematic={cinematic ? "true" : "false"}
      data-state={state}
      role="dialog"
      aria-modal="true"
      aria-labelledby="world-loader-title"
    >
      <div className="loader-top">
        <h2 id="world-loader-title" className="loader-title">
          {strings.title}
        </h2>
      </div>

      <div className="loader-core">
        <div
          className="loader-ring"
          role="progressbar"
          aria-label={strings.progressLabel}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={pct}
        >
          <svg viewBox="0 0 240 240" aria-hidden="true">
            <defs>
              <linearGradient id="loader-gold" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#fff1d6" />
                <stop offset="55%" stopColor="#ffb54a" />
                <stop offset="100%" stopColor="#c9821e" />
              </linearGradient>
            </defs>
            {/* Tick ring: lit up to the current progress */}
            {Array.from({ length: TICKS }, (_, i) => {
              const a = (i / TICKS) * Math.PI * 2 - Math.PI / 2;
              const lit = i / TICKS < shown;
              const at = (r: number, f: (x: number) => number) => (120 + f(a) * r).toFixed(2);
              const r0 = i % 6 === 0 ? 106 : 109;
              return (
                <line
                  key={i}
                  x1={at(r0, Math.cos)}
                  y1={at(r0, Math.sin)}
                  x2={at(114, Math.cos)}
                  y2={at(114, Math.sin)}
                  className={lit ? "tick tick-lit" : "tick"}
                />
              );
            })}
            <circle cx="120" cy="120" r={R} className="ring-track" />
            <circle
              cx="120"
              cy="120"
              r={R}
              className="ring-value"
              stroke="url(#loader-gold)"
              strokeDasharray={`${(C * shown).toFixed(2)} ${C.toFixed(2)}`}
              transform="rotate(-90 120 120)"
            />
            <circle cx="120" cy="120" r="78" className="ring-inner" />
          </svg>
          <span className="loader-pct">
            {pct}
            <span className="loader-pct-sign">{PERCENT}</span>
          </span>
        </div>
        <p className="loader-status" role="status">
          {status}
        </p>
        {state === "ready" && (
          <button ref={btn} type="button" className="loader-enter" onClick={onEnter}>
            {strings.enter}
          </button>
        )}
      </div>

      <div className="loader-bottom">
        <p className="loader-tagline">{strings.tagline}</p>
        <p className="loader-disclaimer">{strings.disclaimer}</p>
      </div>
    </div>
  );
}
