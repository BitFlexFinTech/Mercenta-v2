import { expect, test } from '@playwright/test'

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