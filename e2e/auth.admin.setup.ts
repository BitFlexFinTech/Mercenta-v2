import { expect, test as setup } from '@playwright/test'

import { signIn } from './helpers/sign-in'
import { ADMIN_TEST_USER } from './helpers/users'

setup('Mercenta admin signs in', async ({ page }) => {
  await signIn(page, ADMIN_TEST_USER)
  await page.waitForURL('**/admin', { timeout: 30_000 })

  await expect(page.getByTestId('sidebar-workspace')).toContainText('Admin')

  // Admin is the only role allowed to switch data mode.
  await expect(page.getByTestId('env-mode-toggle')).toBeVisible()

  await page.context().storageState({ path: 'e2e/.auth/admin.json' })
})