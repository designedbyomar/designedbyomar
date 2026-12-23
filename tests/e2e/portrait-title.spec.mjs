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

test('the production homepage ignores portrait preview links', async ({ page }) => {
  await page.goto('/?hero=cinema');
  const portrait = page.getByRole('button', { name: 'Show hero highlights' });
  await expect(portrait).toBeVisible();
  await expect(portrait.locator('[data-hero-portrait]')).toBeVisible();
  await expect(page.getByRole('group', { name: 'Compare hero portraits' })).toHaveCount(0);
  await expect(page.locator('.study-art')).toHaveCount(0);
});

test('the name card matches the dark highlights and keeps its white light-mode surface', async ({ page }) => {
  const portrait = page.getByRole('button', { name: 'Show hero highlights' });
  const name = page.locator('.hero-name-card');
  const metric = page.locator('.hero-stat-card:not(.hero-name-card)').first();
  const surface = card => card.evaluate(element => {
    const { backgroundColor, border, borderRadius, boxShadow, backdropFilter, padding, gap } = getComputedStyle(element);
    return { backgroundColor, border, borderRadius, boxShadow, backdropFilter, padding, gap };
  });
  for (const width of [1440, 820, 390]) {
    await page.setViewportSize({ width, height: 900 });
    await portrait.focus();
    await expect(name).toHaveCSS('opacity', '1');
    expect(await surface(name)).toEqual(await surface(metric));
    await expect(name).toHaveCSS('color', await metric.locator('.hero-stat-value').evaluate(el => getComputedStyle(el).color));
    await expect(name.locator('.hero-name-title')).toHaveCSS('color', await metric.locator('.hero-stat-label').evaluate(el => getComputedStyle(el).color));
  }
  await page.getByRole('button', { name: 'Switch to light mode' }).click();
  await portrait.focus();
  await expect(name).toHaveCSS('background-color', 'rgb(255, 255, 255)');
  await expect(name).toHaveCSS('backdrop-filter', 'none');
  const lightMetric = await surface(metric);
  expect(await surface(name)).toEqual({ ...lightMetric, backgroundColor: 'rgb(255, 255, 255)', backdropFilter: 'none' });
  await page.getByRole('button', { name: 'Switch to dark mode' }).click();
  await portrait.focus();
  expect(await surface(name)).toEqual(await surface(metric));
});

test('the decorative alien gives the name room and stays still with reduced motion', async ({ page }) => {
  const portrait = page.getByRole('button', { name: 'Show hero highlights' });
  const alien = portrait.locator('.hero-name-alien');
  await portrait.focus();
  await expect(alien).toHaveAttribute('aria-hidden', 'true');
  await expect(alien).toHaveCSS('animation-name', 'none');
  for (const width of [320, 375, 390, 820, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await expect(alien).toBeVisible({ visible: width !== 320 });
    const row = portrait.locator('.hero-name-row');
    expect(await row.evaluate(el => el.scrollWidth <= el.clientWidth &&
      el.offsetHeight <= Math.ceil(parseFloat(getComputedStyle(el).lineHeight)))).toBe(true);
  }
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

test('letters cycle on a timer and on click with one alien hop per title', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  const portrait = page.getByRole('button', { name: 'Show hero highlights' });
  const title = page.locator('.hero-name-title');
  await portrait.evaluate(element => {
    element.addEventListener('animationstart', event => {
      if (event.animationName === 'letterExit') element.dataset.sawExit = 'true';
      if (event.animationName === 'portrait-alien-hop') {
        element.dataset.hops = String(Number(element.dataset.hops || 0) + 1);
      }
    });
  });
  await portrait.hover();
  const first = await title.textContent();
  await expect(title.locator('.hero-title-letter').first()).toHaveCSS('animation-name', 'letterEnter');
  await expect(portrait).toHaveAttribute('data-hops', '1');
  await expect(portrait).toHaveAttribute('data-saw-exit', 'true', { timeout: 6000 });
  await expect(title).not.toHaveText(first);
  await expect(portrait).toHaveAttribute('data-hops', '2');
  const second = await title.textContent();
  await portrait.click();
  await expect(title).not.toHaveText(second, { timeout: 2000 });
  await expect(portrait).toHaveAttribute('data-hops', '3');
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
