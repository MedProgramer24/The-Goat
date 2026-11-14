import createMiddleware from "next-intl/middleware";
import { routing } from "./i18n/routing";

// Next.js 16 renamed Middleware to Proxy. This handles locale detection and
// the internal rewrite of "/" to the default-locale segment.
export default createMiddleware(routing);

export const config = {
  // Skip Next internals, API routes and any path containing a file extension
  // (robots.txt, favicon.ico, static assets).
  matcher: "/((?!api|_next|_vercel|.*\\..*).*)",
};
