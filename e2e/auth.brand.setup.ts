import { expect, test as setup } from '@playwright/test'

import { signIn } from './helpers/sign-in'
import { BRAND_TEST_USER } from './helpers/users'

setup('brand partner signs in', async ({ page }) => {
  await signIn(page, BRAND_TEST_USER)
  await page.waitForURL('**/dashboard', { timeout: 30_000 })

  // The footer proves which workspace we are in, and that it is NOT the admin console.
  await expect(page.getByTestId('sidebar-workspace')).toContainText('Brand Partner')

  // A brand user never gets the mode switch: Live only.
  await expect(page.getByTestId('env-mode-locked')).toBeVisible()

  await page.context().storageState({ path: 'e2e/.auth/brand.json' })
})