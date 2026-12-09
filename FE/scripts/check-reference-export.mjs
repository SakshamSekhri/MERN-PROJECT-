import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';

const origin = process.argv[2] || 'http://127.0.0.1:5173';
const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32"><rect width="32" height="32" fill="#ff2e88"/></svg>';
const browser = await chromium.launch({ executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', headless: true });

async function convertedPage() {
  const context = await browser.newContext({ acceptDownloads: true });
  const page = await context.newPage();
  await page.addInitScript(() => ['reference-upload', 'reference-settings'].forEach(id => localStorage.setItem('pixelverse-tour-v1:' + id, 'done')));
  await page.goto(`${origin}/image.html`);
  await page.locator('#ref-file').setInputFiles({ name: 'sample.svg', mimeType: 'image/svg+xml', buffer: Buffer.from(svg) });
  await page.waitForFunction(() => document.querySelector('#ref-source')?.naturalWidth > 0);
  await page.locator('#btn-ref-convert').click();
  await page.waitForFunction(() => !document.querySelector('#btn-ref-use')?.disabled);
  return { context, page };
}

try {
  for (const [format, extension, signature] of [
    ['png', 'png', '\x89PNG'], ['webp', 'webp', 'RIFF'], ['jpeg', 'jpg', '\xff\xd8'],
    ['bmp', 'bmp', 'BM'], ['svg', 'svg', '<svg'], ['pdf', 'pdf', '%PDF'],
  ]) {
    const { context, page } = await convertedPage();
    try {
      await page.getByLabel('Pixel art download format').selectOption(format);
      const [download] = await Promise.all([page.waitForEvent('download', { timeout: 10_000 }), page.getByRole('button', { name: /Download pixel art/ }).click()]);
      assert.equal(download.suggestedFilename(), `sample-pixel-art.${extension}`);
      const stream = await download.createReadStream();
      const chunks = [];
      for await (const chunk of stream) chunks.push(chunk);
      const file = Buffer.concat(chunks);
      assert.equal(file.subarray(0, signature.length).toString('latin1'), signature);
      assert.ok(file.length > 100);
      if (format === 'pdf') {
        await page.locator('#ref-size').selectOption('64');
        assert.equal(await page.getByRole('button', { name: /Download pixel art/ }).isDisabled(), true);
        await page.locator('#btn-ref-convert').click();
        assert.equal(await page.getByRole('button', { name: /Download pixel art/ }).isEnabled(), true);
      }
      console.log(`PASS: ${format} download (${file.length} bytes)`);
    } finally {
      await context.close();
    }
  }
  console.log('PASS: changed settings require reconversion.');
} finally {
  await browser.close();
}
