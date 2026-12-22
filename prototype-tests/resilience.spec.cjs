const { test, expect, chromium } = require('@playwright/test');

test('Normal graphics, simulated failure, continued workspace access and recovery', async ({ page }, testInfo) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/');
  await expect(page.getByText('Map ready', { exact: true })).toBeVisible();
  await testInfo.attach('normal graphics', { body: await page.screenshot(), contentType: 'image/png' });
  await page.getByRole('button', { name: 'Open sample workspace' }).click();
  await page.getByRole('searchbox', { name: 'Search saved observations' }).fill('stress');
  await page.getByRole('button', { name: 'Simulate graphics failure' }).click();
  await expect(page.getByText('Interactive map unavailable')).toBeVisible();
  await expect(page.getByText('Sample observation B')).toBeVisible();
  await expect(page.getByText('Sample observation A')).toBeHidden();
  await testInfo.attach('fallback and active workspace', { body: await page.screenshot(), contentType: 'image/png' });
  await page.getByRole('button', { name: 'Retry graphics' }).click();
  await expect(page.getByText('Map ready', { exact: true })).toBeVisible();
  await expect(page.getByText('Sample observation B')).toBeVisible();
  expect(errors).toEqual([]);
});

test('Real WebGL-disabled browser renders fallback and working non-map tools', async ({}, testInfo) => {
  const browser = await chromium.launch({ headless: true, ...(process.env.ATLAS_CHROME_CHANNEL ? { channel: process.env.ATLAS_CHROME_CHANNEL } : {}), args: ['--disable-webgl'] });
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto('http://127.0.0.1:4174');
    expect(await page.evaluate(() => Boolean(document.createElement('canvas').getContext('webgl')))).toBe(false);
    await expect(page.getByText('Interactive map unavailable')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Retry graphics' })).toBeVisible();
    await page.getByRole('button', { name: 'Open sample workspace' }).click();
    await page.getByRole('searchbox').fill('healthy');
    await expect(page.getByText('Sample observation A')).toBeVisible();
    await expect(page.getByText('Sample observation B')).toBeHidden();
    expect(errors).toEqual([]);
    await testInfo.attach('WebGL-disabled fallback', { body: await page.screenshot(), contentType: 'image/png' });
  } finally { await browser.close(); }
});

test('Browser WebGL context loss and restoration preserve the workspace', async ({ page }, testInfo) => {
  await page.goto('/');
  await expect(page.getByText('Map ready', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Open sample workspace' }).click();
  const supported = await page.evaluate(() => Boolean(document.querySelector('#map').getContext('webgl').getExtension('WEBGL_lose_context')));
  test.skip(!supported, 'Browser does not expose WEBGL_lose_context.');
  await page.evaluate(() => {
    window.qaTestContextExtension = document.querySelector('#map').getContext('webgl').getExtension('WEBGL_lose_context');
    window.qaTestContextExtension.loseContext();
  });
  await expect(page.getByText('Interactive map unavailable')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Sample workspace' })).toBeVisible();
  await testInfo.attach('real context loss', { body: await page.screenshot(), contentType: 'image/png' });
  await page.evaluate(() => window.qaTestContextExtension.restoreContext());
  await expect(page.getByText('Map ready', { exact: true })).toBeVisible({ timeout: 15000 });
  await expect(page.getByRole('heading', { name: 'Sample workspace' })).toBeVisible();
});
