# PRODUCTION READINESS — what is real, what is not

Updated 2026-12-15. Nothing here is hidden from the owner-facing report.

## Works right now (verified in this session)
| Item | Evidence |
|---|---|
| Login, roles, route guards | Playwright: 2 setups + 9 routes passing |
| Demo/Live isolation | Playwright test: demo shows 2 seeded mails, live shows 0, toggling back hides them again |
| Row-level security | 8 tables, RLS on, 15 policies; `anon` has no usage on `portal` |
| Amazon SP-API credential | LWA token exchange implemented; **not yet executed against Amazon from a browser session** |
| Resend | `mercenta.co.uk` verified at Resend; sending wired; **no live email sent yet** |
| DHL | Test environment base URL wired; **no live quote requested yet** |

## Outstanding — needs the owner
1. **Rotate secrets.** Every key pasted into the chat transcript should be rotated: Supabase master
   token first, then Resend, then the SP-API refresh token, then DHL and Xero.
2. **EasyPost production key is blank** — only test mode works. Live parcel rates are blocked.
3. **DHL account number** came from the existing vault; confirm it is the account to bill.
4. **Amazon vendor orders are read but not imported.** An Amazon vendor order carries no Mercenta
   `brand_id`; importing it without an ASIN→brand map would show one brand another brand's order.
   The map is the next piece of work.
5. **No brand-invite flow yet.** Test users were created by API. A real "invite a brand" screen is
   not built.
6. **Deferred admin modules** (owner's instruction): `compliance`, `warehouse`, `finance`,
   `governance`, `settings`.
7. **Supabase is the free plan** with the portal sharing the `Mercenta App` project. One database
   instance serves both apps; a server-side mistake could reach `public`.

## Known cosmetic / structural notes
- Demo POs carry POD links such as `/pod/ASN-UK-3301.pdf` that do not exist as files. Demo only.
- The showcase site keeps its own metadata and favicon; the portal overrides its own title.
- The root path `/` still redirects to `/theme-generator` (showcase). The portal lives at `/login`.

## How to run
```
pnpm dev            # port 5185 (pinned)
pnpm test:e2e       # 16 Playwright checks
pnpm run build      # production build
```