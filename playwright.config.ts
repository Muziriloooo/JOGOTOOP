import { defineConfig } from '@playwright/test'
import { existsSync } from 'node:fs'
export default defineConfig({
  testDir: './e2e',
  testMatch: '**/*.e2e.ts',
  timeout: 90000,
  use: {
    baseURL: 'http://127.0.0.1:4286',
    launchOptions: {
      executablePath:
        process.env.CHROMIUM_PATH || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
    },
  },
  webServer: {
    command:
      'npm run portable && npm run preview -- --bypass-lock --port 4286 --strictPort --host 127.0.0.1',
    url: 'http://127.0.0.1:4286',
  },
})
