import { PurchaseOrdersView } from '@/components/portal/PurchaseOrdersView'
import { listPoLinesForSession, listPurchaseOrders } from '@/lib/data/queries'
import { requireSession } from '@/lib/data/session'

export const dynamic = 'force-dynamic'

export default async function PurchaseOrdersPage() {
  const session = await requireSession()
  const [orders, lines] = await Promise.all([listPurchaseOrders(session), listPoLinesForSession(session)])

  return (
    <>
      <div>
        <h1 className='text-2xl font-bold tracking-tight'>Purchase Orders</h1>
        <p className='text-muted-foreground text-sm'>
          {orders.length} order{orders.length === 1 ? '' : 's'} ·{' '}
          {session.isDemo ? 'seeded demo data' : 'live Amazon UK data'}
        </p>
      </div>
      <PurchaseOrdersView orders={orders} lines={lines} />
    </>
  )
}