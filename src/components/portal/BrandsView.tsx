'use client'

import { useState } from 'react'

import { useRouter } from 'next/navigation'
import { Check, Loader2, X } from 'lucide-react'
import { toast } from 'sonner'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import type { Brand, CatalogSku } from '@/lib/data/types'

export function BrandsView({ brands, skus }: { brands: Brand[]; skus: CatalogSku[] }) {
  const [busyId, setBusyId] = useState<string | null>(null)
  const router = useRouter()

  const decide = async (skuId: string, decision: 'Approved' | 'Rejected') => {
    setBusyId(skuId)

    try {
      const res = await fetch('/api/admin/approve-sku', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ skuId, decision })
      })

      if (!res.ok) throw new Error((await res.json()).error ?? 'Could not update the SKU')

      toast.success(`SKU ${decision.toLowerCase()}`)
      router.refresh()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not update the SKU')
    } finally {
      setBusyId(null)
    }
  }

  const pending = skus.filter(s => s.review_status === 'Pending Mercenta Review')

  return (
    <div className='grid gap-6'>
      <Card>
        <CardHeader>
          <CardTitle>Brand partners</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Brand</TableHead>
                <TableHead>Legal entity</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {brands.map(brand => (
                <TableRow key={brand.id} data-testid='brand-row'>
                  <TableCell className='font-medium'>{brand.name}</TableCell>
                  <TableCell className='text-muted-foreground'>{brand.legal_name ?? '—'}</TableCell>
                  <TableCell>
                    <Badge variant={brand.status === 'active' ? 'default' : 'secondary'} className='capitalize'>
                      {brand.status}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          {brands.length === 0 && (
            <p className='text-muted-foreground p-6 text-center text-sm' data-testid='brands-empty'>
              No brand partners yet. Invite one from this page once live data exists.
            </p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>SKU approvals ({pending.length} pending)</CardTitle>
        </CardHeader>
        <CardContent>
          {pending.length === 0 ? (
            <p className='text-muted-foreground p-6 text-center text-sm' data-testid='sku-approvals-empty'>
              Nothing waiting for review.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Product</TableHead>
                  <TableHead>EAN / UPC</TableHead>
                  <TableHead>HS code</TableHead>
                  <TableHead className='text-right'>Decision</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pending.map(sku => (
                  <TableRow key={sku.id} data-testid='pending-sku-row'>
                    <TableCell className='font-medium'>{sku.product_title}</TableCell>
                    <TableCell className='font-mono text-xs'>{sku.ean_upc ?? '—'}</TableCell>
                    <TableCell className='font-mono text-xs'>{sku.hs_code ?? '—'}</TableCell>
                    <TableCell className='text-right'>
                      <div className='flex justify-end gap-2'>
                        <Button size='sm' disabled={busyId === sku.id} onClick={() => decide(sku.id, 'Approved')}>
                          {busyId === sku.id ? <Loader2 className='size-4 animate-spin' /> : <Check className='size-4' />}
                          Approve
                        </Button>
                        <Button
                          size='sm'
                          variant='outline'
                          disabled={busyId === sku.id}
                          onClick={() => decide(sku.id, 'Rejected')}
                        >
                          <X className='size-4' /> Reject
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  )
}