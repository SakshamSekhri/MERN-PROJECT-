import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';

const origin = process.argv[2] || 'http://127.0.0.1:5173';
const browser = await chromium.launch({ executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  await page.addInitScript(() => ['canvas-basics', 'canvas-explore', 'studio'].forEach(id => localStorage.setItem('pixelverse-tour-v1:' + id, 'done')));
  await page.goto(`${origin}/blank.html`);
  await page.locator('#paint-canvas').waitFor();
  await page.evaluate(async () => {
    const { openMotionLab } = await import('/react/MotionLab.jsx');
    const grid = Array.from({ length: 32 }, () => Array(32).fill(null));
    for (let y = 13; y < 19; y++) for (let x = 13; x < 19; x++) grid[y][x] = '#ff2e88';
    openMotionLab(grid, () => {});
  });
  await page.getByRole('dialog', { name: 'Motion Lab' }).waitFor();
  await page.getByRole('button', { name: /Pose 2/ }).click();
  await page.getByRole('button', { name: 'Edit a pose' }).click();
  const box = await page.locator('.ml-stage canvas').boundingBox();
  const x = box.x + box.width / 2, y = box.y + box.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 80, y, { steps: 5 });
  const horizontal = [await page.getByLabel('Move X').inputValue(), await page.getByLabel('Move Y').inputValue()];
  await page.mouse.move(x + 80, y + 80, { steps: 5 });
  const corner = [await page.getByLabel('Move X').inputValue(), await page.getByLabel('Move Y').inputValue()];
  await page.mouse.up();
  await page.waitForFunction(() => document.querySelectorAll('.ml-timeline button').length > 2);
  const poses = await page.locator('.ml-timeline button').count();
  assert.ok(Number(horizontal[0]) > 0 && Number(horizontal[1]) === 0);
  assert.ok(Number(corner[0]) > 0 && Number(corner[1]) > 0);
  console.log(`PASS: pose moved horizontally, turned downward, and kept ${poses} editable route poses.`);
} finally {
  await browser.close();
}
