'use client'

import { useState } from 'react'

import { useRouter } from 'next/navigation'
import Papa from 'papaparse'
import { Loader2 } from 'lucide-react'
import { toast } from 'sonner'

import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import type { Brand, CatalogSku } from '@/lib/data/types'

/**
 * ASIN -> brand mapping. Each ASIN must resolve to exactly one brand, because the sync
 * refuses to import any Amazon order whose lines do not agree on one brand.
 */
export function AsinMapCard({ skus, brands }: { skus: CatalogSku[]; brands: Brand[] }) {
  const [busy, setBusy] = useState<string | null>(null)
  const [uploading, setUploading] = useState(false)
  const router = useRouter()

  const assign = async (skuId: string, brandId: string) => {
    setBusy(skuId)

    try {
      const res = await fetch('/api/admin/asin-map', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'assign', skuId, brandId })
      })

      if (!res.ok) throw new Error((await res.json()).error ?? 'Could not assign the brand')

      toast.success('ASIN mapped')
      router.refresh()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not assign the brand')
    } finally {
      setBusy(null)
    }
  }

  const upload = (file: File | undefined) => {
    if (!file) return

    Papa.parse<Record<string, string>>(file, {
      header: true,
      skipEmptyLines: true,
      complete: async result => {
        setUploading(true)

        try {
          const res = await fetch('/api/admin/asin-map', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action: 'upload', rows: result.data })
          })

          const body = await res.json()

          if (!res.ok) throw new Error(body.error ?? 'Upload failed')

          toast.success(`ASIN map: ${body.created} created, ${body.updated} updated, ${body.rejected.length} rejected`)
          router.refresh()
        } catch (error) {
          toast.error(error instanceof Error ? error.message : 'Upload failed')
        } finally {
          setUploading(false)
        }
      }
    })
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>ASIN → brand mapping ({skus.length})</CardTitle>
        <CardDescription>
          Every ASIN must belong to exactly one brand. An Amazon order that contains an unmapped or
          multi-brand ASIN is quarantined instead of imported. Bulk CSV columns: <code>asin</code>, <code>brand</code>.
        </CardDescription>
      </CardHeader>
      <CardContent className='grid gap-4'>
        <div className='flex items-center gap-3'>
          <Input
            type='file'
            accept='.csv,text/csv'
            onChange={e => upload(e.target.files?.[0])}
            disabled={uploading}
            data-testid='asin-map-csv'
            className='max-w-sm'
          />
          {uploading && <Loader2 className='size-4 animate-spin' />}
        </div>

        {skus.length === 0 ? (
          <p className='text-muted-foreground p-6 text-center text-sm' data-testid='asin-map-empty'>
            No ASINs yet. Upload a mapping CSV, or approve a SKU submission first.
          </p>
        ) : (
          <Table data-testid='asin-map-table'>
            <TableHeader>
              <TableRow>
                <TableHead>ASIN</TableHead>
                <TableHead>Product</TableHead>
                <TableHead>Review</TableHead>
                <TableHead>Brand</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {skus.map(sku => (
                <TableRow key={sku.id} data-testid='asin-map-row'>
                  <TableCell className='font-mono text-xs'>{sku.asin ?? '—'}</TableCell>
                  <TableCell className='font-medium'>{sku.product_title}</TableCell>
                  <TableCell>
                    <Badge variant={sku.review_status === 'Approved' ? 'default' : 'secondary'}>
                      {sku.review_status}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className='flex items-center gap-2'>
                      <select
                        aria-label={`Brand for ${sku.asin ?? sku.product_title}`}
                        data-testid='asin-brand-select'
                        data-sku-id={sku.id}
                        value={sku.brand_id}
                        onChange={e => assign(sku.id, e.target.value)}
                        disabled={busy === sku.id}
                        className='border-input h-8 rounded-md border bg-transparent px-2 text-sm'
                      >
                        {brands.map(brand => (
                          <option key={brand.id} value={brand.id}>
                            {brand.name}
                          </option>
                        ))}
                      </select>
                      {busy === sku.id && <Loader2 className='size-4 animate-spin' />}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  )
}