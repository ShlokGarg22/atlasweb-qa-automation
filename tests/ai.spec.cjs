const fs = require('node:fs');
const { test, expect } = require('@playwright/test');

const statePath = process.env.ATLAS_AUTH_STATE || '.auth/state.json';
const canRun = fs.existsSync(statePath) && !process.env.CI && process.env.ATLAS_RUN_AI === '1';
test.skip(!canRun, 'Explicit local opt-in and authentication required for a live AI question.');
if (canRun) test.use({ storageState: statePath });

test('B-06: UTC and IST timestamps refer to the same instant', async ({ page }, testInfo) => {
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  const go = page.getByRole('button', { name: 'Go to the map', exact: true });
  if (await go.isVisible()) await go.click();
  const nav = page.getByRole('navigation', { name: 'Atlas', exact: true });
  await expect(nav).toBeVisible();
  await nav.getByRole('button', { name: 'Workspace', exact: true }).click();
  const prompt = 'What is the latest measured PM2.5 in Delhi? Include station, unit, timestamp (both 24-hour IST and UTC), and data source; if unavailable say so. Keep your answer under 60 words.';
  await page.getByRole('textbox', { name: 'Ask Atlas', exact: true }).fill(prompt);
  await page.getByRole('button', { name: 'Ask', exact: true }).click();
  const region = page.getByRole('region', { name: 'Ask Atlas' });
  await region.getByRole('button', { name: 'Regenerate', exact: true }).waitFor({ timeout: 25000 });
  const text = await region.innerText();
  const ist = text.match(/(\d{1,2}):(\d{2})\s*IST\b/i) || text.match(/IST\s*(\d{1,2}):(\d{2})/i);
  const utc = text.match(/(\d{1,2}):(\d{2})\s*UTC\b/i) || text.match(/UTC\s*(\d{1,2}):(\d{2})/i);
  test.skip(!ist || !utc, 'Answer did not contain both parseable 24-hour timestamps; manual review required.');
  const minutes = match => (Number(match[1]) * 60 + Number(match[2])) % 1440;
  await testInfo.attach('parsed-times', { body: JSON.stringify({ ist: ist[0], utc: utc[0] }), contentType: 'application/json' });
  expect(minutes(ist), 'IST must equal UTC + 05:30').toBe((minutes(utc) + 330) % 1440);
});
