"use client";

import dynamic from "next/dynamic";
import { usePathname, useRouter } from "next/navigation";
import {
  Component,
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { CONTENT_READY, contentHydrated } from "@/components/world-content/content-ready";
import { clearAnchors, scanAnchors } from "./anchors";
import {
  anim,
  flyIntoRoom,
  flyOutOfRoom,
  openPortal,
  playIntro,
  playPortalArrival,
  rattleDoor,
  skipIntro,
  throughEndDoor,
} from "./anim";
import { portalActive, type PortalPhase } from "./portal-layout";
import { detectCapability, type Capability } from "./capability";
import { WorldHud, type HudStrings, type MenuEntry } from "./hud";
import { exhibitViewZ, getExhibit } from "@/content/gallery";
import { DOORS, ROOMS, doorBySlug, doorProgress, progressForZ, type StationKind } from "./layout";
import { WorldLoader, type LoaderStrings } from "./loader";
import { parseLocation, sameLocation, type WorldLocation } from "./location";
import { roomBuilds, useRoomReady } from "./room-builds";
import { playLatch } from "./sound";
import { world, type WorldState } from "./store";
import { fontsReady } from "./textures";
import type { SceneHandlers, SceneLabels } from "./world-scene";

const WorldScene = dynamic(() => import("./world-scene"), { ssr: false });

export type ShellStrings = {
  hud: HudStrings;
  loader: LoaderStrings;
  flowNote: string;
  lostNote: string;
  announce: { tunnel: string; room: string; info: string; near: string; station: string };
  inPreparation: string;
  /** Shown while a room entered before it was ready finishes building. */
  preparingRoom: string;
  galleryAnnounce: string;
  /** Accessible names of the exhibits ("Exhibit 3: Chapter 1 · Sporting CP"). */
  exhibitNames: Record<string, string>;
  stationNames: Record<StationKind, string>;
  roomNames: Record<string, string>;
};

export type ShellPaths = {
  home: string;
  about: string;
  club: Record<string, string>;
  match: Record<string, string>;
  /** Each match page's club, by slug (for reading the URL). */
  matchClub: Record<string, string>;
};

type Mode = "pending" | "world" | "flow";

/** Catches render errors in the 3D tree; the world then becomes a readable page. */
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

const noopSubscribe = () => () => {};
let cachedCap: Capability | null = null;
/** Runs the capability check once per page load and primes the world store. */
function clientCap(): Capability {
  if (!cachedCap) {
    cachedCap = detectCapability();
    if (cachedCap.ok) {
      world.poke({
        tier: cachedCap.tier,
        touch: cachedCap.coarse,
        motion: cachedCap.reducedMotion ? "reduced" : "full",
      });
    }
  }
  return cachedCap;
}

function useWorld<T>(select: (s: WorldState) => T, server: T): T {
  return useSyncExternalStore(
    world.subscribe,
    () => select(world.get()),
    () => server,
  );
}

declare global {
  interface Window {
    __goatWorld?: () => WorldState & { camera: { pos: number[]; look: number[] }; flying: boolean };
  }
}
function exposeWorld() {
  window.__goatWorld = () => ({
    ...world.get(),
    camera: { pos: [...anim.camera.pos], look: [...anim.camera.look] },
    flying: anim.flight.active,
  });
}

const POSE_KEY = "goat-tunnel-pose";
const ENTERED_KEY = "goat-entered";
type Pose = { progress: number; yaw: number };

function savePose() {
  const s = world.get();
  if (s.location.kind !== "tunnel") return;
  try {
    sessionStorage.setItem(POSE_KEY, JSON.stringify({ progress: s.progress, yaw: s.yaw }));
  } catch {
    /* storage unavailable: the pose is kept for this page load only */
  }
}
function loadPose(): Pose | null {
  try {
    const raw = sessionStorage.getItem(POSE_KEY);
    if (!raw) return null;
    const p = JSON.parse(raw) as Pose;
    return typeof p.progress === "number"
      ? { progress: p.progress, yaw: Number(p.yaw) || 0 }
      : null;
  } catch {
    return null;
  }
}

/**
 * The router keeps recently visited pages mounted but hidden (for instant
 * Back/Forward), so the DOM can hold two copies of a panel: use the shown one.
 */
export function isShown(el: Element) {
  return el.checkVisibility ? el.checkVisibility() : (el as HTMLElement).offsetParent !== null;
}
function findShown(root: ParentNode | null | undefined, selector: string) {
  if (!root) return null;
  return [...root.querySelectorAll<HTMLElement>(selector)].find(isShown) ?? null;
}

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const isTyping = (t: EventTarget | null) =>
  t instanceof HTMLElement && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
const SCROLLABLE = ".station-panel, .info-panel, .world-menu";

/** CSS (not text) that hides the inactive era's panels in the world. */
const eraRule = (era: number) =>
  `[data-mode="world"] [data-era-panel]:not([data-era-panel="${era}"]) { display: none; }`;

/** CSS that shows the open exhibit's panel in the world. */
const exhibitRule = (id: string) =>
  `[data-mode="world"] [data-exhibit-panel="${id}"] { display: block; }`;

function defaultEra(club: string) {
  const ch = ROOMS[club]?.door.club.chapters ?? [];
  return ch.length > 1 ? ch[0] : null;
}
function stationOrder(club: string): StationKind[] {
  return ROOMS[club].stations.map((s) => s.id).filter((id) => id !== "exit");
}

export function WorldShell({
  children,
  strings,
  paths,
  labels,
  menu,
}: {
  children: ReactNode;
  strings: ShellStrings;
  paths: ShellPaths;
  labels: SceneLabels;
  menu: MenuEntry[];
}) {
  const router = useRouter();
  const pathname = usePathname();
  const cap = useSyncExternalStore(noopSubscribe, clientCap, () => null);
  const [failed, setFailed] = useState<null | "error" | "lost">(null);
  const mode: Mode = cap === null ? "pending" : !cap.ok || failed ? "flow" : "world";
  const modeRef = useRef(mode);
  useEffect(() => {
    modeRef.current = mode;
    world.set({ view: mode });
  }, [mode]);

  const rootRef = useRef<HTMLDivElement>(null);
  const [fontsOk, setFontsOk] = useState(false);
  /** "opening" while the portal opens; "done" once dismissed. Otherwise derived from readiness. */
  const [loader, setLoader] = useState<"pending" | "opening" | "done">("pending");
  /** Real readiness stages behind the loader's progress indicator. */
  const [stages, setStages] = useState({ scene: false, rooms: false, portal: false });
  const [restoring, setRestoring] = useState(false);
  const lostTimer = useRef<number | null>(null);
  /** A room entered before it finished building: the walk-in waits for it (with a notice). */
  const [preparing, setPreparing] = useState<string | null>(null);
  const pendingEnter = useRef<{ club: string; cancelled: boolean } | null>(null);
  /** Runs `go` (the walk-in) once the room is built; at once if it already is. */
  const enterWhenReady = useCallback((club: string, go: () => void) => {
    if (pendingEnter.current) pendingEnter.current.cancelled = true;
    if (roomBuilds.isReady(club)) {
      pendingEnter.current = null;
      go();
      return;
    }
    const p = { club, cancelled: false };
    pendingEnter.current = p;
    setPreparing(club);
    roomBuilds.setUrgent(club);
    // Nothing else moves while the visitor waits at the door.
    world.set({ travelling: true });
    roomBuilds.whenReady(club).then(() => {
      if (p.cancelled) return;
      pendingEnter.current = null;
      setPreparing(null);
      roomBuilds.setUrgent(null);
      world.set({ travelling: false });
      go();
    });
  }, []);
  /** Cancels a walk-in still waiting for its room (e.g. Back). Returns whether one was waiting. */
  const cancelPendingEnter = useCallback((club: string) => {
    const p = pendingEnter.current;
    if (!p || p.club !== club) return false;
    p.cancelled = true;
    pendingEnter.current = null;
    setPreparing(null);
    roomBuilds.setUrgent(null);
    world.set({ travelling: false });
    return true;
  }, []);

  const location = useWorld((s) => s.location, { kind: "tunnel", info: false } as WorldLocation);
  const station = useWorld((s) => s.station, null);
  const era = useWorld((s) => s.era, null);
  const travelling = useWorld((s) => s.travelling, false);
  const intro = useWorld((s) => s.intro, false);
  const nearDoor = useWorld((s) => s.nearDoor, null);
  const exhibit = useWorld((s) => s.exhibit, null);
  const announce = useWorld((s) => s.announce, "");
  const setAnnounce = (text: string) => world.set({ announce: text });

  /**
   * In-app history mirror (this page load): the entries visited and where we are
   * in them, so "back to the tunnel" can use the real Back button's entry.
   */
  const nav = useRef<{ stack: string[]; idx: number; cameFrom: string | null; popped: boolean }>({
    stack: [],
    idx: -1,
    cameFrom: null,
    popped: false,
  });
  /** After leaving a room via the menu, walk to this door. */
  const pendingDoor = useRef<string | null>(null);

  useEffect(() => {
    const onPop = () => {
      nav.current.popped = true;
    };
    // Back/Forward must be known before the router renders the new route. The
    // Navigation API reports traversals first; popstate (capture) is the fallback.
    type Nav = EventTarget & { addEventListener: EventTarget["addEventListener"] };
    const navApi = (window as Window & { navigation?: Nav }).navigation;
    const onNavigate = (e: Event) => {
      if ((e as Event & { navigationType?: string }).navigationType === "traverse") onPop();
    };
    navApi?.addEventListener("navigate", onNavigate);
    window.addEventListener("popstate", onPop, true);
    return () => {
      navApi?.removeEventListener("navigate", onNavigate);
      window.removeEventListener("popstate", onPop, true);
    };
  }, []);

  const say = useCallback(
    (loc: WorldLocation) => {
      if (loc.kind === "room")
        setAnnounce(strings.announce.room.replace("{club}", strings.roomNames[loc.club]));
      else setAnnounce(loc.info ? strings.announce.info : strings.announce.tunnel);
    },
    [strings],
  );

  // ---------- URL → world location ----------
  const placed = useRef(false);
  useEffect(() => {
    if (cap === null) return; // wait for the client
    const next = parseLocation(pathname, paths.matchClub);
    const popped = nav.current.popped;
    const h = nav.current;
    h.popped = false;
    if (!popped) {
      h.stack = [...h.stack.slice(0, h.idx + 1), pathname];
      h.idx = h.stack.length - 1;
    } else if (h.stack[h.idx - 1] === pathname) h.idx--;
    else if (h.stack[h.idx + 1] === pathname) h.idx++;
    else {
      h.stack = [pathname];
      h.idx = 0;
    }
    h.cameFrom = h.idx > 0 ? h.stack[h.idx - 1] : null;
    const s = world.get();

    if (!placed.current) {
      placed.current = true;
      if (next.kind === "tunnel") {
        const slug = new URLSearchParams(window.location.search).get("door");
        const door = slug ? doorBySlug(slug) : undefined;
        const pose = door ? { progress: doorProgress(door), yaw: 0 } : loadPose();
        let entered = false;
        try {
          entered = sessionStorage.getItem(ENTERED_KEY) === "1";
        } catch {
          /* no storage: ask once per load */
        }
        const gate = !entered && !next.info;
        // First tunnel visit with the 3D world: arrive in the portal chamber.
        const forced = new URLSearchParams(window.location.search).get("portal");
        const gpu = cap.ok && (!cap.software || forced === "on") && forced !== "off";
        const portal = gate && modeRef.current === "world" && gpu ? "arrival" : "off";
        if (portal === "arrival") anim.intro.lights = 0; // the tunnel lights come on as the doors open
        world.set({
          enterGate: gate,
          portal,
          location: next,
          progress: pose?.progress ?? 0,
          yaw: pose?.yaw ?? 0,
          snap: s.snap + 1,
        });
      } else {
        const door = ROOMS[next.club].door;
        world.set({
          location: next,
          station: next.match ? "match" : null,
          era: defaultEra(next.club),
          progress: doorProgress(door),
          yaw: 0,
          snap: s.snap + 1,
        });
      }
      say(next);
      return;
    }
    if (sameLocation(s.location, next)) return;
    const prev = s.location;
    // Leaving the tunnel before the portal opened (e.g. Back): no portal any more.
    if (portalActive(s.portal)) {
      anim.intro.lights = 1;
      world.set({ portal: "off" });
    }
    // Leaving the tunnel (or opening About) closes an open exhibit; it is never in the URL.
    if (s.exhibit) world.set({ exhibit: null, exhibitReturn: null });
    const animate = modeRef.current === "world";

    if (prev.kind === "tunnel" && next.kind === "tunnel") {
      world.set({ location: next });
    } else if (prev.kind === "tunnel" && next.kind === "room") {
      savePose();
      world.set({ location: next, station: null, era: defaultEra(next.club) });
      const arrive = () => world.set({ station: next.match ? "match" : null });
      if (animate)
        enterWhenReady(next.club, () => {
          playLatch();
          flyIntoRoom(next.club, arrive);
        });
      else arrive();
    } else if (prev.kind === "room" && next.kind === "room" && prev.club === next.club) {
      world.set({
        location: next,
        station: next.match ? "match" : prev.match ? "matches" : world.get().station,
      });
    } else if (prev.kind === "room" && next.kind === "tunnel") {
      const door = ROOMS[prev.club].door;
      const pose = popped ? loadPose() : null;
      // Still waiting at the door for the room to finish: the camera never went in.
      const neverEntered = cancelPendingEnter(prev.club);
      world.set({ location: next, station: null, progress: doorProgress(door), yaw: 0 });
      const settle = () => {
        const target = pendingDoor.current ? doorBySlug(pendingDoor.current) : undefined;
        pendingDoor.current = null;
        if (target) world.set({ progress: doorProgress(target) });
        else if (pose) world.set({ progress: pose.progress, yaw: pose.yaw });
      };
      if (animate && !neverEntered) flyOutOfRoom(prev.club, settle);
      else settle();
    } else if (prev.kind === "room" && next.kind === "room") {
      world.set({ location: next, station: null, era: defaultEra(next.club) });
      const arrive = () => world.set({ station: next.match ? "match" : null });
      const goIn = () =>
        enterWhenReady(next.club, () => {
          playLatch();
          flyIntoRoom(next.club, arrive);
        });
      // Still waiting at the previous room's door: go straight to the new one.
      if (animate && cancelPendingEnter(prev.club)) goIn();
      else if (animate) flyOutOfRoom(prev.club, goIn);
      else arrive();
    }
    if (!animate) world.set({ snap: world.get().snap + 1 });
    say(next);
  }, [pathname, cap, say, paths.matchClub, enterWhenReady, cancelPendingEnter]);

  // Measurement/test hook (?perf=1 only): world state and the camera's pose.
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("perf") !== "1") return;
    exposeWorld();
  }, []);

  // Keep the tunnel pose in session storage (reload and Back restore it).
  useEffect(() => {
    const id = window.setInterval(savePose, 700);
    window.addEventListener("pagehide", savePose);
    return () => {
      window.clearInterval(id);
      window.removeEventListener("pagehide", savePose);
    };
  }, []);

  // ---------- Actions ----------
  const followReturn = useCallback(
    (path: string) => {
      if (nav.current.cameFrom === path) {
        nav.current.popped = true;
        router.back();
      } else router.push(path);
    },
    [router],
  );

  const panelFor = (id: StationKind) => findShown(rootRef.current, `[data-station-panel="${id}"]`);

  const openStation = useCallback((id: StationKind | null, focus = true) => {
    const loc = world.get().location;
    if (loc.kind !== "room" || world.get().travelling) return;
    world.set({ station: id });
    if (id && focus) requestAnimationFrame(() => panelFor(id)?.focus({ preventScroll: true }));
  }, []);

  const stepStation = useCallback(
    (dir: 1 | -1) => {
      const s = world.get();
      if (s.location.kind !== "room" || s.travelling) return;
      const order = stationOrder(s.location.club);
      const idx = s.station ? order.indexOf(s.station) : -1;
      const nextIdx = clamp(idx + dir, -1, order.length - 1);
      const next = nextIdx < 0 ? null : order[nextIdx];
      if (next === s.station) return;
      if (s.location.match && s.station === "match") {
        followReturn(paths.club[s.location.club]);
        return;
      }
      openStation(next, false);
      if (next)
        setAnnounce(strings.announce.station.replace("{station}", strings.stationNames[next]));
    },
    [followReturn, openStation, paths, strings],
  );

  /** The end door's restart (defined below; doors and keys reach it through this). */
  const restartJourneyRef = useRef<() => void>(() => {});
  const enterDoor = useCallback(
    (slug: string) => {
      const door = doorBySlug(slug);
      if (!door || world.get().travelling) return;
      if (door.end) {
        restartJourneyRef.current();
        return;
      }
      if (door.hasRoom) router.push(paths.club[slug]);
      else {
        rattleDoor(slug);
        setAnnounce(`${door.club.name}: ${strings.inPreparation}`);
      }
    },
    [router, paths, strings],
  );

  const exitRoom = useCallback(() => followReturn(paths.home), [followReturn, paths]);

  // ---------- Gallery exhibits: panel state only (no URL, no history entry) ----------
  const openExhibit = useCallback(
    (id: string) => {
      const s = world.get();
      const x = getExhibit(id);
      if (!x || s.location.kind !== "tunnel" || s.location.info || s.travelling) return;
      world.set({
        exhibit: id,
        // Keep the pose from before the first exhibit, so Esc returns to where the visitor was.
        exhibitReturn: s.exhibit ? s.exhibitReturn : { progress: s.progress, yaw: s.yaw },
        progress: progressForZ(exhibitViewZ(x)),
        yaw: 0,
        announce: strings.galleryAnnounce.replace("{exhibit}", strings.exhibitNames[id] ?? id),
      });
      requestAnimationFrame(() =>
        findShown(rootRef.current, `[data-exhibit-panel="${id}"]`)?.focus({ preventScroll: true }),
      );
    },
    [strings],
  );
  const closeExhibit = useCallback((restore: boolean) => {
    const s = world.get();
    if (!s.exhibit) return;
    const id = s.exhibit;
    const r = s.exhibitReturn;
    world.set({
      exhibit: null,
      exhibitReturn: null,
      ...(restore && r ? { progress: r.progress, yaw: r.yaw } : {}),
    });
    if (restore)
      findShown(rootRef.current, `[data-exhibit-link="${id}"]`)?.focus({ preventScroll: true });
  }, []);

  const closeCurrent = useCallback(() => {
    const s = world.get();
    if (s.travelling) return;
    if (s.exhibit) {
      closeExhibit(true);
      return;
    }
    if (s.location.kind === "tunnel") {
      if (s.location.info) followReturn(paths.home);
      return;
    }
    if (s.station === "match" && s.location.match) followReturn(paths.club[s.location.club]);
    else if (s.station) {
      const id = s.station;
      openStation(null);
      findShown(rootRef.current, `[data-anchor$=":${id}"] a`)?.focus({ preventScroll: true });
    } else exitRoom();
  }, [followReturn, openStation, exitRoom, paths, closeExhibit]);

  const walkToDoor = useCallback(
    (slug: string | null) => {
      const s = world.get();
      if (s.location.kind === "room") {
        pendingDoor.current = slug;
        followReturn(paths.home);
        return;
      }
      if (s.location.info) router.push(paths.home);
      const door = slug ? doorBySlug(slug) : undefined;
      world.set({ progress: door ? doorProgress(door) : 0 });
    },
    [followReturn, router, paths],
  );

  // ---------- Scene ↔ shell ----------
  const drag = useRef<{
    x: number;
    y: number;
    sx: number;
    sy: number;
    moved: boolean;
    id: number;
  } | null>(null);
  const dragMoved = useRef(false);
  const canClick = useCallback(() => !dragMoved.current && !world.get().travelling, []);
  /** The portal could not load or render in time: enter the tunnel the plain way. */
  const portalFallback = useCallback(() => {
    if (!portalActive(world.get().portal)) return;
    anim.intro.lights = 1;
    world.set({ portal: "off", snap: world.get().snap + 1 });
    setStages((st) => ({ ...st, portal: true }));
  }, []);
  // ---------- The end door: the journey starts again (owner request, 2026-11-25) ----------
  /** Set while a restart waits for the arrival portal, which then opens by itself. */
  const autoOpen = useRef(false);
  /** How far the visitor has pushed on past the end of the walk (metres). */
  const endPush = useRef(0);
  const restartJourney = useCallback(() => {
    const s = world.get();
    if (s.location.kind !== "tunnel" || s.location.info || s.travelling) return;
    if (portalActive(s.portal)) return;
    endPush.current = 0;
    if (s.exhibit) world.set({ exhibit: null, exhibitReturn: null });
    // Through the end door straight to the entrance door of the arrival chamber (owner request,
    // 2026-11-25: no light in between).
    throughEndDoor(() => {
      const forced = new URLSearchParams(window.location.search).get("portal");
      const c = clientCap();
      const gpu = c.ok && (!c.software || forced === "on") && forced !== "off";
      const full = world.get().motion === "full";
      const snap = world.get().snap + 1;
      if (gpu && full) {
        // Back to the arrival chamber; its doors open by themselves once it is on screen.
        anim.intro.lights = 0;
        autoOpen.current = true;
        world.set({ portal: "arrival", progress: 0, yaw: 0, snap });
        // The chamber failed to appear: enter the tunnel the plain way.
        window.setTimeout(() => {
          if (autoOpen.current && world.get().portal === "arrival") {
            autoOpen.current = false;
            portalFallback();
          }
        }, 12000);
      } else {
        world.set({ progress: 0, yaw: 0, snap });
        if (full) {
          anim.intro.lights = 0;
          world.set({ intro: true });
          playIntro(() => world.set({ intro: false }));
        }
      }
      setAnnounce(strings.announce.tunnel);
    });
  }, [strings, portalFallback]);
  /** The arrival chamber is on screen after a restart: open its doors after a moment. */
  const openPortalAuto = useCallback(() => {
    if (!autoOpen.current) return;
    window.setTimeout(() => {
      autoOpen.current = false;
      if (world.get().portal !== "arrival") return;
      const full = world.get().motion === "full";
      world.set({ portal: "opening" });
      openPortal(
        () => world.set({ portal: "done", snap: full ? world.get().snap : world.get().snap + 1 }),
        () => {
          if (full) {
            world.set({ intro: true });
            playIntro(() => world.set({ intro: false }));
          } else anim.intro.lights = 1;
        },
      );
    }, 3200);
  }, []);
  /**
   * Walking on past the end of the tunnel (wheel, keys, swipe) opens the end door. Returns true
   * when the movement was taken for that.
   */
  const pushPastEnd = useCallback(
    (forward: number) => {
      const s = world.get();
      if (s.location.kind !== "tunnel" || s.location.info || forward <= 0 || s.progress < 0.999) {
        if (forward < 0) endPush.current = 0;
        return false;
      }
      endPush.current += forward;
      if (endPush.current > 2.5) restartJourney();
      return true;
    },
    [restartJourney],
  );

  useEffect(() => {
    restartJourneyRef.current = restartJourney;
  }, [restartJourney]);
  const autoOpenRef = useRef(openPortalAuto);
  useEffect(() => {
    autoOpenRef.current = openPortalAuto;
  }, [openPortalAuto]);
  const pushPastEndRef = useRef(pushPastEnd);
  useEffect(() => {
    pushPastEndRef.current = pushPastEnd;
  }, [pushPastEnd]);

  const actions = useRef({
    enterDoor,
    openStation,
    exitRoom,
    openExhibit,
    router,
    paths,
    portalFallback,
  });
  useEffect(() => {
    actions.current = {
      enterDoor,
      openStation,
      exitRoom,
      openExhibit,
      router,
      paths,
      portalFallback,
    };
  }, [enterDoor, openStation, exitRoom, openExhibit, router, paths, portalFallback]);
  const [handlers] = useState<SceneHandlers>(() => ({
    onDoor: (slug) => actions.current.enterDoor(slug),
    canClick: () => true,
    onStation: (id) => actions.current.openStation(id),
    onTicket: (slug) => actions.current.router.push(actions.current.paths.match[slug]),
    onExit: () => actions.current.exitRoom(),
    onExhibit: (id) => actions.current.openExhibit(id),
    onReady: () => {
      setStages((st) => ({ ...st, scene: true }));
      // Preload the room chunk once the tunnel is on screen (a loading stage of its own).
      import("./room")
        .catch(() => undefined)
        .finally(() => setStages((st) => ({ ...st, rooms: true })));
    },
    onPortalReady: () => {
      setStages((st) => ({ ...st, portal: true }));
      playPortalArrival();
      // After the end door: the chamber's doors open by themselves.
      autoOpenRef.current();
    },
    onPortalFailed: () => actions.current.portalFallback(),
    onContextLost: () => {
      setRestoring(true);
      if (lostTimer.current) window.clearTimeout(lostTimer.current);
      lostTimer.current = window.setTimeout(() => setFailed("lost"), 3000);
    },
    onContextRestored: () => {
      setRestoring(false);
      if (lostTimer.current) window.clearTimeout(lostTimer.current);
    },
  }));

  // Fonts first, so canvas text uses the project faces.
  useEffect(() => {
    if (mode !== "world" || fontsOk) return;
    let live = true;
    fontsReady().then(() => {
      if (live) setFontsOk(true);
    });
    return () => {
      live = false;
    };
  }, [mode, fontsOk]);

  // Hotspot registry follows the DOM.
  const contentReady = useRef(false);
  useEffect(() => {
    const shell = rootRef.current;
    if (mode !== "world" || !shell?.querySelector("#main")) {
      clearAnchors();
      return;
    }
    let raf = 0;
    // The live #main each time: while a slow page streams in, React can replace that element,
    // and scanning the old (detached) one registered nothing, not even the room's labels.
    const rescan = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const root = shell.querySelector("#main");
        if (root) scanAnchors(root);
        world.invalidate();
      });
    };
    // Scan only after the page's panels have hydrated (see ContentReady), including when that
    // happened before this effect attached its listener.
    if (contentHydrated()) contentReady.current = true;
    if (contentReady.current) rescan();
    const onReady = () => {
      contentReady.current = true;
      rescan();
    };
    window.addEventListener(CONTENT_READY, onReady);
    // Content that streams in later (slow connections: the match TV's goal player arrives after
    // the page) is registered too: rescan when elements are added or removed, and a few times
    // while a navigation settles (pages the router hides or shows change visibility, not nodes).
    const mo = new MutationObserver((list) => {
      if (contentReady.current && list.some((m) => m.addedNodes.length || m.removedNodes.length))
        rescan();
    });
    mo.observe(shell, { childList: true, subtree: true });
    // Fallback: on slow phones the ready signal can arrive late or be missed, which left every
    // hotspot (and the match TV's goal player) unregistered. After a short wait the world goes
    // ahead; the panels have long been on screen by then.
    const timers = [400, 1500, 4000].map((ms) =>
      setTimeout(() => {
        if (ms >= 1500) contentReady.current = true;
        if (contentReady.current) rescan();
      }, ms),
    );
    return () => {
      window.removeEventListener(CONTENT_READY, onReady);
      cancelAnimationFrame(raf);
      mo.disconnect();
      timers.forEach(clearTimeout);
    };
  }, [mode, pathname]);

  // The open panel's footprint, so the camera centres the scene beside it.
  useEffect(() => {
    if (mode !== "world") return;
    const measure = () => {
      const el =
        location.kind === "room" && station
          ? panelFor(station)
          : location.kind === "tunnel" && exhibit
            ? findShown(rootRef.current, `[data-exhibit-panel="${exhibit}"]`)
            : location.kind === "tunnel" && location.info
              ? findShown(rootRef.current, "[data-info-panel]")
              : null;
      watch(el);
      if (!el) return world.set({ inset: { x: 0, y: 0 } });
      const r = el.getBoundingClientRect();
      // Measured against the 3D canvas itself (not the window): on phones the browser's toolbar
      // makes the window and the canvas differ, which left the sheet covering the TV.
      const c = rootRef.current?.querySelector("canvas")?.getBoundingClientRect() ?? {
        left: 0,
        right: window.innerWidth,
        bottom: window.innerHeight,
      };
      // Side panel (laptops, phones held sideways) or bottom sheet: as laid out in world.css.
      const wide = window.matchMedia("(min-width: 900px), (orientation: landscape)").matches;
      const rtl = document.documentElement.dir === "rtl";
      const inset = wide
        ? { x: Math.round(Math.max(0, rtl ? r.right - c.left : c.right - r.left)), y: 0 }
        : { x: 0, y: Math.round(Math.max(0, c.bottom - r.top)) };
      const cur = world.get().inset;
      if (cur.x !== inset.x || cur.y !== inset.y) world.set({ inset });
    };
    // Re-measure whenever the panel changes size (its content arrives after it opens, on slow
    // connections), when its entry animation ends, and when the visible area changes.
    let watched: Element | null = null;
    const ro = new ResizeObserver(() => measure());
    const watch = (el: Element | null) => {
      if (el === watched) return;
      if (watched) {
        ro.unobserve(watched);
        watched.removeEventListener("animationend", measure);
      }
      watched = el;
      if (el) {
        ro.observe(el);
        el.addEventListener("animationend", measure);
      }
    };
    const raf = requestAnimationFrame(measure);
    window.addEventListener("resize", measure);
    window.visualViewport?.addEventListener("resize", measure);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", measure);
      window.visualViewport?.removeEventListener("resize", measure);
      watch(null);
      ro.disconnect();
    };
  }, [mode, location, station, exhibit, pathname]);

  // Loader state from real readiness: fonts, 3D engine first frame, room code, portal assets.
  const gate = useWorld((st) => st.enterGate, false);
  const portal = useWorld((st) => st.portal, "off" as PortalPhase);
  const portalOk = !portalActive(portal) || stages.portal;
  // Opening a room's page directly: the first loader stays until that room is built (later
  // walk-ins wait at the door instead, with their own notice).
  const [firstLoadDone, setFirstLoadDone] = useState(false);
  const loadingRoom = location.kind === "room" && !firstLoadDone ? location.club : null;
  const roomOk = useRoomReady(loadingRoom);
  const allReady = stages.scene && stages.rooms && portalOk && roomOk;
  const loaderState: "loading" | "ready" | "opening" | "done" =
    loader === "done" || loader === "opening"
      ? loader
      : allReady
        ? gate
          ? "ready"
          : "done"
        : "loading";
  const loadProgress =
    mode === "pending"
      ? 0.04
      : 0.1 +
        (fontsOk ? 0.25 : 0) +
        (stages.scene ? 0.3 : 0) +
        (stages.rooms ? 0.15 : 0) +
        (stages.scene && portalOk ? 0.2 : 0);

  // If the portal is not ready in reasonable time, enter the tunnel without it.
  useEffect(() => {
    if (portal !== "arrival" || stages.portal) return;
    // ?portal=on (tests on software WebGL) waits as long as it takes; failures still fall back.
    if (new URLSearchParams(window.location.search).get("portal") === "on") return;
    const id = window.setTimeout(portalFallback, 15000);
    return () => window.clearTimeout(id);
  }, [portal, stages.portal, portalFallback]);

  // The loader keeps the world inert until it is dismissed.
  const loaderVisible = mode === "pending" || (mode === "world" && loaderState !== "done");
  // Latched once (adjusting state during render, as React recommends over an effect).
  if (mode === "world" && loaderState === "done" && !firstLoadDone) setFirstLoadDone(true);
  // While the first loader waits for a room, that room gets the larger build budget.
  useEffect(() => {
    if (!loadingRoom) return;
    roomBuilds.setUrgent(loadingRoom);
    return () => roomBuilds.setUrgent(null);
  }, [loadingRoom]);
  useEffect(() => {
    const main = rootRef.current?.querySelector("#main");
    const hud = rootRef.current?.querySelector(".world-hud");
    for (const el of [main, hud]) {
      if (!el) continue;
      if (loaderVisible && mode !== "pending") el.setAttribute("inert", "");
      else el.removeAttribute("inert");
    }
  }, [loaderVisible, mode]);

  const enterWorld = useCallback(() => {
    try {
      sessionStorage.setItem(ENTERED_KEY, "1");
    } catch {
      /* fine */
    }
    const focusMain = () =>
      requestAnimationFrame(() =>
        rootRef.current?.querySelector<HTMLElement>("#main")?.focus({ preventScroll: true }),
      );
    const full = world.get().motion === "full";
    const lightsOn = () => {
      if (full) {
        world.set({ intro: true });
        playIntro(() => world.set({ intro: false }));
      } else anim.intro.lights = 1;
    };
    if (world.get().portal === "arrival") {
      // Phases 3 and 4: the portal opens and the camera flies through into the tunnel.
      setLoader("opening");
      world.set({ portal: "opening", enterGate: false });
      openPortal(() => {
        world.set({ portal: "done", snap: full ? world.get().snap : world.get().snap + 1 });
        setLoader("done");
        focusMain();
      }, lightsOn);
      return;
    }
    world.set({ enterGate: false });
    setLoader("done");
    if (world.get().location.kind === "tunnel") lightsOn();
    focusMain();
  }, []);

  // ---------- Input (world mode only) ----------
  useEffect(() => {
    if (mode !== "world") return;
    const root = rootRef.current!;
    const walk = (metres: number) => {
      closeExhibit(false);
      if (pushPastEndRef.current(metres)) return;
      const s = world.get();
      world.poke({ progress: clamp(s.progress + metres / 82, 0, 1) });
    };
    let wheelAcc = 0;
    let lastStep = 0;
    const onWheel = (e: WheelEvent) => {
      if ((e.target as Element).closest?.(SCROLLABLE)) return;
      const s = world.get();
      e.preventDefault();
      if (portalActive(s.portal)) return; // the camera belongs to the portal sequence
      if (s.intro) {
        skipIntro();
        world.set({ intro: false });
      }
      if (s.travelling) return;
      const dy = e.deltaY * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? 600 : 1);
      if (s.location.kind === "tunnel") {
        if (!s.location.info) walk(dy * 0.012);
        return;
      }
      wheelAcc += dy;
      const now = performance.now();
      if (Math.abs(wheelAcc) > 60 && now - lastStep > 550) {
        stepStation(wheelAcc > 0 ? 1 : -1);
        wheelAcc = 0;
        lastStep = now;
      }
    };

    // Doors requested by repeated key presses advance from the target, not the gliding camera.
    let pending: { p: number; at: number } | null = null;
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || isTyping(e.target)) return;
      const s = world.get();
      if (loaderVisible) return;
      if (s.intro && e.key !== "Tab") {
        skipIntro();
        world.set({ intro: false });
      }
      const onControl = e.target instanceof Element && !!e.target.closest("a,button,summary");
      if (e.key === "Escape" || (e.key === "Backspace" && !onControl)) {
        e.preventDefault();
        closeCurrent();
        return;
      }
      if (s.travelling) return;
      const fwd = e.key === "ArrowUp" || e.key === "w" || e.key === "W";
      const back = e.key === "ArrowDown" || e.key === "s" || e.key === "S";
      if (s.location.kind === "room") {
        if ((e.target as Element).closest?.(SCROLLABLE) && (fwd || back)) return; // let panels scroll
        if (e.key === "ArrowRight" || fwd) {
          e.preventDefault();
          stepStation(1);
        } else if (e.key === "ArrowLeft" || back) {
          e.preventDefault();
          stepStation(-1);
        }
        return;
      }
      if (s.location.info) return;
      if (fwd || back) {
        e.preventDefault();
        walk(fwd ? 2.5 : -2.5);
      } else if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        e.preventDefault();
        const recent = pending && performance.now() - pending.at < 900;
        const from = recent ? pending!.p : s.progress;
        const ps = DOORS.map(doorProgress);
        const idx =
          e.key === "ArrowRight"
            ? ps.findIndex((p) => p > from + 0.01)
            : (ps
                .map((p, i) => (p < from - 0.01 ? i : -1))
                .filter((i) => i >= 0)
                .pop() ?? -1);
        const p = idx >= 0 ? ps[idx] : e.key === "ArrowLeft" ? 0 : s.progress;
        closeExhibit(false);
        pending = { p, at: performance.now() };
        world.set({ progress: p, yaw: 0 });
      } else if ((e.key === "Enter" || e.key === " ") && !onControl && s.nearDoor) {
        e.preventDefault();
        enterDoor(s.nearDoor);
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      dragMoved.current = false;
      if (portalActive(world.get().portal)) return;
      if (
        e.button !== 0 ||
        (e.target as Element).closest("a,button,input,select,textarea," + SCROLLABLE)
      )
        return;
      const s = world.get();
      if (s.intro) {
        skipIntro();
        world.set({ intro: false });
      }
      drag.current = {
        x: e.clientX,
        y: e.clientY,
        sx: e.clientX,
        sy: e.clientY,
        moved: false,
        id: e.pointerId,
      };
    };
    const onPointerMove = (e: PointerEvent) => {
      const d = drag.current;
      const s = world.get();
      if (!d) {
        if (e.pointerType === "mouse") {
          world.poke({
            pointer: {
              x: (e.clientX / window.innerWidth) * 2 - 1,
              y: -((e.clientY / window.innerHeight) * 2 - 1),
            },
          });
        }
        return;
      }
      if (e.pointerId !== d.id) return;
      const dx = e.clientX - d.x;
      const dy = e.clientY - d.y;
      d.x = e.clientX;
      d.y = e.clientY;
      if (!d.moved && Math.hypot(e.clientX - d.sx, e.clientY - d.sy) > 6) {
        d.moved = true;
        dragMoved.current = true;
        try {
          root.setPointerCapture(e.pointerId);
        } catch {
          /* pointer already released */
        }
      }
      if (!d.moved || s.travelling) return;
      const yawLimit = s.location.kind === "room" ? 0.7 : 0.9;
      const patch: Partial<WorldState> = { yaw: clamp(s.yaw + dx * 0.004, -yawLimit, yawLimit) };
      if (s.location.kind === "tunnel" && !s.location.info) {
        if (s.exhibit) {
          closeExhibit(false);
          return;
        }
        // Drag/swipe up walks forward; on past the end, it opens the end door.
        if (pushPastEndRef.current((-dy * (e.pointerType === "mouse" ? 0.03 : 0.045)) / 1)) return;
        patch.progress = clamp(
          s.progress - (dy * (e.pointerType === "mouse" ? 0.03 : 0.045)) / 82,
          0,
          1,
        );
      }
      world.poke(patch);
    };
    const onPointerUp = (e: PointerEvent) => {
      const d = drag.current;
      drag.current = null;
      if (!d || e.pointerId !== d.id) return;
      const s = world.get();
      const dx = e.clientX - d.sx;
      const dy = e.clientY - d.sy;
      if (
        s.location.kind === "room" &&
        e.pointerType !== "mouse" &&
        Math.abs(dy) > 50 &&
        Math.abs(dy) > Math.abs(dx) * 1.3
      ) {
        stepStation(dy < 0 ? 1 : -1);
      }
    };
    const onLeave = () => world.poke({ pointer: { x: 0, y: 0 } });

    root.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("keydown", onKey);
    root.addEventListener("pointerdown", onPointerDown);
    root.addEventListener("pointermove", onPointerMove);
    root.addEventListener("pointerup", onPointerUp);
    root.addEventListener("pointercancel", onPointerUp);
    document.documentElement.addEventListener("pointerleave", onLeave);
    return () => {
      root.removeEventListener("wheel", onWheel);
      window.removeEventListener("keydown", onKey);
      root.removeEventListener("pointerdown", onPointerDown);
      root.removeEventListener("pointermove", onPointerMove);
      root.removeEventListener("pointerup", onPointerUp);
      root.removeEventListener("pointercancel", onPointerUp);
      document.documentElement.removeEventListener("pointerleave", onLeave);
    };
  }, [mode, loaderVisible, closeCurrent, stepStation, enterDoor, closeExhibit]);

  // Delegated clicks on the server-rendered panels (station links, era switch, return links).
  const onClickCapture = (e: React.MouseEvent) => {
    const a = (e.target as Element).closest("a");
    if (!a || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (a.dataset.return !== undefined) {
      const path = new URL(a.href).pathname;
      if (nav.current.cameFrom === path) {
        e.preventDefault();
        nav.current.popped = true;
        router.back();
      }
      return;
    }
    if (a.dataset.exhibitLink) {
      e.preventDefault(); // never a URL or history change, in any layout
      if (mode === "world") openExhibit(a.dataset.exhibitLink);
      else findShown(rootRef.current, `[data-exhibit-panel="${a.dataset.exhibitLink}"]`)?.focus();
      return;
    }
    if (a.dataset.exhibitClose !== undefined) {
      e.preventDefault();
      closeExhibit(true);
      return;
    }
    if (mode !== "world") return; // readable layout: ordinary in-page links
    if (a.dataset.restart !== undefined) {
      e.preventDefault();
      restartJourneyRef.current();
      return;
    }
    if (a.dataset.stationLink) {
      e.preventDefault();
      openStation(a.dataset.stationLink as StationKind);
    } else if (a.dataset.stationClose !== undefined) {
      e.preventDefault();
      closeCurrent();
    } else if (a.dataset.eraLink) {
      e.preventDefault();
      world.set({ era: Number(a.dataset.eraLink) });
    } else if (a.dataset.doorLink && world.get().travelling) {
      e.preventDefault();
    }
  };

  // Tabbing to a door hotspot walks the camera to that door.
  const onFocusCapture = (e: React.FocusEvent) => {
    if (mode !== "world") return;
    const cap = (e.target as Element).closest<HTMLElement>("[data-anchor^='exhibit:']");
    if (cap) {
      // Keyboard focus only: a mouse click must not move the camera before the pose is saved.
      if (!(e.target as Element).matches(":focus-visible")) return;
      const s = world.get();
      const x = getExhibit(cap.dataset.anchor!.slice(8));
      if (x && s.location.kind === "tunnel" && !s.exhibit && !s.travelling)
        world.set({ progress: progressForZ(x.z + 3), yaw: 0 });
      return;
    }
    const li = (e.target as Element).closest<HTMLElement>("[data-anchor^='door:']");
    const s = world.get();
    if (!li || s.location.kind !== "tunnel" || s.travelling) return;
    const door = doorBySlug(li.dataset.anchor!.slice(5));
    if (door) world.set({ progress: doorProgress(door), yaw: 0 });
  };

  const near = nearDoor ? doorBySlug(nearDoor) : undefined;
  const locKind = location.kind === "room" ? "room" : location.info ? "info" : "tunnel";
  const locationLabel =
    location.kind === "room"
      ? strings.hud.locationRoom.replace("{club}", strings.roomNames[location.club])
      : location.info
        ? strings.hud.locationInfo
        : strings.hud.locationTunnel;

  return (
    <div
      ref={rootRef}
      className="world-root"
      data-mode={mode}
      data-loc={locKind}
      data-station={station ?? ""}
      data-era={era ?? ""}
      data-travelling={travelling ? "true" : "false"}
      data-room={location.kind === "room" ? location.club : ""}
      data-exhibit={exhibit ?? ""}
      data-portal={portalActive(portal) ? "active" : ""}
      onClickCapture={onClickCapture}
      onFocusCapture={onFocusCapture}
    >
      {mode === "world" && fontsOk && (
        <SceneBoundary onError={() => setFailed("error")}>
          <WorldScene labels={labels} handlers={handlers} canClick={canClick} />
        </SceneBoundary>
      )}
      {mode === "world" && <div className="world-vignette" aria-hidden="true" />}

      {mode === "flow" && (
        <p className="world-flow-note" role="status">
          {failed === "lost" ? strings.lostNote : strings.flowNote}
        </p>
      )}

      {mode === "world" && exhibit && <style>{exhibitRule(exhibit)}</style>}
      {mode === "world" && era !== null && (
        // A two-era room shows one era at a time in the world; the readable layout shows both.
        <style>{eraRule(era)}</style>
      )}

      {children}

      {mode !== "pending" && (
        <WorldHud
          strings={strings.hud}
          paths={paths}
          menu={menu}
          locationLabel={locationLabel}
          world3d={mode === "world"}
          coarse={cap?.ok ? cap.coarse : false}
          intro={intro}
          onWalkTo={walkToDoor}
          onSkipIntro={() => {
            skipIntro();
            world.set({ intro: false });
          }}
        />
      )}

      {loaderVisible && (
        <WorldLoader
          strings={strings.loader}
          state={mode === "pending" || loaderState === "done" ? "loading" : loaderState}
          progress={loadProgress}
          cinematic={mode === "world" && portalActive(portal) && stages.portal}
          onEnter={enterWorld}
        />
      )}
      {restoring && mode === "world" && (
        <p className="world-flow-note" role="status">
          {strings.loader.loading}
        </p>
      )}
      {preparing && mode === "world" && !loaderVisible && (
        <p className="world-flow-note" role="status" data-preparing={preparing}>
          {strings.preparingRoom.replace("{club}", strings.roomNames[preparing] ?? preparing)}
        </p>
      )}

      <p className="sr-only" aria-live="polite">
        {announce}
      </p>
      <p className="sr-only" aria-live="polite">
        {near && location.kind === "tunnel"
          ? strings.announce.near.replace("{door}", near.club.name)
          : ""}
      </p>
    </div>
  );
}
