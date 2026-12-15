'use client'

import { useState } from 'react'

import type { ColumnDef } from '@tanstack/react-table'
import Papa from 'papaparse'
import { Loader2, Upload } from 'lucide-react'
import { toast } from 'sonner'

import { DataTable } from '@/components/portal/data-table/DataTable'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { formatGBP, type CatalogSku } from '@/lib/data/types'

const columns: ColumnDef<CatalogSku, unknown>[] = [
  {
    accessorKey: 'asin',
    header: 'ASIN',
    cell: ({ row }) => <span className='font-mono text-xs'>{row.original.asin ?? '—'}</span>
  },
  {
    accessorKey: 'product_title',
    header: 'Product Title',
    cell: ({ row }) => <span className='font-medium'>{row.original.product_title}</span>
  },
  { accessorKey: 'ean_upc', header: 'EAN / UPC' },
  {
    accessorKey: 'wholesale_price_gbp',
    header: 'Wholesale £',
    cell: ({ row }) =>
      row.original.wholesale_price_gbp === null ? '—' : formatGBP(Number(row.original.wholesale_price_gbp))
  },
  { accessorKey: 'case_pack_qty', header: 'Case Pack' },
  { accessorKey: 'hs_code', header: 'HS Code' },
  {
    accessorKey: 'review_status',
    header: 'Review',
    cell: ({ row }) => (
      <Badge variant={row.original.review_status === 'Approved' ? 'default' : 'secondary'}>
        {row.original.review_status}
      </Badge>
    )
  }
]

type CsvRow = Record<string, string>

export function CatalogView({ skus }: { skus: CatalogSku[] }) {
  const [open, setOpen] = useState(false)
  const [rows, setRows] = useState<CsvRow[]>([])
  const [busy, setBusy] = useState(false)

  const onFile = (file: File | undefined) => {
    if (!file) return

    Papa.parse<CsvRow>(file, {
      header: true,
      skipEmptyLines: true,
      complete: result => setRows(result.data)
    })
  }

  const submit = async () => {
    setBusy(true)

    try {
      const res = await fetch('/api/catalog/upload', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rows })
      })

      const body = await res.json()

      if (!res.ok) throw new Error(body.error ?? 'Upload failed')

      toast.success(`${body.inserted} SKU${body.inserted === 1 ? '' : 's'} submitted for Mercenta review`)
      setOpen(false)
      setRows([])
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Upload failed')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className='grid gap-4'>
      <div className='flex justify-end'>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button data-testid='open-sku-upload'>
              <Upload className='size-4' /> Upload New SKUs
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Upload new SKUs</DialogTitle>
              <DialogDescription>
                CSV with the columns: Product Title, EAN/UPC Barcode, Wholesale Price GBP, Case Pack Qty, Carton
                Weight Kg, HS Code. Every row is submitted as “Pending Mercenta Review”.
              </DialogDescription>
            </DialogHeader>
            <div className='grid gap-3'>
              <Label htmlFor='sku-csv'>CSV file</Label>
              <Input id='sku-csv' type='file' accept='.csv,text/csv' onChange={e => onFile(e.target.files?.[0])} />
              {rows.length > 0 && (
                <p className='text-sm' data-testid='sku-csv-count'>
                  {rows.length} row{rows.length === 1 ? '' : 's'} ready to submit.
                </p>
              )}
            </div>
            <DialogFooter>
              <Button onClick={submit} disabled={busy || rows.length === 0} data-testid='submit-sku-upload'>
                {busy && <Loader2 className='size-4 animate-spin' />}
                Submit for review
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <DataTable
        testId='catalog-table'
        columns={columns}
        data={skus}
        searchPlaceholder='Search ASIN or title…'
        emptyTitle='No live SKUs yet'
        emptyHint='Upload a CSV to submit your first products for Mercenta review. Demo SKUs never appear in Live Mode.'
      />
    </div>
  )
}