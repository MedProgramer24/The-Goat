import { ROOMS } from "./layout";

/** Where the visitor is in the world, derived from the URL (the single source of truth). */
export type WorldLocation =
  { kind: "tunnel"; info: boolean } | { kind: "room"; club: string; match: string | null };

/**
 * Parses a locale-prefixed pathname such as /en, /en/about, /en/clubs/x, /en/matches/y.
 * `matchClub` maps every match page's slug to its club (built on the server, so the
 * client does not carry the match archive).
 */
export function parseLocation(pathname: string, matchClub: Record<string, string>): WorldLocation {
  const parts = pathname.split("/").filter(Boolean).slice(1); // drop locale
  // The Hall of Trophies, past the tunnel's end.
  if (parts[0] === "hall") return { kind: "room", club: "hall", match: null };
  if (parts[0] === "clubs" && parts[1] && ROOMS[parts[1]] && parts[1] !== "hall") {
    return { kind: "room", club: parts[1], match: null };
  }
  if (parts[0] === "matches" && parts[1]) {
    const club = Object.hasOwn(matchClub, parts[1]) ? matchClub[parts[1]] : undefined;
    if (club && ROOMS[club]) return { kind: "room", club, match: parts[1] };
  }
  return { kind: "tunnel", info: parts[0] === "about" };
}

export function sameLocation(a: WorldLocation, b: WorldLocation) {
  if (a.kind !== b.kind) return false;
  if (a.kind === "tunnel" && b.kind === "tunnel") return a.info === b.info;
  if (a.kind === "room" && b.kind === "room") return a.club === b.club && a.match === b.match;
  return false;
}
