import type { Page } from '@playwright/test'

export async function signIn(page: Page, user: { email: string; password: string }) {
  await page.goto('/login')
  await page.getByTestId('login-email').fill(user.email)
  await page.getByTestId('login-password').fill(user.password)
  await page.getByTestId('login-submit').click()
}