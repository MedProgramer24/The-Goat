import { gsap } from "gsap";
import { SLICE_DOORS } from "./layout";
import { tunnel } from "./store";

/**
 * Animated values read by the scene every frame. GSAP tweens these plain
 * objects; each update requests a frame (frameloop="demand").
 */
export const anim = {
  /** Camera blend from the rail (0) to standing in front of `door` (1). */
  focus: { t: 0, door: null as string | null },
  doors: Object.fromEntries(
    SLICE_DOORS.map((d) => [d.club.slug, { hinge: 0, flood: 0 }]),
  ) as Record<string, { hinge: number; flood: number }>,
  /** Intro: 0 = lights off, 1 = all on. */
  intro: { lights: 1 },
};

let current: gsap.core.Timeline | null = null;

/** Point of no return in the opening timeline (seconds): after this, navigation proceeds. */
const COMMIT_AT = 0.85;

export function isAnimating() {
  return !!current && current.isActive();
}

/**
 * Opening sequence (≤ 1.2 s): face the door, swing it open, flood with light,
 * fade the overlay, then navigate. Interruptible (cancelOpening) until COMMIT_AT.
 */
export function openDoor(slug: string, overlay: HTMLElement | null, navigate: () => void) {
  current?.kill();
  const reduced = tunnel.get().motion === "reduced";
  const d = anim.doors[slug];
  anim.focus.door = slug;
  tunnel.set({ activeDoor: slug });
  const tick = () => tunnel.invalidate();

  if (reduced) {
    anim.focus.t = 1;
    d.hinge = 1;
    d.flood = 1;
    tick();
    current = gsap
      .timeline({ onComplete: navigate })
      .to(overlay, { opacity: 1, duration: 0.2, ease: "none" });
    return;
  }

  current = gsap
    .timeline({ onUpdate: tick, onComplete: navigate })
    .to(anim.focus, { t: 1, duration: 0.45, ease: "power2.inOut" }, 0)
    .to(d, { hinge: 1, duration: 0.5, ease: "power3.out" }, 0.35)
    .to(d, { flood: 1, duration: 0.45, ease: "power1.in" }, 0.55)
    .to(overlay, { opacity: 1, duration: 0.35, ease: "power1.in" }, COMMIT_AT);
}

/** Reverses an opening that has not reached the point of no return. Returns true if cancelled. */
export function cancelOpening(): boolean {
  if (!current || !current.isActive() || current.time() >= COMMIT_AT) return false;
  const tl = current;
  tl.eventCallback("onComplete", null);
  tl.eventCallback("onReverseComplete", () => {
    anim.focus.door = null;
    tunnel.set({ activeDoor: null });
  });
  tl.reverse();
  return true;
}

/**
 * Return from a club page: start facing the open door, then close it and step
 * back onto the rail. Instant under reduced motion.
 */
export function returnToDoor(slug: string, overlay: HTMLElement | null) {
  current?.kill();
  const d = anim.doors[slug];
  if (!d) return;
  const reduced = tunnel.get().motion === "reduced";
  anim.focus.door = slug;
  const done = () => {
    anim.focus.door = null;
    tunnel.set({ activeDoor: null });
  };
  if (reduced) {
    anim.focus.t = 0;
    d.hinge = 0;
    d.flood = 0;
    if (overlay) overlay.style.opacity = "0";
    done();
    tunnel.invalidate();
    return;
  }
  anim.focus.t = 1;
  d.hinge = 1;
  d.flood = 1;
  if (overlay) overlay.style.opacity = "1";
  tunnel.set({ activeDoor: slug });
  current = gsap
    .timeline({ onUpdate: () => tunnel.invalidate(), onComplete: done })
    .to(overlay, { opacity: 0, duration: 0.35, ease: "power1.out" }, 0)
    .to(d, { flood: 0, duration: 0.5, ease: "power1.out" }, 0.1)
    .to(d, { hinge: 0, duration: 0.6, ease: "power2.inOut" }, 0.2)
    .to(anim.focus, { t: 0, duration: 0.7, ease: "power2.inOut" }, 0.45);
}

/** First-visit intro: ceiling lights switch on from near to far (≤ 2.4 s). Skippable. */
export function playIntro(onDone: () => void) {
  anim.intro.lights = 0;
  current?.kill();
  current = gsap
    .timeline({ onUpdate: () => tunnel.invalidate(), onComplete: onDone })
    .to(anim.intro, {
      lights: 1,
      duration: 2.4,
      ease: "power1.inOut",
    });
}

export function skipIntro() {
  if (anim.intro.lights < 1) {
    current?.progress(1);
  }
}
