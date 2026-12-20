import { expect, test } from '@playwright/test';
import { PORTRAIT_TITLES } from '../../src/content/static-page-copy.mjs';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    sessionStorage.setItem('omar.loader-seen', 'true');
    localStorage.setItem('omar.analyticsConsent', 'declined');
  });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
});

test('the portrait cycles through all seven titles and remembers the last one across reloads', async ({ page }) => {
  const portrait = page.getByRole('button', { name: 'Show hero highlights' });
  const card = page.locator('.hero-name-card');
  const title = card.locator('.hero-name-title');
  await portrait.focus();
  await expect(card).toHaveCSS('opacity', '1');
  await expect(card).toHaveCSS('font-family', /^Geist,/);
  await expect(title).toHaveCSS('font-family', /Geist Mono/);
  await expect(title.locator('.hero-title-letter')).toHaveCount(0);
  const first = await title.textContent();
  const seen = new Set([first]);
  for (let i = 1; i < 7; i++) {
    await portrait.press(i % 2 ? 'Enter' : 'Space');
    seen.add(await title.textContent());
  }
  expect(seen).toEqual(new Set(PORTRAIT_TITLES));
  await portrait.press('Escape');
  await expect(card).toHaveCSS('opacity', '0');
  await portrait.hover();
  await expect(title).toHaveText(first);
  await page.reload();
  await portrait.focus();
  await expect(title).not.toHaveText(first);
});

test('letters exit and enter on a timer and on click, stopping when the portrait closes', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  const portrait = page.getByRole('button', { name: 'Show hero highlights' });
  const title = page.locator('.hero-name-title');
  await title.evaluate(element => {
    element.addEventListener('animationstart', event => {
      if (event.animationName === 'letterExit') element.dataset.sawExit = 'true';
    });
  });
  await portrait.hover();
  const first = await title.textContent();
  await expect(title.locator('.hero-title-letter').first()).toHaveCSS('animation-name', 'letterEnter');
  await expect(title).toHaveAttribute('data-saw-exit', 'true', { timeout: 6000 });
  await expect(title).not.toHaveText(first);
  const second = await title.textContent();
  await portrait.click();
  await expect(title).not.toHaveText(second, { timeout: 2000 });
  await page.mouse.move(0, 0);
  await expect(title.locator('.hero-title-letter')).toHaveCount(0);
  await expect(portrait).toHaveAttribute('aria-pressed', 'false');
});

test.describe('touch portrait', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });

  test('taps advance the title without moving the card and tapping outside closes it', async ({ page }) => {
    const portrait = page.getByRole('button', { name: 'Show hero highlights' });
    const card = page.locator('.hero-name-card');
    const title = card.locator('.hero-name-title');
    await portrait.tap();
    await expect(card).toHaveCSS('opacity', '1');
    await page.evaluate(() => document.fonts.ready);
    // Measure placement within the portrait independently of viewport scrolling.
    const measure = () => card.evaluate(element => {
      const { offsetLeft, offsetTop, offsetWidth, offsetHeight } = element;
      return [offsetLeft, offsetTop, offsetWidth, offsetHeight];
    });
    const box = await measure();
    expect((await card.boundingBox()).x).toBeGreaterThanOrEqual(0);
    for (let i = 0; i < PORTRAIT_TITLES.length; i++) {
      const current = await title.textContent();
      await portrait.tap();
      await expect(title).not.toHaveText(current);
      expect(await measure()).toEqual(box);
    }
    await page.touchscreen.tap(2, 2);
    await expect(card).toHaveCSS('opacity', '0');
  });
});
