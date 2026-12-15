import { AsinMapCard } from '@/components/portal/AsinMapCard'
import { BrandsView } from '@/components/portal/BrandsView'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { listBrands, listCatalogSkus, listQuarantineOrders } from '@/lib/data/queries'
import { requireAdmin } from '@/lib/data/session'

export const dynamic = 'force-dynamic'

export default async function AdminBrandsPage() {
  const session = await requireAdmin()

  const [brands, skus, quarantine] = await Promise.all([
    listBrands(session),
    listCatalogSkus(session),
    listQuarantineOrders(session)
  ])

  return (
    <>
      <div>
        <h1 className='text-2xl font-bold tracking-tight'>Brands & SKU Approvals</h1>
        <p className='text-muted-foreground text-sm'>
          {brands.length} brand partner{brands.length === 1 ? '' : 's'} · approve SKUs, map ASINs, and clear the
          quarantine queue
        </p>
      </div>

      <BrandsView brands={brands} skus={skus} />

      <AsinMapCard skus={skus} brands={brands} />

      <Card>
        <CardHeader>
          <CardTitle>Unassigned / quarantine ({quarantine.length})</CardTitle>
          <CardDescription>
            Amazon orders whose ASINs do not resolve to exactly one approved brand. They are never shown to a
            partner; fix the ASIN map above and re-sync.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {quarantine.length === 0 ? (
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
                {quarantine.map(row => (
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
    </>
  )
}