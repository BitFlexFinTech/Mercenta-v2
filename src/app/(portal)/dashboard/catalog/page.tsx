import { CatalogView } from '@/components/portal/CatalogView'
import { listCatalogSkus } from '@/lib/data/queries'
import { requireSession } from '@/lib/data/session'

export const dynamic = 'force-dynamic'

export default async function CatalogPage() {
  const session = await requireSession()
  const skus = await listCatalogSkus(session)
  const approved = skus.filter(s => s.review_status === 'Approved').length

  return (
    <>
      <div>
        <h1 className='text-2xl font-bold tracking-tight'>Catalog & SKUs</h1>
        <p className='text-muted-foreground text-sm'>
          {skus.length} SKU{skus.length === 1 ? '' : 's'} · {approved} approved on Amazon UK
        </p>
      </div>
      <CatalogView skus={skus} />
    </>
  )
}