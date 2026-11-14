# GOAT

An independent, evidence-first fan archive of Cristiano Ronaldo's club career.

> **Independent fan project.** Not affiliated with, endorsed by, or connected to Cristiano Ronaldo, any club, league or competition organiser.

**Status:** Milestone 1 (M1), in private development. The current pilot is Sporting CP 2002–03, HTML only. There is no 3D and no published match data yet.

## Principles

- **No invented data.** Every fact cites a source, and anything unknown stays `null`.
- **Uncertainty is shown, not hidden.** Disputes and gaps are visible in the UI and in the audit.
- **Content is real HTML.** It is accessible without WebGL, and readable without JavaScript.

## Requirements

- Node.js 24 (`.nvmrc`; `package.json` `engines` is `^24`; CI uses the latest 24.x)
- npm

## Commands

| Command                     | What it does                                                                                           |
| --------------------------- | ------------------------------------------------------------------------------------------------------ |
| `npm run dev`               | Start the development server                                                                           |
| `npm run build`             | Production build                                                                                       |
| `npm run lint`              | ESLint, including the "no hard-coded UI strings" rule                                                  |
| `npm run typecheck`         | Generate route types, then run `tsc --noEmit`                                                          |
| `npm run check:logical-css` | Fail on physical-direction styling (`ml-*`, `text-left`, …)                                            |
| `npm run format`            | Prettier (with Tailwind class sorting)                                                                 |
| `npm run test`              | Vitest unit tests                                                                                      |
| `npm run test:e2e`          | Playwright + axe against the production build, with and without JavaScript. Run `npm run build` first. |
| `npm run ci`                | Everything above, in CI order                                                                          |

The first time you run e2e tests, install the browser with `npx playwright install chromium`.

Local servers (`dev`, `start`, and the Playwright test server on port 3100) bind to `127.0.0.1` only, so other machines on the network can't reach them.

## Localisation

- English is the only launch locale. **Every page lives under a locale prefix** (`localePrefix: "always"`): `/en`, `/en/...`. `/` and any unprefixed path redirect (307) to the `/en` equivalent. See spec amendment A-001 in `docs/spec-amendments.md`.
- Canonical and hreflang URLs come from `src/i18n/alternates.ts`. Each page declares its canonical (`/en/...`), one alternate per locale, and `x-default` (the unprefixed path). Absolute URLs use `SITE_URL`, which defaults to `http://127.0.0.1:3000` until a public domain exists.
- Internal links must use `Link` from `src/i18n/navigation.ts`, not `next/link`, so they always carry the locale.
- UI strings live in `src/messages/<locale>.json`. JSX string literals are a lint error.
- Use logical CSS only (`ms-*`/`me-*`, `start-*`/`end-*`, `text-start`). `dir` is set from the locale, and `ar` is already registered as right-to-left.
- The locale registry is `src/i18n/locales.ts`.

## Project layout

```
docs/m1/          M1 research notes: pilot universe, source spike, browser checklist
scripts/          Repository checks (logical-CSS guard)
src/app/[locale]/ Routes (root layout lives under the locale segment)
src/i18n/         Locale registry, next-intl routing and request config
src/messages/     Message catalogues
src/proxy.ts      Locale proxy (Next.js 16 "Proxy", formerly Middleware)
tests/unit/       Vitest
tests/e2e/        Playwright + axe
```

## Branching

M1 work happens on the `m1` branch and is merged to `master` only with the owner's approval.
