'use client'

import { useState } from 'react'

import { useRouter } from 'next/navigation'
import { Loader2, RefreshCcw } from 'lucide-react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import type { QuarantineOrder } from '@/lib/data/types'

/**
 * Orders whose ASINs could not be attributed to one brand. Fixing the map above does not
 * rescue them by itself, because Amazon may have moved them outside the sync window —
 * so this button re-runs the planner on the payload already stored here.
 */
export function QuarantineCard({ orders }: { orders: QuarantineOrder[] }) {
  const [busy, setBusy] = useState(false)
  const router = useRouter()

  const replay = async () => {
    setBusy(true)

    try {
      const res = await fetch('/api/admin/quarantine/replay', { method: 'POST' })
      const body = await res.json()

      if (!res.ok) throw new Error(body.error ?? 'Re-check failed')

      if (body.replayed === 0) {
        toast.info(`${body.stillWaiting} order(s) still cannot be attributed to a single brand`)
      } else {
        toast.success(`${body.replayed} order(s) imported; ${body.stillWaiting} still waiting`)
      }

      router.refresh()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Re-check failed')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <div className='flex flex-wrap items-start justify-between gap-3'>
          <div>
            <CardTitle>Unassigned / quarantine ({orders.length})</CardTitle>
            <CardDescription>
              Amazon orders whose ASINs do not resolve to exactly one approved brand. They are never shown
              to a partner. Fix the ASIN map above, then re-check — no need to wait for Amazon to send them again.
            </CardDescription>
          </div>
          <Button onClick={replay} disabled={busy || orders.length === 0} data-testid='quarantine-replay'>
            {busy ? <Loader2 className='size-4 animate-spin' /> : <RefreshCcw className='size-4' />}
            Re-check all
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {orders.length === 0 ? (
          <p className='text-muted-foreground p-6 text-center text-sm' data-testid='quarantine-empty'>
            Nothing waiting. Every synced order resolved to a single brand.
          </p>
        ) : (
          <Table data-testid='quarantine-table'>
            <TableHeader>
              <TableRow>
                <TableHead>PO number</TableHead>
                <TableHead>Order date</TableHead>
                <TableHead>Why it was held back</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {orders.map(row => (
                <TableRow key={row.id} data-testid='quarantine-row'>
                  <TableCell className='font-medium'>{row.po_number}</TableCell>
                  <TableCell className='text-muted-foreground'>{row.amazon_order_date ?? '—'}</TableCell>
                  <TableCell className='text-sm'>{row.reason}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  )
}