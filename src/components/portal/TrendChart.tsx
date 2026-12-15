'use client'

import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'

export type ChartPoint = { week: string; wholesale: number; purchaseOrders: number }

export function TrendChart({ data, height = 280 }: { data: ChartPoint[]; height?: number }) {
  return (
    <div style={{ height }} className='w-full' data-testid='trend-chart'>
      <ResponsiveContainer width='100%' height='100%'>
        <BarChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -12 }}>
          <CartesianGrid strokeDasharray='3 3' stroke='var(--border)' vertical={false} />
          <XAxis dataKey='week' tickLine={false} axisLine={false} fontSize={12} stroke='var(--muted-foreground)' />
          <YAxis tickLine={false} axisLine={false} fontSize={12} stroke='var(--muted-foreground)' />
          <Tooltip
            contentStyle={{
              background: 'var(--popover)',
              border: '1px solid var(--border)',
              borderRadius: 8,
              fontSize: 12
            }}
          />
          <Legend wrapperStyle={{ fontSize: 12 }} />
          <Bar dataKey='wholesale' name='Wholesale £' fill='var(--primary)' radius={[4, 4, 0, 0]} />
          <Bar dataKey='purchaseOrders' name='POs' fill='var(--muted-foreground)' radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}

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

    const inWeek = orders.filter(o => {
      const d = new Date(o.order_date)

      return d >= start && d <= end
    })

    points.push({
      week: i === 0 ? 'This wk' : `-${i}w`,
      wholesale: Math.round(inWeek.reduce((sum, o) => sum + Number(o.wholesale_total_gbp), 0)),
      purchaseOrders: inWeek.length
    })
  }

  return points
}