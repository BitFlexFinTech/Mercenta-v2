/**
 * Amazon Vendor order -> Mercenta purchase order planning.
 *
 * PURE: no database, no network, no clock. Given one Amazon order and the ASIN->brand
 * map, it decides either "import this, for THIS brand" or "quarantine it, for the admin
 * queue". The rules exist so a partner can never be shown another partner's order:
 *
 *   1. every line's ASIN must be mapped
 *   2. every mapped ASIN must be Approved
 *   3. every mapped ASIN must belong to the SAME brand
 *   4. the order must have at least one line
 *
 * Anything else is quarantined with a reason an admin can act on.
 */

export type AmazonOrderItem = {
  asin: string
  orderedQuantity?: { amount?: number }
  netCost?: { amount?: number; currencyCode?: string }
  vendorProductIdentifier?: string
}

export type AmazonOrder = {
  purchaseOrderNumber: string
  orderDetails?: { purchaseOrderDate?: string }
  orderItems?: AmazonOrderItem[]
}

export type AsinMapEntry = { brandId: string; approved: boolean }

export type PlannedLine = {
  asin: string
  unitsOrdered: number
  unitPrice: number
}

export type ImportPlan =
  | {
      kind: 'import'
      poNumber: string
      orderDate: string
      brandId: string
      orderedUnits: number
      wholesaleTotal: number
      lines: PlannedLine[]
    }
  | { kind: 'quarantine'; poNumber: string; reason: string; orderDate: string | null }

export function planOrder(order: AmazonOrder, asinMap: Map<string, AsinMapEntry>): ImportPlan {
  const poNumber = order.purchaseOrderNumber?.trim()
  const orderDate = order.orderDetails?.purchaseOrderDate ?? null

  if (!poNumber) {
    return { kind: 'quarantine', poNumber: '(missing)', reason: 'Amazon returned an order with no PO number', orderDate }
  }

  const items = order.orderItems ?? []

  if (items.length === 0) {
    return { kind: 'quarantine', poNumber, reason: 'Order has no line items', orderDate }
  }

  const unmapped = items.filter(item => !asinMap.has(item.asin?.toUpperCase?.() ?? '')).map(item => item.asin)

  const notApproved = items
    .filter(item => {
      const entry = asinMap.get(item.asin?.toUpperCase?.() ?? '')

      return entry && !entry.approved
    })
    .map(item => item.asin)

  if (unmapped.length > 0) {
    return {
      kind: 'quarantine',
      poNumber,
      reason: `Unmapped ASIN${unmapped.length === 1 ? '' : 's'}: ${[...new Set(unmapped)].join(', ')}`,
      orderDate
    }
  }

  if (notApproved.length > 0) {
    return {
      kind: 'quarantine',
      poNumber,
      reason: `ASIN not approved for listing: ${[...new Set(notApproved)].join(', ')}`,
      orderDate
    }
  }

  const brandIds = new Set(items.map(item => asinMap.get(item.asin.toUpperCase())!.brandId))

  if (brandIds.size > 1) {
    return {
      kind: 'quarantine',
      poNumber,
      reason: `Order spans ${brandIds.size} brands (${[...brandIds].join(', ')}); split it manually`,
      orderDate
    }
  }

  const lines: PlannedLine[] = items.map(item => {
    const units = Number(item.orderedQuantity?.amount ?? 0)
    const unitPrice = Number(item.netCost?.amount ?? 0)

    return { asin: item.asin.toUpperCase(), unitsOrdered: units, unitPrice }
  })

  return {
    kind: 'import',
    poNumber,
    orderDate: orderDate ?? new Date().toISOString().slice(0, 10),
    brandId: [...brandIds][0],
    orderedUnits: lines.reduce((sum, line) => sum + line.unitsOrdered, 0),
    wholesaleTotal: Number(
      lines.reduce((sum, line) => sum + line.unitsOrdered * line.unitPrice, 0).toFixed(2)
    ),
    lines
  }
}