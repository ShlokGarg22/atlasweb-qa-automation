const fs = require('node:fs');
const { test, expect } = require('@playwright/test');
const AxeBuilder = require('@axe-core/playwright').default;

const statePath = process.env.ATLAS_AUTH_STATE || '.auth/state.json';
const canRun = fs.existsSync(statePath) && !process.env.CI;
test.skip(!canRun, 'Requires locally authorized Playwright storage state; never run in public CI.');
if (canRun) test.use({ storageState: statePath });

async function openWorld(page) {
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  const go = page.getByRole('button', { name: 'Go to the map', exact: true });
  if (await go.isVisible()) await go.click();
  const nav = page.getByRole('navigation', { name: 'Atlas', exact: true });
  await expect(nav).toBeVisible({ timeout: 15000 });
  await nav.getByRole('button', { name: 'World', exact: true }).click();
  return nav;
}

async function openDelhiFarm(page, nav) {
  await nav.getByRole('button', { name: 'My Place', exact: true }).click();
  await page.getByRole('textbox', { name: 'Find a place' }).fill('Delhi');
  await page.getByRole('button', { name: 'Delhi, National Capital Territory of Delhi, India', exact: true }).click();
  await page.getByRole('radio', { name: 'Farm', exact: true }).click();
  await page.getByRole('radio', { name: 'हिन्दी', exact: true }).click();
}

test('B-02: navigating away dismisses the search palette', async ({ page }) => {
  const nav = await openWorld(page);
  await nav.getByRole('button', { name: 'Search', exact: true }).click();
  const palette = page.getByRole('dialog', { name: 'Command palette' });
  await expect(palette).toBeVisible();
  await nav.getByRole('button', { name: 'Workspace', exact: true }).click();
  await expect(palette).toBeHidden();
});

test('B-03: Hindi forecast localizes currently visible audited warnings', async ({ page }) => {
  const nav = await openWorld(page);
  await openDelhiFarm(page, nav);
  await page.waitForTimeout(2500);
  for (const warning of [/Air quality very poor/i, /Fog likely/i]) {
    await expect(page.getByText(warning), 'A Hindi forecast must localize any currently visible matching warnings').toHaveCount(0);
  }
});

test('B-04: 2D-to-3D transition smoke with manual imagery review', async ({ page }, testInfo) => {
  await openWorld(page);
  const tools = page.getByRole('toolbar', { name: 'Map tools' });
  await tools.getByRole('button', { name: '2D map' }).click();
  await page.waitForTimeout(1300);
  await testInfo.attach('2d-early-local-only', { body: await page.screenshot(), contentType: 'image/png' });
  await page.waitForTimeout(10700);
  await testInfo.attach('2d-after-12s-local-only', { body: await page.screenshot(), contentType: 'image/png' });
  await tools.getByRole('button', { name: /3D/ }).click();
  await expect(tools.getByRole('button', { name: '2D map' })).toBeVisible();
});

test('B-05: Sectors has no WCAG contrast or label-in-name violations', async ({ page }, testInfo) => {
  const nav = await openWorld(page);
  await nav.getByRole('button', { name: 'Sectors', exact: true }).click();
  await page.waitForTimeout(1000);
  const result = await new AxeBuilder({ page }).withRules(['color-contrast', 'label-content-name-mismatch']).analyze();
  const failed = result.violations.map(item => ({ rule: item.id, count: item.nodes.length }));
  await testInfo.attach('axe-rule-counts', { body: JSON.stringify(failed, null, 2), contentType: 'application/json' });
  expect(failed).toEqual([]);
});

test('U-03: mobile forecast fits the viewport', async ({ page }) => {
  const nav = await openWorld(page);
  await openDelhiFarm(page, nav);
  await page.setViewportSize({ width: 390, height: 844 });
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});
