/**
 * Chart series maths.
 *
 * NO 'use client' and NO 'server-only' on this file, on purpose: server components call
 * weeklyPoints() during render, and the client chart component consumes the same shapes.
 * Putting it in a client module makes the server throw
 * "Attempted to call weeklyPoints() from the server but weeklyPoints is on the client" —
 * and the throw only appears once there is data to chart, so an empty database hides it.
 */

export type ChartPoint = { week: string; wholesale: number; purchaseOrders: number }

/** Groups purchase orders into the last N weeks for the chart. Pure, so it is checkable. */
export function weeklyPoints(
  orders: { order_date: string; wholesale_total_gbp: number }[],
  weeks = 6
): ChartPoint[] {
  const now = new Date()
  const points: ChartPoint[] = []

  for (let i = weeks - 1; i >= 0; i--) {
    const start = new Date(now)

    start.setDate(now.getDate() - i * 7 - 6)

    const end = new Date(now)

    end.setDate(now.getDate() - i * 7)

    const inWeek = orders.filter(order => {
      const date = new Date(order.order_date)

      return date >= start && date <= end
    })

    points.push({
      week: i === 0 ? 'This wk' : `-${i}w`,
      wholesale: Math.round(inWeek.reduce((sum, order) => sum + Number(order.wholesale_total_gbp), 0)),
      purchaseOrders: inWeek.length
    })
  }

  return points
}