import { BrandsView } from '@/components/portal/BrandsView'
import { listBrands, listCatalogSkus } from '@/lib/data/queries'
import { requireAdmin } from '@/lib/data/session'

export const dynamic = 'force-dynamic'

export default async function AdminBrandsPage() {
  const session = await requireAdmin()
  const [brands, skus] = await Promise.all([listBrands(session), listCatalogSkus(session)])

  return (
    <>
      <div>
        <h1 className='text-2xl font-bold tracking-tight'>Brands & SKU Approvals</h1>
        <p className='text-muted-foreground text-sm'>
          {brands.length} brand partner{brands.length === 1 ? '' : 's'} · approve uploaded SKUs before they go to
          Amazon UK
        </p>
      </div>
      <BrandsView brands={brands} skus={skus} />
    </>
  )
}