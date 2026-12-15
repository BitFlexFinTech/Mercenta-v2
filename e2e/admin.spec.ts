import { expect, test } from '@playwright/test'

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