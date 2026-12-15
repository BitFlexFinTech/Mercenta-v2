'use client'

import { useMemo, useState } from 'react'

import type { ColumnDef } from '@tanstack/react-table'
import Papa from 'papaparse'
import { Download } from 'lucide-react'

import { DataTable } from '@/components/portal/data-table/DataTable'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger
} from '@/components/ui/sheet'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { formatGBP, type PoLine, type PoStatus, type PurchaseOrder } from '@/lib/data/types'

const TABS: { value: 'all' | PoStatus; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'new', label: 'New' },
  { value: 'confirmed', label: 'Confirmed' },
  { value: 'shipped', label: 'Shipped' },
  { value: 'closed', label: 'Closed' }
]

export function PurchaseOrdersView({ orders, lines }: { orders: PurchaseOrder[]; lines: PoLine[] }) {
  const [tab, setTab] = useState<'all' | PoStatus>('all')

  const filtered = useMemo(() => (tab === 'all' ? orders : orders.filter(o => o.status === tab)), [orders, tab])

  const exportCsv = () => {
    const csv = Papa.unparse(
      filtered.map(o => ({
        'PO Number': o.po_number,
        'Order Date': o.order_date,
        'Delivery Window': `${o.delivery_window_start ?? ''} to ${o.delivery_window_end ?? ''}`,
        Status: o.status,
        'Ordered Units': o.ordered_units,
        'Accepted Units': o.accepted_units,
        'Wholesale Total GBP': o.wholesale_total_gbp
      }))
    )

    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
    const link = document.createElement('a')

    link.href = url
    link.download = 'mercenta-purchase-orders.csv'
    link.click()
    URL.revokeObjectURL(url)
  }

  const columns: ColumnDef<PurchaseOrder, unknown>[] = [
    {
      accessorKey: 'po_number',
      header: 'PO Number',
      cell: ({ row }) => <span className='font-medium'>{row.original.po_number}</span>
    },
    { accessorKey: 'order_date', header: 'Order Date' },
    {
      id: 'window',
      header: 'Delivery Window',
      cell: ({ row }) => (
        <span className='text-muted-foreground text-xs'>
          {row.original.delivery_window_start ?? '—'} → {row.original.delivery_window_end ?? '—'}
        </span>
      )
    },
    {
      id: 'skus',
      header: 'SKUs',
      cell: ({ row }) => lines.filter(l => l.po_id === row.original.id).length
    },
    { accessorKey: 'ordered_units', header: 'Ordered Units' },
    { accessorKey: 'accepted_units', header: 'Accepted Units' },
    {
      accessorKey: 'wholesale_total_gbp',
      header: 'Wholesale Total',
      cell: ({ row }) => formatGBP(Number(row.original.wholesale_total_gbp))
    },
    {
      accessorKey: 'status',
      header: 'Status',
      cell: ({ row }) => (
        <Badge variant={row.original.status === 'new' ? 'default' : 'secondary'} className='capitalize'>
          {row.original.status}
        </Badge>
      )
    },
    {
      id: 'open',
      header: '',
      cell: ({ row }) => {
        const poLines = lines.filter(l => l.po_id === row.original.id)

        return (
          <Sheet>
            <SheetTrigger asChild>
              <Button variant='outline' size='sm' data-testid='po-line-drawer-trigger'>
                Line items
              </Button>
            </SheetTrigger>
            <SheetContent>
              <SheetHeader>
                <SheetTitle>{row.original.po_number}</SheetTitle>
                <SheetDescription>
                  {poLines.length} line{poLines.length === 1 ? '' : 's'} ·{' '}
                  {formatGBP(Number(row.original.wholesale_total_gbp))} wholesale
                </SheetDescription>
              </SheetHeader>
              <div className='grid gap-3 px-4 pb-4'>
                {poLines.length === 0 ? (
                  <p className='text-muted-foreground text-sm'>No line items recorded for this order.</p>
                ) : (
                  poLines.map(line => (
                    <div key={line.id} className='rounded-md border p-3 text-sm'>
                      <p className='font-medium'>{line.sku_title ?? line.asin}</p>
                      <p className='text-muted-foreground'>
                        {line.asin} · ordered {line.units_ordered} · accepted {line.units_accepted} ·{' '}
                        {formatGBP(Number(line.unit_price_gbp))}/unit
                      </p>
                    </div>
                  ))
                )}
              </div>
            </SheetContent>
          </Sheet>
        )
      }
    }
  ]

  return (
    <div className='grid gap-4'>
      <div className='flex flex-wrap items-center justify-between gap-3'>
        <Tabs value={tab} onValueChange={value => setTab(value as 'all' | PoStatus)}>
          <TabsList>
            {TABS.map(item => (
              <TabsTrigger key={item.value} value={item.value} data-testid={`po-tab-${item.value}`}>
                {item.label}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
        <Button variant='outline' size='sm' onClick={exportCsv} data-testid='export-csv'>
          <Download className='size-4' /> Export CSV
        </Button>
      </div>

      <DataTable
        testId='po-table'
        columns={columns}
        data={filtered}
        searchPlaceholder='Search purchase orders…'
        emptyTitle='No live Purchase Orders synced yet'
        emptyHint='Nothing has arrived from Amazon Vendor Central for this brand in the selected status. Demo orders are never shown in Live Mode.'
      />
    </div>
  )
}