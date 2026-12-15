'use client'

import type { ColumnDef } from '@tanstack/react-table'
import { Download } from 'lucide-react'

import { DataTable } from '@/components/portal/data-table/DataTable'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import type { Shipment } from '@/lib/data/types'

const columns: ColumnDef<Shipment, unknown>[] = [
  {
    accessorKey: 'asn_id',
    header: 'Shipment / ASN',
    cell: ({ row }) => <span className='font-medium'>{row.original.asn_id}</span>
  },
  {
    id: 'po',
    header: 'Linked PO',
    cell: ({ row }) => <span className='text-muted-foreground text-xs'>{row.original.po_id ? 'Linked' : '—'}</span>
  },
  { accessorKey: 'carrier', header: 'Carrier' },
  {
    accessorKey: 'tracking_number',
    header: 'Tracking Number',
    cell: ({ row }) => <span className='font-mono text-xs'>{row.original.tracking_number ?? '—'}</span>
  },
  { accessorKey: 'destination_fc', header: 'Destination FC' },
  {
    accessorKey: 'status',
    header: 'Status',
    cell: ({ row }) => (
      <Badge
        variant={
          row.original.status === 'delivered' ? 'default' : row.original.status === 'delayed' ? 'destructive' : 'secondary'
        }
        className='capitalize'
      >
        {row.original.status.replace('_', ' ')}
      </Badge>
    )
  },
  {
    id: 'pod',
    header: 'POD',
    cell: ({ row }) =>
      row.original.pod_url ? (
        <Button asChild variant='outline' size='sm'>
          <a href={row.original.pod_url} download>
            <Download className='size-4' /> POD
          </a>
        </Button>
      ) : (
        <span className='text-muted-foreground text-xs'>Not available</span>
      )
  }
]

export function ShipmentsView({ shipments }: { shipments: Shipment[] }) {
  return (
    <DataTable
      testId='shipments-table'
      columns={columns}
      data={shipments}
      searchPlaceholder='Search ASN or tracking…'
      emptyTitle='No live shipments yet'
      emptyHint='When a shipment is booked from the Suffolk hub to an Amazon UK fulfilment centre, its ASN and DHL tracking appear here.'
    />
  )
}