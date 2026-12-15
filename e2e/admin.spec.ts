import { expect, test } from '@playwright/test'

import { removeFixtures, seedQuarantinedOrder } from './helpers/db'

const ADMIN_ROUTES = [
  { path: '/admin', title: 'Control Tower' },
  { path: '/admin/brands', title: 'Brands & SKU Approvals' },
  { path: '/admin/logistics', title: 'DHL Logistics' },
  { path: '/admin/mail', title: 'Mail' }
]

for (const route of ADMIN_ROUTES) {
  test(`admin: ${route.title} renders, one active nav item, no page errors`, async ({ page }) => {
    const pageErrors: string[] = []

    page.on('pageerror', error => pageErrors.push(error.message))

    const response = await page.goto(route.path)

    expect(response?.status(), 'HTTP status').toBeLessThan(400)
    await expect(page.getByTestId('page-title')).toHaveText(route.title)
    await expect(page.locator('[data-testid^="nav-item-"][data-active="true"]')).toHaveCount(1)
    await expect(page.getByTestId(`nav-item-${route.path}`)).toHaveAttribute('data-active', 'true')

    expect(pageErrors, 'uncaught page errors').toEqual([])
  })
}

test('admin: sidebar shows exactly the 4 go-live modules', async ({ page }) => {
  await page.goto('/admin')

  await expect(page.locator('[data-testid^="nav-item-"]')).toHaveCount(4)
})

test('admin: Demo Mode reveals seeded rows; Live Mode hides every one of them', async ({ page }) => {
  await page.goto('/admin/mail')

  // Live first: no real email has ever been sent, so the honest state is empty.
  await expect(page.getByTestId('mail-list-empty')).toBeVisible()
  await expect(page.getByTestId('mail-row')).toHaveCount(0)

  // Switch to Demo Mode.
  await page.getByTestId('env-mode-demo').click()
  await expect(page.getByTestId('env-mode-demo')).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByTestId('mail-row')).toHaveCount(2, { timeout: 20_000 })

  // Back to Live: the seeded rows must disappear again — no leakage.
  await page.getByTestId('env-mode-live').click()
  await expect(page.getByTestId('env-mode-live')).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByTestId('mail-list-empty')).toBeVisible({ timeout: 20_000 })
  await expect(page.getByTestId('mail-row')).toHaveCount(0)
})

test('admin: control tower shows the urgent queue and KPI cards', async ({ page }) => {
  await page.goto('/admin')

  await expect(page.getByTestId('admin-kpi-grid')).toBeVisible()
  await expect(page.getByTestId('queue-line').first()).toBeVisible()
})

test('admin: an unmapped-ASIN order appears in the quarantine queue', async ({ page }) => {
  const held = 'E2E-PO-HELD-ADMIN'

  await seedQuarantinedOrder(held, 'Unmapped ASIN: B0UNMAPPED1')

  try {
    await page.goto('/admin/brands')
    await expect(page.getByTestId('quarantine-row').filter({ hasText: held })).toBeVisible()
    await expect(page.getByTestId('quarantine-row').filter({ hasText: held })).toContainText('Unmapped ASIN')
  } finally {
    await removeFixtures(held)
  }
})

test('admin: the ASIN map lists SKUs with a brand selector, and is empty in Live Mode', async ({ page }) => {
  await page.goto('/admin/brands')

  // No live SKUs exist yet, so Live Mode must show the honest empty state.
  await expect(page.getByTestId('asin-map-empty')).toBeVisible()

  // Demo Mode has the 4 seeded SKUs, each with a brand selector.
  await page.getByTestId('env-mode-demo').click()
  await expect(page.getByTestId('asin-map-table')).toBeVisible({ timeout: 20_000 })
  await expect(page.getByTestId('asin-brand-select')).toHaveCount(4)

  // Back to live: the seeded rows must vanish again.
  await page.getByTestId('env-mode-live').click()
  await expect(page.getByTestId('asin-map-empty')).toBeVisible({ timeout: 20_000 })
})