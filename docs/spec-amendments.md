# Specification Amendments

Spec V8.1 is the frozen baseline (approved 2026-11-14). Changes are recorded here as dated amendments. Each states what changed, why, and who approved it.

---

## A-001 — Locale prefix on every URL (2026-11-14)

**Supersedes:** V2 §7 "English at the root, `/pt`, `/es` and `/ar` added later" (`localePrefix: "as-needed"`).

**Change:**

- Every page lives under a locale prefix: `/en`, `/en/clubs/...`, `/en/matches/...`. Future locales follow the same pattern (`/pt/...`, `/es/...`, `/ar/...`).
- `/` and any unprefixed path redirect (HTTP 307) to the `/en` equivalent. They are never rewritten.
- **Canonical:** the page's own locale URL (`/en/...`).
- **hreflang:** one alternate per locale, plus `x-default` pointing at the unprefixed path, which redirects to the best-matching locale.
- The sitemap lists every locale URL, with the same alternates.
- hreflang is declared in page metadata only. next-intl's `Link` response header is disabled (`alternateLinks: false`) so there is one source of truth.

**Why:** with `as-needed`, serving English at `/` relies on an internal proxy rewrite (`/` → `/en`). In Next.js 16.4.6, when the server binds to an explicit address (`-H 127.0.0.1`, required so local servers aren't reachable from the network), the proxy's request URL uses `localhost` while the router's origin is `127.0.0.1`. Next.js then treats the rewrite as external, proxies it over the network, and the page fails to load. `always` uses only redirects, so the problem can't occur. A side benefit: adding a locale never changes an existing URL.

**Approved by:** project owner, 2026-11-14.

**Verification:** `tests/e2e/routing.spec.ts` checks the root redirect, direct `/en`, unprefixed redirects, no redirect loops, 404 under the locale, no rewrite, no duplicate `Link` hreflang, canonical/hreflang/x-default, the sitemap, and that internal links carry the locale.
