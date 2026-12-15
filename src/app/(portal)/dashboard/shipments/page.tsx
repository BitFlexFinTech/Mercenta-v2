import { ShipmentsView } from '@/components/portal/ShipmentsView'
import { listShipments } from '@/lib/data/queries'
import { requireSession } from '@/lib/data/session'

export const dynamic = 'force-dynamic'

export default async function ShipmentsPage() {
  const session = await requireSession()
  const shipments = await listShipments(session)

  return (
    <>
      <div>
        <h1 className='text-2xl font-bold tracking-tight'>Shipments</h1>
        <p className='text-muted-foreground text-sm'>
          Factory → Suffolk hub (IP14 5AT) and direct to Amazon UK fulfilment centres
        </p>
      </div>
      <ShipmentsView shipments={shipments} />
    </>
  )
}