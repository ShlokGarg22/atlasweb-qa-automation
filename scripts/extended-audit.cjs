const fs = require('node:fs');
const path = require('node:path');
const { chromium, firefox } = require('@playwright/test');

const target = process.env.ATLAS_BASE_URL || 'https://atlaswebapp.paradoxailab.com/';
const origin = new URL(target).origin;
const output = path.resolve(__dirname, '..', 'diagnostics', 'extended');
fs.mkdirSync(output, { recursive: true });

async function state(page) {
  const body = await page.locator('body').innerText({ timeout: 5000 });
  const readiness = await page.evaluate(() => ({
    webgl: Boolean(document.createElement('canvas').getContext('webgl2') || document.createElement('canvas').getContext('webgl')),
    canvasCount: document.querySelectorAll('canvas').length,
    viewport: [innerWidth, innerHeight],
    documentWidth: document.documentElement.scrollWidth,
    online: navigator.onLine,
  }));
  return { ...readiness, bodyCharacters: body.length, signIn: await page.getByRole('button', { name: /^Sign in$/i }).first().isVisible(), explicitOffline: /you are offline|no internet connection|connection (?:lost|unavailable)|network (?:unavailable|offline)/i.test(body), explicitMapFailure: /map (?:is )?(?:unavailable|failed|could not load)|retry (?:the )?(?:map|layer)|unable to load (?:the )?map/i.test(body) };
}

const chromeOptions = { channel: 'chrome', headless: true, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] };
async function atlasProbe(name, engine, launchOptions, injected = null) {
  const browser = await engine.launch(launchOptions);
  try {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, serviceWorkers: 'block' });
    const page = await context.newPage();
    const responses = {};
    const errors = [];
    let injectedCount = 0;
    page.on('response', response => {
      if (new URL(response.url()).origin === origin) responses[response.status()] = (responses[response.status()] || 0) + 1;
    });
    page.on('pageerror', error => errors.push(error.message.includes('WebGL') ? 'WebGL initialization exception' : 'Uncaught page exception'));
    if (injected === 'tiles-503') {
      await context.route(url => url.origin === origin && url.pathname.startsWith('/api/tiles/'), async route => {
        injectedCount++;
        await route.fulfill({ status: 503, contentType: 'application/json', body: '{"error":"QA simulated tile service unavailable"}' });
      });
    }
    if (injected === 'api-503') {
      await context.route(url => url.origin === origin && url.pathname.startsWith('/api/v1/') && url.pathname !== '/api/v1/me', async route => {
        injectedCount++;
        await route.fulfill({ status: 503, contentType: 'application/json', body: '{"error":"QA simulated data service unavailable"}' });
      });
    }
    if (injected === 'session-401') {
      await context.route(url => url.origin === origin && url.pathname === '/api/v1/me', async route => {
        injectedCount++;
        await route.fulfill({ status: 401, contentType: 'application/json', body: '{"error":"QA simulated missing or expired session"}' });
      });
    }
    const start = Date.now();
    const response = await page.goto(target, { waitUntil: 'domcontentloaded', timeout: 35000 });
    const domContentLoadedMs = Date.now() - start;
    await page.waitForTimeout(6000);
    const baseline = await state(page);
    await page.screenshot({ path: path.join(output, `${name}.png`) });
    let offline;
    if (name === 'chrome-control') {
      await context.setOffline(true);
      await page.waitForTimeout(4000);
      offline = { disconnected: await state(page) };
      await page.screenshot({ path: path.join(output, 'chrome-offline.png') });
      await context.setOffline(false);
      await page.waitForTimeout(3000);
      offline.reconnected = await state(page);
    }
    return { name, browserVersion: browser.version(), htmlStatus: response?.status(), domContentLoadedMs, baseline, offline, responseCounts: responses, injectedCount, errors };
  } finally {
    await browser.close();
  }
}

const comparisonTargets = [
  ['nasa-worldview', 'https://worldview.earthdata.nasa.gov/'],
  ['arcgis-map-viewer', 'https://www.arcgis.com/apps/mapviewer/index.html'],
  ['google-earth', 'https://earth.google.com/web/'],
];

async function competitorProbe(name, url) {
  const browser = await chromium.launch(chromeOptions);
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    const response = await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 35000 });
    await page.waitForTimeout(8000);
    const evidence = await page.evaluate(() => ({
      title: document.title,
      body: document.body.innerText.slice(0, 1600),
      controls: [...document.querySelectorAll('button,[role="button"],input')].filter(el => el.getClientRects().length).map(el => el.getAttribute('aria-label') || el.getAttribute('title') || el.textContent?.trim() || el.getAttribute('placeholder')).filter(Boolean).slice(0, 35),
      canvasCount: document.querySelectorAll('canvas').length,
    }));
    await page.screenshot({ path: path.join(output, `${name}.png`) });
    return { name, url, returnedUrl: page.url(), htmlStatus: response?.status(), ...evidence };
  } finally {
    await browser.close();
  }
}

async function main() {
  const rows = [];
  if (process.argv.includes('--competitors')) {
    for (const [name, url] of comparisonTargets) {
      try { rows.push(await competitorProbe(name, url)); }
      catch (error) { rows.push({ name, error: error.message.slice(0, 300) }); }
    }
  } else {
    const edge = process.env.ATLAS_EDGE_PATH ? { executablePath: process.env.ATLAS_EDGE_PATH, headless: true, args: chromeOptions.args } : { channel: 'msedge', headless: true, args: chromeOptions.args };
    const matrix = [
      ['chrome-control', chromium, chromeOptions, null],
      ['edge-control', chromium, edge, null],
      ['firefox-control', firefox, { headless: true }, null],
      ['chrome-tiles-503', chromium, chromeOptions, 'tiles-503'],
      ['chrome-api-503', chromium, chromeOptions, 'api-503'],
      ['chrome-session-401', chromium, chromeOptions, 'session-401'],
    ];
    for (const args of matrix) {
      try { rows.push(await atlasProbe(...args)); }
      catch (error) { rows.push({ name: args[0], error: error.message.slice(0, 300) }); }
    }
  }
  const name = process.argv.includes('--competitors') ? 'competitors.json' : 'resilience.json';
  fs.writeFileSync(path.join(output, name), JSON.stringify(rows, null, 2));
  console.log(JSON.stringify(rows.map(({ name, browserVersion, baseline, offline, responseCounts, injectedCount, errors, error, htmlStatus, domContentLoadedMs, controls, canvasCount }) => ({ name, browserVersion, htmlStatus, domContentLoadedMs, baseline, offline, responseCounts, injectedCount, errors, error, controls, canvasCount })), null, 2));
}

main().catch(error => { console.error(error.message); process.exitCode = 1; });
