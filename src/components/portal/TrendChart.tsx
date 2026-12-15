'use client'

import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'

import type { ChartPoint } from '@/lib/data/chart-series'

/**
 * The chart itself. The series maths lives in src/lib/data/chart-series.ts, NOT here —
 * a server component calling a function exported from a "use client" module throws at
 * render time, and only once there is data to chart.
 */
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
