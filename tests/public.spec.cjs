const { test, expect, chromium } = require('@playwright/test');

const target = process.env.ATLAS_BASE_URL || 'https://atlaswebapp.paradoxailab.com/';
const origin = new URL(target).origin;

// The /me session check and public client configuration may be intentional.
function isProtectedPath(pathname) {
  return pathname.startsWith('/api/tiles/') || /^\/api\/v1\/(state|scenarios|sources|extent|buildings3d|tracks|aviation|live|timeline|imagery|agents)(?:\/|$)/.test(pathname);
}

async function observe(browser) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, serviceWorkers: 'block' });
  try {
    const page = await context.newPage();
    const cdp = await context.newCDPSession(page);
    await cdp.send('Network.enable');
    await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
    const requests = [];
    const errors = [];
    const unauthorized = [];
    page.on('request', request => {
      const url = new URL(request.url());
      if (url.origin === origin && isProtectedPath(url.pathname)) requests.push({ method: request.method(), path: url.pathname });
    });
    page.on('response', response => {
      const url = new URL(response.url());
      if (url.origin === origin && response.status() === 401) unauthorized.push(url.pathname);
    });
    page.on('pageerror', error => errors.push(error.message.includes('WebGL') ? 'WebGL initialization exception' : 'Uncaught page exception'));
    const response = await page.goto(target, { waitUntil: 'domcontentloaded', timeout: 30000 });
    expect(response?.ok(), 'Public document must load successfully').toBe(true);
    // Match the six-second observation window used in the audit.
    await page.waitForTimeout(6000);
    const state = await page.evaluate(() => ({
      webgl: Boolean(document.createElement('canvas').getContext('webgl2') || document.createElement('canvas').getContext('webgl')),
      bodyCharacters: document.body.innerText.length,
      canvasCount: document.querySelectorAll('canvas').length,
    }));
    const signIn = await page.getByRole('button', { name: /^Sign in$/i }).first().isVisible();
    return { state, signIn, requests, unauthorized, errors, screenshot: await page.screenshot() };
  } finally {
    await context.close();
  }
}

async function attach(result, testInfo) {
  const { screenshot, ...evidence } = result;
  await testInfo.attach('sanitized-observation', { body: JSON.stringify(evidence, null, 2), contentType: 'application/json' });
  await testInfo.attach('public-page', { body: screenshot, contentType: 'image/png' });
}

test.describe('Public entry (single observation shared by both checks)', () => {
  let result;
  test.beforeAll(async ({ browser }) => { result = await observe(browser); });

  test('F01: normal browser can reach public sign-in @smoke', async ({}, testInfo) => {
    await attach(result, testInfo);
    expect(result.state.webgl, 'Control browser must support WebGL for this comparison').toBe(true);
    expect(result.signIn, 'Sign-in must be usable').toBe(true);
  });

  test('B-01: protected data and map requests wait for authentication @regression', async ({}, testInfo) => {
    await attach(result, testInfo);
    expect(result.signIn, 'Ensure the public sign-in state was reached').toBe(true);
    const sample = [...new Set(result.requests.map(request => request.path))].slice(0, 8);
    expect(result.requests.length, `Premature protected requests: ${result.requests.length}. Examples: ${sample.join(', ')}`).toBe(0);
  });
});

test.describe('Graphics failure (isolated browser)', () => {
  test('B-00: sign-in remains available when WebGL cannot initialize @regression', async ({}, testInfo) => {
    const browser = await chromium.launch({ headless: true, ...(process.env.ATLAS_CHROME_CHANNEL ? { channel: process.env.ATLAS_CHROME_CHANNEL } : {}), args: ['--disable-webgl'] });
    let result;
    try { result = await observe(browser); } finally { await browser.close(); }
    await attach(result, testInfo);
    expect(result.state.webgl, 'Verify the forced failure condition').toBe(false);
    expect.soft(result.signIn, 'Sign-in should remain available independently of map rendering').toBe(true);
    expect.soft(result.state.bodyCharacters, 'Application shell should remain visible').toBeGreaterThan(0);
    expect(result.errors, 'Page should handle the graphics initialization error').not.toContain('WebGL initialization exception');
  });
});
