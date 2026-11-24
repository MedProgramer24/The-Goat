import type { GoalVideo } from "@/content/career";

/** Labels for the kind of upload (archive videos; featured videos predate the field). */
export type VideoKindStrings = {
  /** "Goal clip" */
  clip: string;
  /** "Match video, from {time}" */
  matchFrom: string;
};

const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

/** "Goal clip", "Match video, from 3:52", or "" for a video without a kind. */
export function videoKind(v: GoalVideo, strings: VideoKindStrings) {
  if (v.kind === "goal-clip") return strings.clip;
  if (v.kind === "match-video") return strings.matchFrom.replace("{time}", clock(v.start ?? 0));
  // "highlights": the entry's own label already reads "Match highlights".
  return "";
}
