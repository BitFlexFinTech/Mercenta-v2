# BUILD EXCEPTIONS — custom code that has no approved library

The rule is ADOPT open source first; custom code needs the owner's written approval.
Each entry states what was built, which libraries were considered, and where it stands.

## BE-1 · Amazon SP-API client (`src/app/api/sync/amazon/route.ts`)
- **What:** two `fetch` calls — the LWA token exchange and one Vendor Central orders read. ~120 lines.
- **Libraries considered:**
  - `amazon-sp-api` (MIT) — a full SP-API SDK. Not adopted yet: it adds a large dependency and a
    configuration surface for the two endpoints this portal uses, and the current session had a very
    slow registry connection (20–40 KiB/s).
  - Official Amazon SDKs — none published for Node.
- **Approval status:** the endpoint itself was in the plan the owner approved ("Execute Steps A
  through G", 2026-12-15, which lists `/api/sync/amazon`). **Adopting the SDK is still an open
  decision** — if the sync grows to invoices, acknowledgements and shipping labels, `amazon-sp-api`
  should replace this file rather than extend it.

## BE-2 · DHL client (`src/app/api/logistics/dhl/route.ts`)
- **What:** one `fetch` to `/rates` with HTTP Basic auth. ~90 lines.
- **Libraries considered:** no clearly-maintained official DHL Express Node SDK could be confirmed.
  Third-party packages exist but their maintenance and DHL API version coverage were not verified.
- **Approval status:** the endpoint was in the approved plan. **A licence/maintenance review of the
  candidate packages is still owed** before this grows beyond rate quotes.

## BE-3 · Portal UI pieces
Not exceptions: these reuse `src/components/ui/*` primitives and the repo's own blocks. `DataTable`,
`KpiCard`, `EmptyState`, `PortalShell` are composition, not a new UI system.