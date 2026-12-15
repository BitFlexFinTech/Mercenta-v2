# PROJECT MAP — Mercenta Partners Vendor Portal

Base: `shadcn-studio` showcase (Next 15, React 19, Tailwind v4, shadcn/ui). Portal added beside it.

## Route groups (`src/app`)
| Group | URL | Owner |
|---|---|---|
| `(front)` | `/blocks`, `/components`, `/theme-generator` | showcase — DO NOT TOUCH |
| `(pages)` | `/docs/**` | showcase — DO NOT TOUCH |
| `(blank)` | `/preview/**` | showcase — DO NOT TOUCH |
| `(portal)` | `/login`, `/dashboard/**`, `/admin/**` | **the portal** |

## Portal structure (the build)
```
src/app/(portal)/layout.tsx            → PortalShell
  login/                               → Supabase email+password sign-in
  dashboard/                           → Overview (4 KPIs, Recharts, recent POs)
  dashboard/purchase-orders/           → DataTable + status tabs + Sheet + CSV
  dashboard/shipments/                 → ASN + DHL tracking, POD
  dashboard/returns-chargebacks/       → KPI summary + claims table
  dashboard/catalog/                   → ASIN table + "Upload New SKUs" dialog
  admin/                               → Control tower + master PO manager
  admin/brands/                        → brands, SKU approvals
  admin/logistics/                     → DHL quote/tracking
  admin/mail/                          → Resend mail app (reuses examples/mail)
```
DEFERRED (not built, by owner instruction 2026-12-15): `admin/compliance`,
`admin/warehouse`, `admin/finance`, `admin/governance`, `admin/settings`.

## Shared portal pieces
```
src/components/portal/PortalShell.tsx      one shell, brand or admin
src/components/portal/PortalSidebar.tsx    header = Mercenta, footer = workspace + NavUser
src/components/portal/PortalHeader.tsx     trigger, breadcrumbs, Demo/Live pill
src/components/portal/data-table/          one generic DataTable (TanStack)
src/config/portal-nav.ts                   brandNav (5) + adminNav (4), `exact` flag
src/providers/EnvModeProvider.tsx          mercenta_env_mode cookie
```

## Data
```
src/lib/supabase/{browser,server,admin}.ts   clients
src/lib/data/*                               THE gatekeeper: every query, is_demo scoped
src/lib/demo-seed.ts                         Demo Mode fixtures (is_demo = true)
supabase/schema.sql                          portal schema + deny-by-default RLS
supabase/seed.sql                            demo rows only
```
Database: **shared project** `Mercenta App` (`gqzhgngicjzeeggmvijf`), own Postgres schema `portal`.
Exposed schemas: `public,graphql_public,portal` (append-only change, 2026-12-15).

## Rules of the road
- Dev port **5185** (`pnpm dev`). Registry: `~/.cline/DEV_PORTS.md`.
- Secrets live in `~/.config/mercenta/portal-v2.env` and `.env.local` (git-ignored). Never commit.
- Service role is imported only by `src/lib/data/**`.