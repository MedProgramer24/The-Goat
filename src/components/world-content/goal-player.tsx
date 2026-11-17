"use client";

import { useEffect, useRef, useState } from "react";
import type { GoalVideo } from "@/content/career";

export type GoalPlayerStrings = {
  /** "Play the goal" / "Play: {goal}" */
  play: string;
  /** Accessible name of the video frame: "Goal video: {title}" */
  frame: string;
  /** Group label for the goal choice when a match has several. */
  choose: string;
};

const embed = (id: string) =>
  `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&playsinline=1`;

/**
 * Goal video player. Nothing loads from YouTube until the visitor presses play
 * (privacy-enhanced domain, no cookies before playback). `variant="tv"` lies on the
 * match display's picture in the 3D world (anchored as a "screen"); `variant="inline"`
 * sits in the match panel in the readable layout. Leaving the match display stops it.
 */
export function GoalPlayer({
  videos,
  strings,
  variant,
  anchor,
  match,
}: {
  videos: GoalVideo[];
  strings: GoalPlayerStrings;
  variant: "tv" | "inline";
  /** `screen:<club>` for the TV variant. */
  anchor?: string;
  /** The TV variant plays only while this match is open on the match display. */
  match?: string;
}) {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  // The TV plays only while its match is open on the match display. The router keeps the
  // match page mounted (hidden) after leaving and hides it a moment later, so the TV stops on
  // the visitor's own action instead: a link away from this match, Back/Forward, or Esc. The
  // cleanup (page hidden or removed) stays as the safety net.
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // Captured now: when the router hides the page, React detaches refs before this cleanup runs.
    const el = box.current;
    const stop = () => {
      el?.querySelectorAll("iframe").forEach((f) => (f.src = "about:blank"));
      setPlaying(false);
    };
    if (variant !== "tv") return stop;
    const away = (path: string) => !path.endsWith(`/matches/${match}`);
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.("a[href]");
      if (!a || el?.contains(a)) return;
      const url = new URL((a as HTMLAnchorElement).href, window.location.href);
      if (url.origin === window.location.origin && away(url.pathname)) stop();
    };
    const onHistory = () => {
      if (away(window.location.pathname)) stop();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") stop();
    };
    document.addEventListener("click", onClick, true);
    window.addEventListener("popstate", onHistory);
    window.addEventListener("keydown", onKey, true);
    return () => {
      document.removeEventListener("click", onClick, true);
      window.removeEventListener("popstate", onHistory);
      window.removeEventListener("keydown", onKey, true);
      stop();
    };
  }, [variant, match]);

  const v = videos[index];
  const label = (x: GoalVideo) => strings.play.replace("{goal}", x.label);

  return (
    <div
      ref={box}
      className={["goal-player", `goal-player-${variant}`, variant === "tv" && "hotspot"]
        .filter(Boolean)
        .join(" ")}
      data-anchor={anchor}
      data-playing={playing ? "" : undefined}
    >
      <div className="goal-player-screen">
        {playing ? (
          <iframe
            key={v.youtubeId}
            src={embed(v.youtubeId)}
            title={strings.frame.replace("{title}", v.title)}
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
          />
        ) : (
          <button type="button" className="goal-player-play" onClick={() => setPlaying(true)}>
            <span className="goal-player-icon" aria-hidden="true" />
            <span>{label(v)}</span>
          </button>
        )}
      </div>
      {videos.length > 1 && (
        <div className="goal-player-choice" role="group" aria-label={strings.choose}>
          {videos.map((x, i) => (
            <button
              key={x.youtubeId}
              type="button"
              aria-pressed={i === index}
              onClick={() => {
                setIndex(i);
                setPlaying(true);
              }}
            >
              {x.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
