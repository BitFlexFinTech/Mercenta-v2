import { expect, test } from '@playwright/test'

/** No stored session here on purpose: this project checks what a stranger sees. */
test('the root sends a signed-out visitor straight to /login', async ({ page }) => {
  const response = await page.goto('/')

  // Never the showcase theme generator.
  await expect(page).toHaveURL(/\/login$/)
  await expect(page.getByTestId('login-email')).toBeVisible()
  expect(response?.status(), 'HTTP status').toBeLessThan(400)
})

test('the login page offers one-click sign-in in development, and it works', async ({ page }) => {
  await page.goto('/login')

  await expect(page.getByTestId('quick-sign-in-admin')).toContainText('Quick Sign In: Admin (admin@mercenta.co.uk)')
  await expect(page.getByTestId('quick-sign-in-brand')).toContainText('Quick Sign In: Brand (brand@rclfoods.co.uk)')

  await page.getByTestId('quick-sign-in-brand').click()

  // Signed in server-side, landed on the brand portal without typing anything.
  await page.waitForURL('**/dashboard', { timeout: 30_000 })
  await expect(page.getByTestId('sidebar-workspace')).toContainText('Brand Partner')
})