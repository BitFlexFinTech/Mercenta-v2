import { AsinMapCard } from '@/components/portal/AsinMapCard'
import { QuarantineCard } from '@/components/portal/QuarantineCard'
import { BrandsView } from '@/components/portal/BrandsView'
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

      <QuarantineCard orders={quarantine} />
    </>
  )
}
