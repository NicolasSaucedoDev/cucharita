import { defineConfig, devices } from '@playwright/test'

// Locally we may only have a system Chrome (see D-028); CI installs Playwright's browsers.
const executablePath = process.env.PW_CHROMIUM_PATH || undefined
const PORT = 4173

/** All projects run on Chromium with each phone's viewport, touch and user agent (D-039). */
function phone(name: string, device: (typeof devices)[string]) {
  const rest: Partial<typeof device> = { ...device }
  delete rest.defaultBrowserType
  return {
    name,
    use: {
      ...rest,
      browserName: 'chromium' as const,
      launchOptions: executablePath ? { executablePath } : {},
    },
  }
}

export default defineConfig({
  testDir: './e2e',
  outputDir: './test-results',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 2 : 4,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : [['list']],
  timeout: 45_000,
  expect: { timeout: 7_000 },
  use: {
    baseURL: `http://localhost:${PORT}`,
    locale: 'es-AR',
    timezoneId: 'America/Argentina/Buenos_Aires',
    trace: 'retain-on-failure',
    serviceWorkers: 'allow',
  },
  projects: [
    phone('iphone-se', devices['iPhone SE']),
    phone('iphone-14', devices['iPhone 14']),
    phone('pixel-7', devices['Pixel 7']),
  ],
  webServer: {
    command: `npm run build && npx vite preview --port ${PORT} --strictPort`,
    port: PORT,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
    env: { BASE_PATH: '/' },
  },
})
