const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('@playwright/test');

const root = path.resolve(__dirname, '..', 'diagnostics');
fs.mkdirSync(path.join(root, 'screenshots'), { recursive: true });
fs.mkdirSync(path.join(root, 'logs'), { recursive: true });
const target = process.env.ATLAS_BASE_URL || 'https://atlaswebapp.paradoxailab.com/';

function publicPath(url) {
  try { return new URL(url).pathname; } catch { return ''; }
}

function stackFrames(stack) {
  return (stack?.callFrames ?? []).slice(0, 6).map(frame => ({
    function: frame.functionName,
    path: publicPath(frame.url),
    line: frame.lineNumber + 1,
    column: frame.columnNumber + 1,
  }));
}

async function probe(name, disableWebGL, memoryStudy = false) {
  const browser = await chromium.launch({ ...(process.env.ATLAS_CHROME_CHANNEL ? { channel: process.env.ATLAS_CHROME_CHANNEL } : {}), headless: true, args: disableWebGL ? ['--disable-webgl'] : [] });
  try {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, serviceWorkers: 'block' });
    const page = await context.newPage();
    const cdp = await context.newCDPSession(page);
    const requests = new Map();
    const exceptions = [];
    const consoleErrors = [];
    await Promise.all(['Network.enable', 'Runtime.enable', 'Performance.enable', 'Debugger.enable'].map(method => cdp.send(method)));
    await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
    if (memoryStudy) {
      await cdp.send('HeapProfiler.enable');
      await cdp.send('HeapProfiler.startSampling', { samplingInterval: 32768 });
    }
    cdp.on('Network.requestWillBeSent', event => requests.set(event.requestId, {
      path: publicPath(event.request.url), method: event.request.method, at: event.timestamp,
      initiator: event.initiator.type, frames: stackFrames(event.initiator.stack),
    }));
    cdp.on('Network.responseReceived', event => {
      const request = requests.get(event.requestId);
      if (request) Object.assign(request, { status: event.response.status, type: event.type, responseMs: Math.round((event.timestamp - request.at) * 1000) });
    });
    cdp.on('Runtime.exceptionThrown', event => {
      const details = event.exceptionDetails;
      exceptions.push({ text: details.text, description: details.exception?.description?.slice(0, 800), path: publicPath(details.url), line: details.lineNumber + 1, frames: stackFrames(details.stackTrace) });
    });
    page.on('pageerror', error => consoleErrors.push({ type: 'pageerror', text: error.message.slice(0, 600) }));
    await page.goto(target, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await page.waitForTimeout(6000);
    const state = await page.evaluate(() => {
      const canvas = document.createElement('canvas');
      const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
      return { webgl: Boolean(gl), webglVersion: gl?.getParameter(gl.VERSION), bodyCharacters: document.body.innerText.length, signInVisible: /sign in/i.test(document.body.innerText), canvasCount: document.querySelectorAll('canvas').length };
    });
    const metrics = (await cdp.send('Performance.getMetrics')).metrics.filter(item => ['JSHeapUsedSize', 'Nodes', 'Documents', 'TaskDuration'].includes(item.name));
    await page.screenshot({ path: path.join(root, 'screenshots', `root-cause-${name}.png`) });
    const memory = [];
    const allocationSamples = [];
    if (memoryStudy) {
      const started = Date.now();
      const sample = async () => {
        const select = measures => Object.fromEntries(measures.metrics.filter(item => ['JSHeapUsedSize', 'Nodes', 'Documents'].includes(item.name)).map(item => [item.name, item.value]));
        const before = select(await cdp.send('Performance.getMetrics'));
        await cdp.send('HeapProfiler.collectGarbage');
        const after = select(await cdp.send('Performance.getMetrics'));
        memory.push({ elapsedMs: Date.now() - started, before, after });
      };
      await sample();
      await page.waitForTimeout(5000);
      await sample();
      await page.waitForTimeout(5000);
      await sample();
      const { profile } = await cdp.send('HeapProfiler.stopSampling');
      const totals = new Map();
      const visit = node => {
        const asset = publicPath(node.callFrame.url) || '(browser or unattributed)';
        totals.set(asset, (totals.get(asset) ?? 0) + node.selfSize);
        for (const child of node.children ?? []) visit(child);
      };
      visit(profile.head);
      for (const [asset, bytes] of [...totals.entries()].sort((a,b) => b[1] - a[1]).slice(0, 12)) allocationSamples.push({ asset, sampledBytes: bytes });
    }
    return { name, state, metrics, memory, allocationSamples, requests: [...requests.values()], exceptions, consoleErrors };
  } finally {
    await browser.close();
  }
}

async function main() {
  const outcomes = [];
  const memoryStudy = process.argv.includes('--memory');
  const scenarios = memoryStudy ? [['public-memory', false]] : [['normal', false], ['webgl-disabled', true]];
  for (const [name, disabled] of scenarios) {
    try { outcomes.push(await probe(name, disabled, memoryStudy)); }
    catch (error) { outcomes.push({ name, error: error.message }); }
  }
  fs.writeFileSync(path.join(root, 'logs', memoryStudy ? 'atlas-root-cause-memory.json' : 'atlas-root-cause-probe.json'), JSON.stringify(outcomes, null, 2));
  console.log(JSON.stringify(outcomes.map(({ name, state, exceptions, requests, memory, allocationSamples, error }) => ({ name, state, error, memory, allocationSamples, exceptions: exceptions?.slice(0, 2), requests: requests?.length, unauthorized: requests?.filter(item => item.status === 401).length })), null, 2));
}

main().catch(error => { console.error(error.message); process.exitCode = 1; });

