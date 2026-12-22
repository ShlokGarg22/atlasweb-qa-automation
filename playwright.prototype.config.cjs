const { defineConfig } = require('@playwright/test');

module.exports = defineConfig({
  testDir: './prototype-tests',
  workers: 1,
  timeout: 30000,
  reporter: [['list'], ['html', { outputFolder: 'prototype-report', open: 'never' }], ['json', { outputFile: 'prototype-results/results.json' }]],
  outputDir: 'prototype-results',
  use: {
    baseURL: 'http://127.0.0.1:4174',
    browserName: 'chromium',
    viewport: { width: 1440, height: 900 },
    ...(process.env.ATLAS_CHROME_CHANNEL ? { channel: process.env.ATLAS_CHROME_CHANNEL } : {}),
    launchOptions: { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] },
  },
  webServer: { command: 'node scripts/serve-prototype.cjs', url: 'http://127.0.0.1:4174', reuseExistingServer: false },
});
