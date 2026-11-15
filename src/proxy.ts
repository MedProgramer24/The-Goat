import createMiddleware from "next-intl/middleware";
import { type NextRequest, NextResponse } from "next/server";
import { ROOMS } from "./components/world/layout";
import { placeholderMatches } from "./content/placeholder";
import { isSupportedLocale } from "./i18n/locales";
import { routing } from "./i18n/routing";
import messages from "./messages/en.json";

// Next.js 16 renamed Middleware to Proxy. Locale handling is delegated to next-intl.
const intl = createMiddleware(routing);

// Only built rooms have an address; matches open on a room's match display.
const known = {
  clubs: new Set(Object.keys(ROOMS)),
  matches: new Set(
    placeholderMatches
      .filter((m) => ROOMS[m.club.slug]?.stations.some((s) => s.id === "match"))
      .map((m) => m.slug),
  ),
};

/**
 * Unknown club/match slugs must return a real 404. With Cache Components the
 * page streams before `notFound()` can run (status stays 200), and
 * `dynamicParams = false` is unavailable, so the check happens here, before
 * rendering. A plain response is used instead of a rewrite, avoiding the
 * Next 16 origin mismatch under explicit hostnames (spec amendment A-001).
 */
function notFound(locale: string): NextResponse {
  const t = messages.NotFound;
  const html = `<!doctype html><html lang="${locale}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>${t.title} · GOAT</title></head><body style="margin:0;min-height:100vh;display:grid;place-content:center;gap:12px;padding:16px;background:#0b0c0d;color:#f2efe8;font-family:system-ui,sans-serif;text-align:center"><h1 style="margin:0;font-size:40px;text-transform:uppercase">${t.title}</h1><p style="margin:0;color:#9ba1a9">${t.body}</p><p style="margin:0"><a href="/${locale}" style="color:#e2a23a">${t.back}</a></p></body></html>`;
  return new NextResponse(html, {
    status: 404,
    headers: { "content-type": "text/html; charset=utf-8", "x-robots-tag": "noindex" },
  });
}

export default function proxy(request: NextRequest) {
  const m = /^\/([^/]+)\/(clubs|matches)\/([^/]+)\/?$/.exec(request.nextUrl.pathname);
  if (m && isSupportedLocale(m[1])) {
    const kind = m[2] as keyof typeof known;
    if (!known[kind].has(decodeURIComponent(m[3]) as never)) return notFound(m[1]);
  }
  return intl(request);
}

export const config = {
  // Skip Next internals, API routes and any path containing a file extension
  // (robots.txt, favicon.ico, static assets).
  matcher: "/((?!api|_next|_vercel|.*\\..*).*)",
};
