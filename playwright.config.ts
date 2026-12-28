import { defineConfig, devices } from '@playwright/test';

// Never against the live site: Playwright wipes a local state folder, creates the tables in a local D1
// and starts `wrangler dev` on that, with a test-only password.
const PORT = Number(process.env.CCL_TEST_PORT || 8144);
const BASE_URL = `http://localhost:${PORT}`;
const STATE = '.wrangler/test-state';

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: { baseURL: BASE_URL, trace: 'retain-on-failure', screenshot: 'only-on-failure' },
  projects: [
    { name: 'api', testDir: './tests/api' },
    { name: 'chromium', testDir: './tests/ui', use: { ...devices['Desktop Chrome'] } },
    { name: 'firefox', testDir: './tests/ui', grep: /@every-browser/, use: { ...devices['Desktop Firefox'] } },
    { name: 'webkit', testDir: './tests/ui', grep: /@every-browser/, use: { ...devices['Desktop Safari'] } },
    { name: 'iphone', testDir: './tests/ui', grep: /@every-browser/, use: { ...devices['iPhone 15'] } },
    { name: 'formats', testDir: './tests/formats' },
  ],
  webServer: {
    command:
      `node -e "require('fs').rmSync('${STATE}',{recursive:true,force:true})"` +
      ` && npx wrangler d1 execute conure-call-log -c tests/wrangler.test.jsonc --local --persist-to ${STATE} --file schema.sql` +
      ` && npx wrangler dev -c tests/wrangler.test.jsonc --port ${PORT} --persist-to ${STATE} --var SUBMIT_PASSWORD:local-test-only`,
    url: BASE_URL,
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
