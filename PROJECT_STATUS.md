# PROJECT STATUS — Mercenta Partners Vendor Portal (Mercenta-v2)

**Status: VERIFIED LOCAL CHECKPOINT — NOT COMMITTED, NOT DEPLOYED.**

## PLAIN SUMMARY (OWNER-FACING)
The portal now exists inside your existing site and works on this machine. You can sign in as a brand
or as a Mercenta admin, see your own five brand screens and four admin screens, and switch between
**demo data** (make-believe, seeded) and **live data** (real, and empty until real orders arrive).
Nobody can see demo rows while in live mode — the database itself refuses, not just the screen.
Sixteen automatic checks pass, and the project builds without errors. Nothing is published to the
internet yet, and none of this is saved in your GitHub copy until you say so.

## Resume block
- **Next action if a new session starts:** run `pnpm test:e2e` and `pnpm run build`; both were green at
  the end of the 2026-12-15 session. Then decide: commit, or build the ASIN→brand map.
- **Port:** 5185 (`pnpm dev`), registered in `~/.cline/DEV_PORTS.md`.
- **Database:** shared Supabase project `Mercenta App` (`gqzhgngicjzeeggmvijf`), Postgres schema `portal`,
  exposed as `public,graphql_public,portal`.
- **Secrets:** `~/.config/mercenta/portal-v2.env` (0600) and `.env.local` (git-ignored).

## Checklist
| Area | State | Truth |
|---|---|---|
| Secrets vault + `.env.local` | **DONE** | 1653-byte env file, mode 600, git-ignored; master token deliberately excluded from the app env |
| Dev port pinned | **DONE** | `next dev --turbopack -p 5185`; registry row added; next free port 5186 |
| Dependencies installed | **DONE** | 989 packages; native builds allowed only for oxide/sharp/unrs-resolver |
| `portal` schema + RLS | **DONE** | 8 tables, RLS on all, 15 policies, `is_demo` on every table, `anon` locked out |
| Demo seed | **DONE** | 3 demo brands, 8 POs, 14 lines, 4 shipments, 5 claims, 4 SKUs, 2 emails |
| Demo/Live toggle | **DONE** | Server action writes the cookie; verified by Playwright both directions |
| Supabase auth + role routing | **DONE** | `/login`, middleware guards, brand→`/dashboard`, admin→`/admin` |
| `PortalShell` (one shell, 2 navs) | **DONE** | Mercenta header only; workspace + NavUser in footer; `exact` flag stops double highlighting |
| Brand portal (5 routes) | **DONE** | Overview, Purchase Orders, Shipments, Returns & Chargebacks, Catalog |
| Admin console (4 routes) | **DONE** | Control Tower, Brands & SKUs, DHL Logistics, Mail |
| Catalogue CSV upload | **DONE** | Real CSV parse → `/api/catalog/upload` → `Pending Mercenta Review` |
| SKU approve/reject | **DONE** | `/api/admin/approve-sku`, admin-only |
| Mail send | **DONE (test-limited)** | Demo records only; live uses Resend — no live email sent yet |
| DHL rate quote | **DONE (test env)** | Real call wired; not yet fired against DHL |
| Amazon sync | **DONE (gated)** | LWA token + vendor orders read + import: a PO imports only when every line ASIN maps to one approved brand, else it goes to quarantine |
| ASIN → brand mapping | **DONE** | Unique index on `upper(asin)`; admin map with per-SKU brand selector + bulk CSV; one ASIN ↔ one brand enforced by the database |
| Quarantine queue | **DONE** | `portal.quarantine_orders`, admin-only RLS, shown in `/admin/brands` |
| Phase-2 E2E | **DONE** | 21/21 passing — mapped PO visible to its brand, quarantined PO invisible to brands, visible to admin |
| Quarantine re-check | **DONE** | `/api/admin/quarantine/replay` + button: re-runs the planner on the stored payload, so fixing the map rescues held orders without waiting for Amazon |
| Bulk CSV ASIN map | **DONE + PROVEN** | E2E uploads a real CSV and the mapping appears in the table |
| Playwright suite | **DONE** | 25/25 passing, exit 0 (includes root redirect, one-click sign-in, and a chart with data present) |
| Production build | **DONE** | `BUILD_EXIT=0` after all fixes |
| Compliance module | **DEFERRED** | Owner instruction 2026-12-15 — not scaffolded |
| Warehouse module | **DEFERRED** | Owner instruction 2026-12-15 — not scaffolded |
| Finance module | **DEFERRED** | Owner instruction 2026-12-15 — not scaffolded |
| Governance module | **DEFERRED** | Owner instruction 2026-12-15 — not scaffolded |
| Settings module | **DEFERRED** | Owner instruction 2026-12-15 — not scaffolded |
| Brand invite screen | **NOT STARTED** | Test users were created by API instead |
| Commit / push / deploy | **NOT DONE** | Working tree is dirty on purpose; awaiting the owner's approval |

## Defects found and fixed this session
1. `@floating-ui/dom` and `@dnd-kit/utilities` were imported by existing showcase files but never
   declared — added.
2. `pnpm.onlyBuiltDependencies` was ignored by pnpm 11 — moved to `pnpm-workspace.yaml` `allowBuilds`.
3. Unescaped apostrophes (`Nuttall's`) broke the seed — escaped; seed is now idempotent.
4. Client components imported types from a `server-only` module — types moved to `src/lib/data/types.ts`.
5. Nav icons were passed as functions from a server component to a client one, crashing the shell at
   render (compiled and built fine) — replaced with icon NAMES resolved client-side.
6. `service_role` had no USAGE on the new `portal` schema, so every Demo Mode read failed with
   "permission denied" — grants added and verified.
7. The mode cookie was written in the browser then refreshed, racing the request — now written by a
   server action.
8. `NavUser`'s "Log out" item had no handler — `onSignOut` wired; showcase-only items hidden in the portal.

## Defects fixed in the follow-up session (2026-12-15, second pass)
9. **`/admin` crashed at runtime** — `weeklyPoints()` lived in a `"use client"` module but was
   called by server components, so React threw "Attempted to call weeklyPoints() from the server
   but weeklyPoints is on the client". Moved to `src/lib/data/chart-series.ts` (no directive).
   It only threw when there was data to chart, which is why an empty database hid it.
10. **Root `/` served the showcase theme generator** — replaced by `src/app/page.tsx`: no session →
    `/login`, brand → `/dashboard`, admin → `/admin`. (The showcase pages still work at their own
    paths.)
11. **`pnpm dev` did not open a browser** — `scripts/dev.mjs` starts Next on pinned port 5185 and
    opens the browser once the server answers; `NO_OPEN=1` keeps it quiet for test runs.
12. **No one-click sign-in** — `/login` now offers development-only "Quick Sign In: Admin" and
    "Quick Sign In: Brand" buttons backed by a server action, so the passwords never reach the
    browser and a production build renders no such buttons.
13. **Self-inflicted, recorded honestly:** while moving `weeklyPoints` I cut `TrendChart.tsx` at the
    wrong marker and deleted the component; it was rewritten immediately and the chart is covered
    by a test.

## New gate (so class 9 cannot return)
| Gate | Command | Proof it can fail |
|---|---|---|
| Client-boundary gate | `pnpm run validate:boundary` | PASS (exit 0) → planted violation → **FAIL (exit 1)** → removed → PASS; gate file hash identical before/after (`04c0128be8a7bf9a`) |