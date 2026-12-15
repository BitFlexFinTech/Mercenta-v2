/**
 * Shared portal shapes. NO 'server-only' here on purpose: client components need the
 * types and the formatter, while src/lib/data/queries.ts (which IS server-only) owns
 * the queries. One definition, two consumers — never two copies.
 */

export type PoStatus = 'new' | 'confirmed' | 'shipped' | 'closed' | 'backorder'

export type PurchaseOrder = {
  id: string
  po_number: string
  brand_id: string
  order_date: string
  delivery_window_start: string | null
  delivery_window_end: string | null
  ordered_units: number
  accepted_units: number
  wholesale_total_gbp: number
  status: PoStatus
}

export type PoLine = {
  id: string
  po_id: string
  asin: string
  sku_title: string | null
  units_ordered: number
  units_accepted: number
  unit_price_gbp: number
}

export type Shipment = {
  id: string
  asn_id: string
  po_id: string | null
  carrier: string
  tracking_number: string | null
  destination_fc: string | null
  status: 'booked' | 'in_transit' | 'delivered' | 'delayed'
  pod_url: string | null
}

export type ClaimCase = {
  id: string
  claim_id: string
  type: 'Shortage' | 'Return' | 'Co-Op'
  asin: string | null
  reason_code: string | null
  amount_gbp: number
  resolution_status: 'open' | 'disputed' | 'recovered' | 'written_off'
}

export type CatalogSku = {
  id: string
  brand_id: string
  asin: string | null
  product_title: string
  ean_upc: string | null
  wholesale_price_gbp: number | null
  case_pack_qty: number | null
  hs_code: string | null
  review_status: 'Pending Mercenta Review' | 'Approved' | 'Rejected'
}

export type Brand = { id: string; name: string; legal_name: string | null; status: string }

export type AdminEmail = {
  id: string
  direction: string
  from_email: string
  to_email: string
  subject: string
  body: string | null
  template_key: string | null
  status: string
  sent_at: string
}

export type QuarantineOrder = {
  id: string
  po_number: string
  amazon_order_date: string | null
  reason: string
  created_at: string
}

export function formatGBP(value: number, compact = false) {
  return new Intl.NumberFormat('en-GB', {
    style: 'currency',
    currency: 'GBP',
    maximumFractionDigits: compact ? 0 : 2,
    notation: compact ? 'compact' : 'standard'
  }).format(value)
}