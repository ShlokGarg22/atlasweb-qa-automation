const { defineConfig } = require('@playwright/test');

module.exports = defineConfig({
  testDir: './tests',
  timeout: 45000,
  expect: { timeout: 10000 },
  workers: 1,
  fullyParallel: false,
  retries: 0,
  reporter: [['list'], ['html', { open: 'never' }], ['json', { outputFile: 'test-results/results.json' }]],
  use: {
    baseURL: process.env.ATLAS_BASE_URL || 'https://atlaswebapp.paradoxailab.com/',
    browserName: 'chromium',
    ...(process.env.ATLAS_CHROME_CHANNEL ? { channel: process.env.ATLAS_CHROME_CHANNEL } : {}),
    viewport: { width: 1440, height: 900 },
    headless: true,
    serviceWorkers: 'block',
    trace: process.env.ATLAS_LOCAL_TRACE === '1' ? 'retain-on-failure' : 'off',
    screenshot: process.env.ATLAS_LOCAL_TRACE === '1' ? 'only-on-failure' : 'off',
    launchOptions: { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] },
  },
});
