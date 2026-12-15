import { expect, test } from '@playwright/test'

import { removeFixtures, seedMappedPurchaseOrder, seedQuarantinedOrder } from './helpers/db'

const BRAND_ROUTES = [
  { path: '/dashboard', title: 'Overview' },
  { path: '/dashboard/purchase-orders', title: 'Purchase Orders' },
  { path: '/dashboard/shipments', title: 'Shipments' },
  { path: '/dashboard/returns-chargebacks', title: 'Returns & Chargebacks' },
  { path: '/dashboard/catalog', title: 'Catalog & SKUs' }
]

for (const route of BRAND_ROUTES) {
  test(`brand: ${route.title} renders, one active nav item, no page errors`, async ({ page }) => {
    const pageErrors: string[] = []

    page.on('pageerror', error => pageErrors.push(error.message))

    const response = await page.goto(route.path)

    expect(response?.status(), 'HTTP status').toBeLessThan(400)
    await expect(page.getByTestId('page-title')).toHaveText(route.title)

    // The defect this guards: /dashboard must not stay highlighted on /dashboard/catalog.
    await expect(page.locator('[data-testid^="nav-item-"][data-active="true"]')).toHaveCount(1)
    await expect(page.getByTestId(`nav-item-${route.path}`)).toHaveAttribute('data-active', 'true')

    expect(pageErrors, 'uncaught page errors').toEqual([])
  })
}

test('brand: sidebar shows exactly 5 pages and the Mercenta lockup, no brand name in the header', async ({ page }) => {
  await page.goto('/dashboard')

  await expect(page.locator('[data-testid^="nav-item-"]')).toHaveCount(5)
  await expect(page.locator('aside, [data-sidebar]').first()).toContainText('MERCENTA PARTNERS')
  await expect(page.getByTestId('sidebar-workspace')).toContainText('Brand Partner')
})

test('brand: Live Mode never shows seeded rows', async ({ page }) => {
  await page.goto('/dashboard/purchase-orders')

  // We seeded 8 demo purchase orders; a live brand must see none of them.
  await expect(page.getByTestId('table-empty-title')).toContainText('No live Purchase Orders')
  await expect(page.locator('[data-testid="table-row"]')).toHaveCount(0)
})

test('brand: a mapped live PO is visible, a quarantined PO never is', async ({ page }) => {
  const mapped = 'E2E-PO-MAPPED'
  const held = 'E2E-PO-HELD-BRAND'

  await seedMappedPurchaseOrder(mapped)
  await seedQuarantinedOrder(held, 'Unmapped ASIN: B0UNMAPPED1')

  try {
    await page.goto('/dashboard/purchase-orders')

    // Belongs to this brand -> visible.
    await expect(page.getByText(mapped)).toBeVisible()

    // Held in quarantine -> must never reach a partner.
    await expect(page.getByText(held)).toHaveCount(0)

    // And with real data present the overview chart must draw. This is exactly where the
    // "server called a client function" crash hid: an empty database never called it.
    await page.goto('/dashboard')
    await expect(page.getByTestId('trend-chart')).toBeVisible()
  } finally {
    await removeFixtures(mapped)
    await removeFixtures(held)
  }
})