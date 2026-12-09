import { chromium } from 'playwright-core';

const origin = process.argv[2] || process.env.PIXELVERSE_SMOKE_ORIGIN || 'http://127.0.0.1:5181';
const browser = await chromium.launch({
  executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  headless: true,
});

const checks = [
  ['index.html', '#pv'],
  ['blank.html', '#view-editor'],
  ['image.html', '#view-reference'],
  ['gallery.html', '#gallery-view'],
  ['town-square.html', '#town-feed'],
  ['challenges.html', '#challenge-view'],
  ['guides.html', '.guides-video video'],
  ['changelog.html', '.changelog-timeline'],
  ['contact.html', '#contact-form'],
  ['google-bridge.html', '#google-bridge-status'],
];

let failed = false;
for (const [route, selector] of checks) {
  const page = await browser.newPage();
  // Exercise normal controls independently of the first-visit guided tour.
  await page.addInitScript(() => ['canvas-basics','canvas-explore','studio','reference-upload','reference-settings','image-editor','image-explore'].forEach(id => localStorage.setItem('pixelverse-tour-v1:' + id, 'done')));
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const response = await page.goto(`${origin}/${route}`, { waitUntil: 'domcontentloaded' });
  try {
    await page.locator(selector).first().waitFor({ timeout: 8000 });
    if (route === 'index.html') await page.locator('#logoSprite svg').waitFor({ timeout: 8000 });
    if (route === 'blank.html') {
      await page.locator('#palette > *').first().waitFor({ timeout: 8000 });
      const skip = page.locator('.pv-tour-card button').filter({ hasText: 'Skip' });
      if (await skip.isVisible()) await skip.click();
      const before = await page.locator('#stat-filled').textContent();
      await page.locator('#paint-canvas').click({ position: { x: 200, y: 200 } });
      await page.waitForTimeout(100);
      const after = await page.locator('#stat-filled').textContent();
      if (before === after) errors.push('Canvas click did not paint a pixel');
      await page.locator('#btn-save').click();
      await page.locator('#save-modal').waitFor({ timeout: 3000 });
      await page.locator('#save-modal-close').click();
      await page.locator('#btn-studio').click();
      await page.locator('#view-studio.is-active').waitFor({ timeout: 5000 });
    }
    if (route === 'guides.html') {
      const source = await page.locator('.guides-video source').getAttribute('src');
      if (!source.includes('pixelverse-tour-ava-motion.mp4')) errors.push(`Full tour not selected (${source})`);
    }
    if (route === 'index.html' || route === 'guides.html') {
      const media = await page.locator('video[data-pixelverse-tour]').first().evaluate(video => new Promise((resolve, reject) => {
        const timer = setTimeout(() => reject(new Error('Tutorial metadata timed out')), 15000);
        video.addEventListener('loadedmetadata', () => { clearTimeout(timer); resolve({ duration: video.duration, width: video.videoWidth }); }, { once: true });
        video.addEventListener('error', () => { clearTimeout(timer); reject(new Error('Tutorial video failed to load')); }, { once: true });
        video.load();
      }));
      if (media.width !== 1280 || media.duration < 120) errors.push(`Unexpected tutorial video metadata: ${JSON.stringify(media)}`);
    }
    if (['town-square.html', 'challenges.html', 'changelog.html'].includes(route)
      && page.url().endsWith('/gallery.html')) errors.push('Evaluation 3 route redirected');
    if (route === 'contact.html') await page.locator('#contact-submit').waitFor({ timeout: 8000 });
  } catch (error) { errors.push(error.message); }
  await page.waitForTimeout(500);
  if (response?.status() !== 200) errors.push(`HTTP ${response?.status()}`);
  if (errors.length) failed = true;
  console.log(`${route}: ${errors.length ? 'FAIL ' + errors.join(' | ') : 'OK'}`);
  if (errors.length) console.log('  state:', page.url(), await page.locator('html').getAttribute('class'));
  await page.close();
}
await browser.close();
if (failed) process.exitCode = 1;
