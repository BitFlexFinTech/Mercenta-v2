import 'server-only'

import type { PortalSession } from '@/lib/data/session'
import { createAdminClient } from '@/lib/supabase/admin'
import { createClient } from '@/lib/supabase/server'

/**
 * ============================================================================
 * THE GATEKEEPER. Every portal read goes through this file.
 *
 * Demo Mode  -> service role, and ONLY rows with is_demo = true.
 * Live Mode  -> the signed-in user's own session, ONLY is_demo = false, with RLS
 *               limiting a brand to its own brand_id.
 *
 * There is no fallback path: if Live Mode has no rows, the caller renders an
 * empty state. Seeded data can never appear in Live Mode.
 * ============================================================================
 */

import type {
  AdminEmail,
  Brand,
  CatalogSku,
  ClaimCase,
  PoLine,
  PurchaseOrder,
  QuarantineOrder,
  Shipment,
} from './types'

export type {
  AdminEmail,
  Brand,
  CatalogSku,
  ClaimCase,
  PoLine,
  PoStatus,
  PurchaseOrder,
  QuarantineOrder,
  Shipment,
} from './types'

export { formatGBP } from './types'

/** Demo reads need the service role (it is the only key allowed to see is_demo = true). */
async function db(session: PortalSession) {
  return session.isDemo ? createAdminClient() : await createClient()
}

export async function listPurchaseOrders(session: PortalSession): Promise<PurchaseOrder[]> {
  const client = await db(session)

  const { data, error } = await client
    .from('purchase_orders')
    .select('*')
    .eq('is_demo', session.isDemo)
    .order('order_date', { ascending: false })

  if (error) throw new Error(`purchase_orders: ${error.message}`)

  return (data ?? []) as PurchaseOrder[]
}

export async function listPoLines(session: PortalSession, poId: string): Promise<PoLine[]> {
  const client = await db(session)

  const { data, error } = await client
    .from('purchase_order_lines')
    .select('*')
    .eq('is_demo', session.isDemo)
    .eq('po_id', poId)

  if (error) throw new Error(`purchase_order_lines: ${error.message}`)

  return (data ?? []) as PoLine[]
}

export async function listShipments(session: PortalSession): Promise<Shipment[]> {
  const client = await db(session)

  const { data, error } = await client
    .from('shipments')
    .select('*')
    .eq('is_demo', session.isDemo)
    .order('created_at', { ascending: false })

  if (error) throw new Error(`shipments: ${error.message}`)

  return (data ?? []) as Shipment[]
}

export async function listClaimCases(session: PortalSession): Promise<ClaimCase[]> {
  const client = await db(session)

  const { data, error } = await client
    .from('claim_cases')
    .select('*')
    .eq('is_demo', session.isDemo)
    .order('created_at', { ascending: false })

  if (error) throw new Error(`claim_cases: ${error.message}`)

  return (data ?? []) as ClaimCase[]
}

export async function listCatalogSkus(session: PortalSession): Promise<CatalogSku[]> {
  const client = await db(session)

  const { data, error } = await client
    .from('catalog_skus')
    .select('*')
    .eq('is_demo', session.isDemo)
    .order('created_at', { ascending: false })

  if (error) throw new Error(`catalog_skus: ${error.message}`)

  return (data ?? []) as CatalogSku[]
}

export async function listBrands(session: PortalSession): Promise<Brand[]> {
  const client = await db(session)

  const { data, error } = await client
    .from('brands')
    .select('id, name, legal_name, status')
    .eq('is_demo', session.isDemo)
    .order('name')

  if (error) throw new Error(`brands: ${error.message}`)

  return (data ?? []) as Brand[]
}

export async function listEmails(session: PortalSession): Promise<AdminEmail[]> {
  const client = await db(session)

  const { data, error } = await client
    .from('admin_emails')
    .select('*')
    .eq('is_demo', session.isDemo)
    .order('sent_at', { ascending: false })

  if (error) throw new Error(`admin_emails: ${error.message}`)

  return (data ?? []) as AdminEmail[]
}

export async function listQuarantineOrders(session: PortalSession): Promise<QuarantineOrder[]> {
  const client = await db(session)

  const { data, error } = await client
    .from('quarantine_orders')
    .select('id, po_number, amazon_order_date, reason, created_at')
    .eq('is_demo', session.isDemo)
    .order('created_at', { ascending: false })

  if (error) throw new Error(`quarantine_orders: ${error.message}`)

  return (data ?? []) as QuarantineOrder[]
}

/** Writes: demo rows need the service role (a real session may only write is_demo = false). */
export async function writerFor(session: PortalSession) {
  return db(session)
}

export async function listPoLinesForSession(session: PortalSession): Promise<PoLine[]> {
  const client = await db(session)

  const { data, error } = await client.from('purchase_order_lines').select('*').eq('is_demo', session.isDemo)

  if (error) throw new Error(`purchase_order_lines: ${error.message}`)

  return (data ?? []) as PoLine[]
}

// ---------------------------- derived figures ----------------------------
// Pure functions: no I/O, so the numbers can be checked without a database.

export type BrandKpis = {
  openPoValue: number
  shippedRevenue30d: number
  fillRate: number
  openChargebacks: number
}

export function brandKpis(pos: PurchaseOrder[], claims: ClaimCase[]): BrandKpis {
  const open = pos.filter(po => po.status === 'new' || po.status === 'confirmed' || po.status === 'backorder')
  const shipped = pos.filter(po => po.status === 'shipped' || po.status === 'closed')

  const openPoValue = open.reduce((sum, po) => sum + Number(po.wholesale_total_gbp), 0)
  const shippedRevenue30d = shipped.reduce((sum, po) => sum + Number(po.wholesale_total_gbp), 0)

  const ordered = pos.reduce((sum, po) => sum + po.ordered_units, 0)
  const accepted = pos.reduce((sum, po) => sum + po.accepted_units, 0)
  const fillRate = ordered === 0 ? 0 : (accepted / ordered) * 100

  const openChargebacks = claims
    .filter(c => c.resolution_status === 'open' || c.resolution_status === 'disputed')
    .reduce((sum, c) => sum + Number(c.amount_gbp), 0)

  return { openPoValue, shippedRevenue30d, fillRate, openChargebacks }
}

export type AdminKpis = {
  totalOpenPoValue: number
  shipped30d: number
  netMargin: number
  activeBrands: number
  pendingSkuApprovals: number
  openChargebackValue: number
}

export function adminKpis(pos: PurchaseOrder[], claims: ClaimCase[], brands: Brand[], skus: CatalogSku[]): AdminKpis {
  const open = pos.filter(po => po.status === 'new' || po.status === 'confirmed' || po.status === 'backorder')
  const shipped = pos.filter(po => po.status === 'shipped' || po.status === 'closed')

  const totalOpenPoValue = open.reduce((sum, po) => sum + Number(po.wholesale_total_gbp), 0)
  const shipped30d = shipped.reduce((sum, po) => sum + Number(po.wholesale_total_gbp), 0)

  const recovered = claims
    .filter(c => c.resolution_status === 'recovered')
    .reduce((sum, c) => sum + Number(c.amount_gbp), 0)

  return {
    totalOpenPoValue,
    shipped30d,

    // Mercenta's share of wholesale: 12% commission, less recovered claims
    netMargin: shipped30d * 0.12 - recovered,
    activeBrands: brands.filter(b => b.status === 'active').length,
    pendingSkuApprovals: skus.filter(s => s.review_status === 'Pending Mercenta Review').length,
    openChargebackValue: claims
      .filter(c => c.resolution_status === 'open' || c.resolution_status === 'disputed')
      .reduce((sum, c) => sum + Number(c.amount_gbp), 0)
  }
}
