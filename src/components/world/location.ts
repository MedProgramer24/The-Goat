import { getPlaceholderMatch } from "@/content/placeholder";
import { ROOMS } from "./layout";

/** Where the visitor is in the world, derived from the URL (the single source of truth). */
export type WorldLocation =
  { kind: "tunnel"; info: boolean } | { kind: "room"; club: string; match: string | null };

/** Parses a locale-prefixed pathname such as /en, /en/about, /en/clubs/x, /en/matches/y. */
export function parseLocation(pathname: string): WorldLocation {
  const parts = pathname.split("/").filter(Boolean).slice(1); // drop locale
  if (parts[0] === "clubs" && parts[1] && ROOMS[parts[1]]) {
    return { kind: "room", club: parts[1], match: null };
  }
  if (parts[0] === "matches" && parts[1]) {
    const m = getPlaceholderMatch(parts[1]);
    if (m && ROOMS[m.club.slug]) return { kind: "room", club: m.club.slug, match: m.slug };
  }
  return { kind: "tunnel", info: parts[0] === "about" };
}

export function sameLocation(a: WorldLocation, b: WorldLocation) {
  if (a.kind !== b.kind) return false;
  if (a.kind === "tunnel" && b.kind === "tunnel") return a.info === b.info;
  if (a.kind === "room" && b.kind === "room") return a.club === b.club && a.match === b.match;
  return false;
}
