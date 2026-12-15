import { LogisticsForm } from '@/components/portal/LogisticsForm'
import { ShipmentsView } from '@/components/portal/ShipmentsView'
import { Card, CardHeader, CardTitle } from '@/components/ui/card'
import { listShipments } from '@/lib/data/queries'
import { requireAdmin } from '@/lib/data/session'

export const dynamic = 'force-dynamic'

export default async function AdminLogisticsPage() {
  const session = await requireAdmin()
  const shipments = await listShipments(session)
  const environment = process.env.DHL_ENVIRONMENT ?? 'test'

  return (
    <>
      <div>
        <h1 className='text-2xl font-bold tracking-tight'>DHL Logistics</h1>
        <p className='text-muted-foreground text-sm'>
          Rate quotes and shipment tracking · currently using the {environment.toUpperCase()} DHL environment
        </p>
      </div>

      <LogisticsForm environment={environment} />

      <Card>
        <CardHeader>
          <CardTitle>Live shipments</CardTitle>
        </CardHeader>
      </Card>
      <ShipmentsView shipments={shipments} />
    </>
  )
}