# Dependency Advisories Register

Known advisories that are deliberately deferred. Re-check every entry **at each milestone gate** and **before the public-launch gate**. An open entry blocks public launch unless the owner records a decision to accept it.

Re-check commands:

```
npm audit              # all dependencies
npm audit --omit=dev   # production only; must stay at 0
```

---

## ADV-001 — minimatch glob-expansion denial of service (dev-only)

| Field | Value |
|---|---|
| Advisory | [GHSA-g3hv-75wg-m249](https://github.com/advisories/GHSA-g3hv-75wg-m249): "minimatch has potential denial of service via globparts amplification" |
| Weakness | CWE-405 (asymmetric resource consumption). npm reports no CVSS score. |
| Severity (npm) | moderate. Shows up as 8 "moderate" entries, all from this single advisory. |
| Affected package | `minimatch` 10.2.6, vulnerable range `>=7.0.0 <11.0.1` |
| Location | `node_modules/@typescript-eslint/typescript-estree/node_modules/minimatch` |
| Dependency chain | `eslint-config-next@16.4.6` → `typescript-eslint@8.72.2` → `@typescript-eslint/typescript-estree` → `minimatch` |
| Scope | **Development only** (lint toolchain). `npm audit --omit=dev` reports 0 vulnerabilities. Nothing from this chain ships in the site. |
| npm's proposed fix | Downgrade to `eslint-config-next@15.5.29`, a major downgrade that no longer matches Next.js 16. **Rejected.** |
| Other options considered | An npm `overrides` entry forcing `minimatch@>=11.0.1`. **Rejected** by the owner (2026-11-14): it forces a major version under `typescript-eslint`. |
| Why deferral is acceptable | The DoS needs attacker-controlled glob patterns passed to the linter. Our patterns come from our own config files. Only lint is affected, not production. |
| Decision | Keep current versions. Re-check at each milestone and before public launch. Resolve by upgrading once `typescript-eslint` / `eslint-config-next` ship a patched `minimatch`. |
| Recorded | 2026-11-14 |
| Status | **Open** |

### Re-check log

| Date | Milestone | Result |
|---|---|---|
| 2026-11-14 | M1 scaffold | Open. No patched upstream version adopted. Production audit: 0. |
