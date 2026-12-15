'use client'

import type { ColumnDef } from '@tanstack/react-table'

import { DataTable } from '@/components/portal/data-table/DataTable'
import { Badge } from '@/components/ui/badge'
import { formatGBP, type ClaimCase } from '@/lib/data/types'

const columns: ColumnDef<ClaimCase, unknown>[] = [
  {
    accessorKey: 'claim_id',
    header: 'Claim ID',
    cell: ({ row }) => <span className='font-medium'>{row.original.claim_id}</span>
  },
  {
    accessorKey: 'type',
    header: 'Type',
    cell: ({ row }) => <Badge variant='outline'>{row.original.type}</Badge>
  },
  { accessorKey: 'asin', header: 'ASIN', cell: ({ row }) => <span className='font-mono text-xs'>{row.original.asin ?? '—'}</span> },
  { accessorKey: 'reason_code', header: 'Reason Code' },
  {
    accessorKey: 'amount_gbp',
    header: 'Amount £',
    cell: ({ row }) => formatGBP(Number(row.original.amount_gbp))
  },
  {
    accessorKey: 'resolution_status',
    header: 'Resolution',
    cell: ({ row }) => (
      <Badge
        variant={
          row.original.resolution_status === 'recovered'
            ? 'default'
            : row.original.resolution_status === 'open'
              ? 'destructive'
              : 'secondary'
        }
        className='capitalize'
      >
        {row.original.resolution_status.replace('_', ' ')}
      </Badge>
    )
  }
]

export function ClaimsView({ claims }: { claims: ClaimCase[] }) {
  return (
    <DataTable
      testId='claims-table'
      columns={columns}
      data={claims}
      searchPlaceholder='Search claim, ASIN or reason…'
      emptyTitle='No live claims or chargebacks'
      emptyHint='Amazon UK chargebacks, returns and co-op claims appear here once they are raised against this brand.'
    />
  )
}