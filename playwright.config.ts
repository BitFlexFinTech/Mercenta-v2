import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: './e2e',
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  retries: 0,
  workers: 1,
  reporter: [['list']],
  use: {
    baseURL: 'http://localhost:5185',
    trace: 'off',
    screenshot: 'only-on-failure'
  },
  projects: [
    {
      name: 'setup-brand',
      testMatch: /auth\.brand\.setup\.ts/,
      use: { ...devices['Desktop Chrome'] }
    },
    {
      name: 'setup-admin',
      testMatch: /auth\.admin\.setup\.ts/,
      use: { ...devices['Desktop Chrome'] }
    },
    {
      name: 'public',
      testMatch: /public\.spec\.ts/,
      use: { ...devices['Desktop Chrome'] }
    },
    {
      name: 'brand',
      dependencies: ['setup-brand'],
      testMatch: /brand\.spec\.ts/,
      use: { ...devices['Desktop Chrome'], storageState: 'e2e/.auth/brand.json' }
    },
    {
      name: 'admin',
      dependencies: ['setup-admin'],
      testMatch: /admin\.spec\.ts/,
      use: { ...devices['Desktop Chrome'], storageState: 'e2e/.auth/admin.json' }
    }
  ],
  webServer: {
    // The project's pinned port. Never a default, so this can never collide with another project.
    // NO_OPEN so a test run never opens a browser window on the machine
    command: 'NO_OPEN=1 pnpm dev',
    url: 'http://localhost:5185/login',
    reuseExistingServer: true,
    timeout: 180_000
  }
})