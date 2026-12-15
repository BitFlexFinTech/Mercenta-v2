# LIBRARIES — Mercenta Partners Vendor Portal

Every licence below was read from the installed package's own `package.json`, not assumed.

| Library | Version | Licence | Used for | Import |
|---|---|---|---|---|
| `@supabase/supabase-js` | 2.120.0 | **MIT** | Database + auth client, service-role client | `import { createClient } from '@supabase/supabase-js'` |
| `@supabase/ssr` | 0.12.7 | **MIT** | Cookie-based sessions in Next middleware/components | `import { createServerClient } from '@supabase/ssr'` |
| `resend` | 6.44.0 | **MIT** | Transactional email | `import { Resend } from 'resend'` |
| `@playwright/test` | 1.66.0 | **Apache-2.0** | Route/E2E verification | `import { test, expect } from '@playwright/test'` |
| `@tanstack/react-table` | 8.21.3 | **MIT** | The one portal DataTable | `import { useReactTable } from '@tanstack/react-table'` |
| `recharts` | 2.15.3 | **MIT** | Weekly PO/wholesale chart | `import { BarChart } from 'recharts'` |
| `papaparse` | 5.5.3 | **MIT** | CSV upload parsing + CSV export | `import Papa from 'papaparse'` |
| `zod` | 3.25.67 | **MIT** | Every API route's input validation | `import { z } from 'zod'` |
| `@floating-ui/dom` | 1.8.0 | **MIT** | Required by the existing customizer (was imported but undeclared) | — |
| `@dnd-kit/utilities` | 3.2.2 | **MIT** | Required by an existing showcase data-table block (was undeclared) | — |
| `chroma-js` | 3.1.2 | **BSD-3-Clause AND Apache-2.0** | Used once to convert #F97316 to OKLCH | `node -e` (no app import) |
| `sonner` | 2.0.5 | **MIT** | Toasts | `import { toast } from 'sonner'` |
| `lucide-react` | 0.516.0 | **ISC** (pre-existing, permissive) | Icons | `import { … } from 'lucide-react'` |
| `date-fns` | 4.1.0 | **MIT** | Available; not yet used by the portal | — |

## Written by hand (see BUILD-EXCEPTIONS.md)
- Amazon SP-API client — **no approved library used yet**. Uses `fetch` twice (LWA token, vendor orders).
- DHL client — **no approved library used yet**. Uses `fetch` once (`/rates`).

## Reused instead of rebuilt
- `src/components/ui/sidebar.tsx` — the shell's sidebar primitives.
- `src/components/examples/v4/components/NavUser.tsx` — the user menu (extended with `onSignOut`).
- `src/components/ui/empty.tsx` — empty states.
- `src/components/examples/mail/*` — read for its 3-pane layout pattern before writing `MailView`.