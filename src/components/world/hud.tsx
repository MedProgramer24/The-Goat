"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { setSound } from "./sound";
import { world } from "./store";

export type HudStrings = {
  brand: string;
  home: string;
  regionLabel: string;
  locationTunnel: string;
  locationRoom: string;
  locationInfo: string;
  menu: string;
  menuHeading: string;
  menuTunnel: string;
  menuWalkTo: string;
  sound: string;
  help: string;
  helpHeading: string;
  helpLines: string[];
  gyro: string;
  gyroDenied: string;
  skipIntro: string;
  close: string;
};

/** One chapter door in the menu: built rooms link to their address; the others walk to the door. */
export type MenuEntry = { slug: string; chapter: string; name: string; href: string | null };

type OrientationCtor = typeof DeviceOrientationEvent & {
  requestPermission?: () => Promise<"granted" | "denied">;
};

/**
 * The HUD: real HTML controls over the world. GOAT mark (info panel), the
 * current location, sound (off by default) and a menu that reaches every
 * chapter and holds the controls help and, on phones, the optional gyroscope look.
 */
export function WorldHud({
  strings,
  paths,
  menu,
  locationLabel,
  world3d,
  coarse,
  intro,
  onWalkTo,
  onSkipIntro,
}: {
  strings: HudStrings;
  paths: { about: string };
  menu: MenuEntry[];
  locationLabel: string;
  world3d: boolean;
  coarse: boolean;
  intro: boolean;
  onWalkTo: (slug: string | null) => void;
  onSkipIntro: () => void;
}) {
  const [open, setOpen] = useState<null | "menu">(null);
  const [sound, setSoundState] = useState(false);
  const [gyro, setGyro] = useState(false);
  const [gyroMsg, setGyroMsg] = useState("");
  const menuId = useId();
  const openerRef = useRef<HTMLButtonElement | null>(null);
  const panelRef = useRef<HTMLElement | null>(null);

  // Esc closes an open HUD panel before the world handles it.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.preventDefault();
      e.stopImmediatePropagation();
      setOpen(null);
      openerRef.current?.focus();
    };
    window.addEventListener("keydown", onKey, true);
    requestAnimationFrame(() => panelRef.current?.querySelector<HTMLElement>("a,button")?.focus());
    return () => window.removeEventListener("keydown", onKey, true);
  }, [open]);

  // Optional phone look: only after an explicit tap (iOS requires the permission prompt).
  useEffect(() => {
    if (!gyro) return;
    let base: { b: number; g: number } | null = null;
    const onOrient = (e: DeviceOrientationEvent) => {
      if (e.beta == null || e.gamma == null) return;
      base ??= { b: e.beta, g: e.gamma };
      const c = (v: number) => Math.max(-1, Math.min(1, v));
      world.poke({ pointer: { x: c((e.gamma - base.g) / 25), y: c((e.beta - base.b) / 25) } });
    };
    window.addEventListener("deviceorientation", onOrient);
    return () => {
      window.removeEventListener("deviceorientation", onOrient);
      world.poke({ pointer: { x: 0, y: 0 } });
    };
  }, [gyro]);

  const toggle = (which: "menu", e: React.MouseEvent<HTMLButtonElement>) => {
    openerRef.current = e.currentTarget;
    setOpen((o) => (o === which ? null : which));
  };

  const gyroSupported = typeof window !== "undefined" && "DeviceOrientationEvent" in window;

  return (
    <div className="world-hud" role="region" aria-label={strings.regionLabel}>
      <div className="hud-bar">
        <Link href={paths.about} className="hud-mark" aria-label={strings.home}>
          {strings.brand}
        </Link>
        <p className="hud-location">{locationLabel}</p>
        <div className="hud-actions">
          <button
            type="button"
            className="hud-btn"
            aria-expanded={open === "menu"}
            aria-controls={menuId}
            onClick={(e) => toggle("menu", e)}
          >
            {strings.menu}
          </button>
          {world3d && (
            <button
              type="button"
              className="hud-btn"
              aria-pressed={sound}
              onClick={async () => {
                const next = await setSound(!sound);
                setSoundState(next);
                world.set({ sound: next });
              }}
            >
              <span className="hud-sound-icon" aria-hidden="true" data-on={sound ? "1" : "0"} />
              {strings.sound}
            </button>
          )}
          {/* Last, so its disappearance never shifts the other controls. */}
          {intro && (
            <button type="button" className="hud-btn" onClick={onSkipIntro}>
              {strings.skipIntro}
            </button>
          )}
        </div>
      </div>
      {gyroMsg && (
        <p className="hud-msg" role="status">
          {gyroMsg}
        </p>
      )}

      <nav
        id={menuId}
        ref={(el) => {
          if (open === "menu") panelRef.current = el;
        }}
        className="world-menu"
        aria-label={strings.menuHeading}
        hidden={open !== "menu"}
      >
        <div className="station-head">
          <h2 className="station-title">{strings.menuHeading}</h2>
          <button type="button" className="station-close" onClick={() => setOpen(null)}>
            {strings.close}
          </button>
        </div>
        <ol className="menu-list">
          <li>
            <button
              type="button"
              className="menu-item"
              onClick={() => {
                setOpen(null);
                onWalkTo(null);
              }}
            >
              <strong>{strings.menuTunnel}</strong>
            </button>
          </li>
          {menu.map((m) => (
            <li key={m.slug}>
              {m.href ? (
                <Link href={m.href} className="menu-item" onClick={() => setOpen(null)}>
                  <span>{m.chapter}</span>
                  <strong>{m.name}</strong>
                </Link>
              ) : (
                <button
                  type="button"
                  className="menu-item"
                  onClick={() => {
                    setOpen(null);
                    onWalkTo(m.slug);
                  }}
                >
                  <span>{m.chapter}</span>
                  <strong>{m.name}</strong>
                  <span className="menu-note">{strings.menuWalkTo}</span>
                </button>
              )}
            </li>
          ))}
        </ol>
        {world3d && coarse && gyroSupported && (
          <button
            type="button"
            className="menu-item"
            aria-pressed={gyro}
            onClick={async () => {
              if (gyro) return setGyro(false);
              const D = window.DeviceOrientationEvent as OrientationCtor;
              try {
                if (typeof D.requestPermission === "function") {
                  const r = await D.requestPermission();
                  if (r !== "granted") return setGyroMsg(strings.gyroDenied);
                }
                setGyroMsg("");
                setGyro(true);
              } catch {
                setGyroMsg(strings.gyroDenied);
              }
            }}
          >
            {strings.gyro}
          </button>
        )}

        <h2 className="station-title">{strings.helpHeading}</h2>
        <ul className="info-list">
          {strings.helpLines.map((l) => (
            <li key={l}>{l}</li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
