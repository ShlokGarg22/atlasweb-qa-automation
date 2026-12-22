const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('@playwright/test');

const target = process.env.ATLAS_BASE_URL || 'https://atlaswebapp.paradoxailab.com/';
const directory = path.resolve(__dirname, '..', 'diagnostics', 'demo');
fs.mkdirSync(directory, { recursive: true });

async function record(name, args) {
  const browser = await chromium.launch({ headless: true, ...(process.env.ATLAS_CHROME_CHANNEL ? { channel: process.env.ATLAS_CHROME_CHANNEL } : {}), args });
  try {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, recordVideo: { dir: directory, size: { width: 768, height: 480 } }, serviceWorkers: 'block' });
    const page = await context.newPage();
    await page.goto(target, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await page.waitForTimeout(6000);
    const video = page.video();
    await context.close();
    await video.saveAs(path.join(directory, `${name}.webm`));
  } finally {
    await browser.close();
  }
}

async function main() {
  await record('normal-public', ['--use-angle=swiftshader', '--enable-unsafe-swiftshader']);
  await record('webgl-disabled', ['--disable-webgl']);
  console.log(`Recorded the public control and WebGL-disabled experiment in ${directory}`);
}

main().catch(error => { console.error(error.message); process.exitCode = 1; });
