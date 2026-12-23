import { expect, test } from '@playwright/test';
import { build } from 'vite';

test('the optimized hero preview renders each study and returns to the original portrait', async ({ page }) => {
  // Serve only the preview bundle from memory. Keep the production build and
  // media server intact for the rest of the suite.
  const result = await build({ mode: 'hero', logLevel: 'error', build: { write: false } });
  for (const file of result.output) {
    if (file.fileName !== 'index.html' && !/\.(js|css)$/.test(file.fileName)) continue;
    const path = file.fileName === 'index.html' ? '/' : '/' + file.fileName;
    const contentType = path === '/' ? 'text/html' : path.endsWith('.js') ? 'text/javascript' : 'text/css';
    await page.route(url => url.pathname === path, route => route.fulfill({
      contentType, body: file.type === 'chunk' ? file.code : Buffer.from(file.source),
    }));
  }
  await page.addInitScript(() => {
    sessionStorage.setItem('omar.loader-seen', 'true');
    localStorage.setItem('omar.analyticsConsent', 'declined');
    localStorage.setItem('omar.theme', 'dark');
  });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const videos = [];
  page.on('request', request => { if (request.resourceType() === 'media') videos.push(request.url()); });
  await page.goto('/?hero=cinema');
  const studies = page.getByRole('group', { name: 'Compare hero portraits' });
  const select = name => studies.getByRole('button', { name }).click();
  const art = page.locator('.study-art[data-ready]');
  await expect(art).toBeVisible();
  await expect(page.getByRole('button', { name: 'Pause portrait artwork' })).toHaveCount(0);
  await select('Sides');
  await page.getByRole('button', { name: 'DJ', exact: true }).click();
  await expect(page).toHaveURL(/hero=sides&scene=dj/);
  await expect(art).toBeVisible();
  await select('Shapes');
  const webgl = await page.evaluate(() => !!document.createElement('canvas').getContext('webgl2'));
  if (webgl) await expect(art).toBeVisible();
  else await expect(page.locator('[data-hero-portrait]')).toHaveCSS('opacity', '1');
  await select('Original');
  await expect(page.locator('.study-art')).toHaveCount(0);
  await expect(page.locator('[data-hero-portrait]')).toHaveCSS('opacity', '1');
  expect(videos).toEqual([]);
});
