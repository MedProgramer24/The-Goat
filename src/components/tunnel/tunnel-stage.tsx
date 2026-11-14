"use client";

import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import {
  Component,
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { cancelOpening, openDoor, playIntro, returnToDoor, skipIntro } from "./anim";
import { detectCapability, setPref } from "./capability";
import { SLICE_DOORS, doorProgress } from "./layout";
import { tunnel } from "./store";
import type { DoorLabels } from "./tunnel-scene";

const TunnelScene = dynamic(() => import("./tunnel-scene"), { ssr: false });

export type StageDoor = {
  slug: string;
  href: string;
  tint: string;
  chapterLabel: string;
  name: string;
  years: string;
  enterLabel: string;
  eras: { label: string; href: string }[];
};

export type StageStrings = {
  navLabel: string;
  hint: string;
  skipIntro: string;
  to2d: string;
  to3d: string;
  fallback: string;
  nearAnnouncement: string; // "{door} door ahead"
};

type Mode = "pending" | "3d" | "2d" | "fallback";

/** Catches render errors in the 3D tree and falls back to the HTML experience. */
class SceneBoundary extends Component<
  { onError: () => void; children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onError();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

const INTRO_KEY = "goat-intro-seen";

const noopSubscribe = () => () => {};
let cachedCap: ReturnType<typeof detectCapability> | null = null;
/** Runs the capability check once per page load and primes the tunnel store. */
function clientMode(): Mode {
  if (!cachedCap) {
    cachedCap = detectCapability();
    if (cachedCap.ok) {
      tunnel.poke({ tier: cachedCap.tier, motion: cachedCap.reducedMotion ? "reduced" : "full" });
    }
  }
  return cachedCap.ok ? "3d" : "2d";
}

export function TunnelStage({
  children,
  doors,
  labels,
  strings,
}: {
  children: ReactNode;
  doors: StageDoor[];
  labels: DoorLabels;
  strings: StageStrings;
}) {
  const router = useRouter();
  // Capability is browser-only: "pending" during SSR/hydration, then 3d or 2d.
  // The user's toggle or a runtime failure overrides it.
  const baseMode = useSyncExternalStore(noopSubscribe, clientMode, () => "pending" as Mode);
  const [override, setOverride] = useState<Mode | null>(null);
  const mode: Mode = override ?? baseMode;
  const setMode = setOverride;
  const stageRef = useRef<HTMLElement>(null);
  const heroRef = useRef<HTMLDivElement>(null);
  const fadeRef = useRef<HTMLDivElement>(null);
  const nearDoor = useSyncExternalStore(
    tunnel.subscribe,
    () => tunnel.get().nearDoor,
    () => null,
  );
  const intro = useSyncExternalStore(
    tunnel.subscribe,
    () => tunnel.get().intro,
    () => false,
  );
  const setIntro = (v: boolean) => tunnel.set({ intro: v });

  const metrics = useCallback(() => {
    const el = stageRef.current;
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    const top = rect.top + window.scrollY;
    const travel = Math.max(1, el.offsetHeight - window.innerHeight);
    return { rect, top, travel };
  }, []);

  const scrollToProgress = useCallback(
    (p: number, instant = false) => {
      const m = metrics();
      if (!m) return;
      const reduced = tunnel.get().motion === "reduced";
      window.scrollTo({
        top: m.top + p * m.travel,
        behavior: instant || reduced ? "auto" : "smooth",
      });
    },
    [metrics],
  );

  // Native scroll → rail progress; hero fades as you walk in.
  useEffect(() => {
    if (mode !== "3d") return;
    const onScroll = () => {
      const m = metrics();
      if (!m) return;
      const p = Math.min(1, Math.max(0, -m.rect.top / m.travel));
      tunnel.poke({ progress: p });
      if (heroRef.current) {
        const o = Math.max(0, 1 - p * 14);
        heroRef.current.style.opacity = String(o);
        heroRef.current.style.visibility = o < 0.02 ? "hidden" : "visible";
      }
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [mode, metrics]);

  // Return journey (/en#door-<slug>) or first-visit intro.
  useEffect(() => {
    if (mode !== "3d") return;
    doors.forEach((d) => router.prefetch(d.href));
    // Returning from a club page: /en?door=<slug>. A query (not a #hash) so the router
    // never runs its own competing scroll-to-element.
    const slug = new URLSearchParams(window.location.search).get("door");
    const spec = SLICE_DOORS.find((d) => d.club.slug === slug);
    if (spec) {
      const door = doors.find((d) => d.slug === slug);
      if (door && fadeRef.current) fadeRef.current.style.setProperty("--door-tint", door.tint);
      requestAnimationFrame(() => {
        scrollToProgress(doorProgress(spec), true);
        returnToDoor(spec.club.slug, fadeRef.current);
      });
      return;
    }
    let seen = false;
    try {
      seen = sessionStorage.getItem(INTRO_KEY) === "1";
      sessionStorage.setItem(INTRO_KEY, "1");
    } catch {
      /* no storage: show intro once per load */
    }
    if (!seen && tunnel.get().motion === "full") {
      setIntro(true);
      playIntro(() => setIntro(false));
    }
  }, [mode, doors, router, scrollToProgress]);

  // 2D / fallback with JavaScript: returning from a club page shows that club's door card.
  useEffect(() => {
    if (mode !== "2d" && mode !== "fallback") return;
    const slug = new URLSearchParams(window.location.search).get("door");
    if (slug) document.getElementById(`door-${slug}`)?.scrollIntoView({ block: "center" });
  }, [mode]);

  // Any input skips the intro.
  useEffect(() => {
    if (!intro) return;
    const skip = (e: Event) => {
      // Clicks on controls do their own job; they must not also reflow the controls mid-click.
      if (e.target instanceof Element && e.target.closest("a,button")) return;
      skipIntro();
      setIntro(false);
    };
    window.addEventListener("wheel", skip, { once: true, passive: true });
    window.addEventListener("keydown", skip, { once: true });
    window.addEventListener("pointerdown", skip, { once: true });
    window.addEventListener("touchstart", skip, { once: true, passive: true });
    return () => {
      window.removeEventListener("wheel", skip);
      window.removeEventListener("keydown", skip);
      window.removeEventListener("pointerdown", skip);
      window.removeEventListener("touchstart", skip);
    };
  }, [intro]);

  const enter = useCallback(
    (door: StageDoor, href = door.href) => {
      if (tunnel.get().activeDoor) return;
      fadeRef.current?.style.setProperty("--door-tint", door.tint);
      const spec = SLICE_DOORS.find((d) => d.club.slug === door.slug);
      if (spec) scrollToProgress(doorProgress(spec), true);
      openDoor(door.slug, fadeRef.current, () => router.push(href));
    },
    [router, scrollToProgress],
  );

  // The door last requested by keyboard/focus, so quick repeated presses advance
  // from where the camera is heading, not from where a smooth scroll currently is.
  const pending = useRef<{ p: number; at: number } | null>(null);
  const goToDoor = useCallback(
    (index: number) => {
      const spec = SLICE_DOORS[Math.max(0, Math.min(SLICE_DOORS.length - 1, index))];
      const p = doorProgress(spec);
      pending.current = { p, at: performance.now() };
      scrollToProgress(p);
    },
    [scrollToProgress],
  );

  // Keyboard: ← / → doors, Esc cancels an opening. Only while the stage is on screen.
  useEffect(() => {
    if (mode !== "3d") return;
    const onKey = (e: KeyboardEvent) => {
      const m = metrics();
      if (!m || m.rect.bottom < 0 || m.rect.top > window.innerHeight) return;
      const t = e.target as HTMLElement;
      if (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return;
      if (e.key === "Escape") {
        if (cancelOpening()) e.preventDefault();
        return;
      }
      if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
      e.preventDefault();
      const recent = pending.current && performance.now() - pending.current.at < 900;
      const z = recent ? pending.current!.p : tunnel.get().progress;
      const ps = SLICE_DOORS.map(doorProgress);
      const idx =
        e.key === "ArrowRight"
          ? ps.findIndex((p) => p > z + 0.01)
          : (ps
              .map((p, i) => (p < z - 0.01 ? i : -1))
              .filter((i) => i >= 0)
              .pop() ?? -1);
      if (idx >= 0) goToDoor(idx);
      else if (e.key === "ArrowLeft") scrollToProgress(0);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mode, metrics, goToDoor, scrollToProgress]);

  // Mouse: head movement (no button) and drag-to-walk (left button). Touch uses native scroll only.
  const drag = useRef<{ y: number; moved: boolean } | null>(null);
  const onPointerMove = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    if (drag.current) {
      const dy = e.clientY - drag.current.y;
      drag.current.y = e.clientY;
      if (Math.abs(dy) > 0) {
        drag.current.moved = true;
        window.scrollBy(0, -dy * 2.4);
      }
      return;
    }
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
    tunnel.poke({
      pointer: {
        x: ((e.clientX - r.left) / r.width) * 2 - 1,
        y: -(((e.clientY - r.top) / r.height) * 2 - 1),
      },
    });
  };
  const onPointerDown = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse" || e.button !== 0) return;
    if ((e.target as HTMLElement).closest("a,button")) return;
    drag.current = { y: e.clientY, moved: false };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };
  const endDrag = () => {
    drag.current = null;
  };

  const activeDoor = useSyncExternalStore(
    tunnel.subscribe,
    () => tunnel.get().activeDoor,
    () => null,
  );
  // The callout steps aside while a door is opening or closing.
  const near = activeDoor ? null : (doors.find((d) => d.slug === nearDoor) ?? null);
  const nearSpec = SLICE_DOORS.find((d) => d.club.slug === nearDoor);

  const is3d = mode === "3d";
  return (
    <section ref={stageRef} className="tunnel-stage" data-mode={mode} aria-label={strings.navLabel}>
      <div
        className="tunnel-sticky"
        onPointerMove={is3d ? onPointerMove : undefined}
        onPointerDown={is3d ? onPointerDown : undefined}
        onPointerUp={is3d ? endDrag : undefined}
        onPointerCancel={is3d ? endDrag : undefined}
        onPointerLeave={is3d ? () => tunnel.poke({ pointer: { x: 0, y: 0 } }) : undefined}
      >
        {is3d && (
          <SceneBoundary onError={() => setMode("fallback")}>
            <TunnelScene
              labels={labels}
              onContextLost={() => setMode("fallback")}
              onDoorClick={(slug) => {
                // A click that ends a drag-walk is not a door click.
                if (drag.current?.moved) return;
                const door = doors.find((d) => d.slug === slug);
                if (door) enter(door);
              }}
            />
          </SceneBoundary>
        )}
        {is3d && <div className="tunnel-vignette" aria-hidden="true" />}

        <div
          ref={heroRef}
          className="tunnel-hero"
          onClickCapture={
            is3d
              ? (e) => {
                  // In 3D, "Walk the tunnel" starts the walk instead of jumping to the HTML list.
                  const a = (e.target as HTMLElement).closest("a");
                  if (a?.getAttribute("href") === "#tunnel") {
                    e.preventDefault();
                    goToDoor(0);
                  }
                }
              : undefined
          }
        >
          {children}
        </div>

        {is3d && (
          <>
            {near && nearSpec && (
              <div
                className="tunnel-callout"
                data-side={
                  nearSpec.side === -1 ? "end" : "start"
                } /* opposite the door, never covering it */
              >
                <p className="site-eyebrow">{near.chapterLabel}</p>
                <p className="tunnel-callout-name">{near.name}</p>
                <p className="door-card-meta">{near.years}</p>
                <div className="site-actions">
                  <button
                    type="button"
                    className="site-btn site-btn-primary"
                    onClick={() => enter(near)}
                  >
                    {near.enterLabel}
                  </button>
                  {near.eras.map((era) => (
                    <a key={era.href} className="site-btn" href={era.href}>
                      {era.label}
                    </a>
                  ))}
                </div>
              </div>
            )}

            <div className="tunnel-ui">
              <nav aria-label={strings.navLabel}>
                <ol className="tunnel-doors">
                  {doors.map((d, i) => (
                    <li key={d.slug}>
                      <button
                        type="button"
                        className="tunnel-chip"
                        aria-current={nearDoor === d.slug ? "location" : undefined}
                        onFocus={() => goToDoor(i)}
                        onClick={() => enter(d)}
                      >
                        <span>{d.chapterLabel}</span>
                        <strong>{d.name}</strong>
                      </button>
                    </li>
                  ))}
                </ol>
              </nav>
              <p className="tunnel-hint">{strings.hint}</p>
              <div className="tunnel-controls">
                <button
                  type="button"
                  className="site-btn"
                  onClick={() => {
                    setPref("2d");
                    setMode("2d");
                  }}
                >
                  {strings.to2d}
                </button>
                {/* Last, so its disappearance never shifts the other controls. */}
                {intro && (
                  <button
                    type="button"
                    className="site-btn"
                    onClick={() => {
                      skipIntro();
                      setIntro(false);
                    }}
                  >
                    {strings.skipIntro}
                  </button>
                )}
              </div>
            </div>
            <p className="sr-only" aria-live="polite">
              {near ? strings.nearAnnouncement.replace("{door}", near.name) : ""}
            </p>
          </>
        )}

        {(mode === "2d" || mode === "fallback") && (
          <div className="tunnel-ui tunnel-ui-2d">
            {mode === "fallback" && <p className="tunnel-hint">{strings.fallback}</p>}
            {mode === "2d" && (
              <button
                type="button"
                className="site-btn"
                onClick={() => {
                  setPref("3d");
                  cachedCap = null; // re-check with the new preference
                  if (clientMode() === "3d") setMode("3d");
                }}
              >
                {strings.to3d}
              </button>
            )}
          </div>
        )}
        <div ref={fadeRef} className="tunnel-fade" aria-hidden="true" />
      </div>
    </section>
  );
}
