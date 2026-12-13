import { expect, test } from '@playwright/test';
import { SERVICE_GROUPS, SERVICES_META } from '../../src/content/services.mjs';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('omar.analyticsConsent', 'declined'));
  await page.route('**/api/contact', route => route.fulfill({ json: { available: false } }));
  await page.emulateMedia({ reducedMotion: 'reduce' });
});

test('services navigation resolves fragments on lazy load, reload and browser history', async ({ page }) => {
  await page.goto('/work/posting-asst/');
  await page.getByRole('navigation', { name: 'Related services' }).getByText('AI product design').click();
  await expect(page).toHaveURL(/\/services\/#ai-product-design$/);
  await expect(page.locator('#ai-product-design')).toBeFocused();
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href', SERVICES_META.url);
  await expect(page).toHaveTitle(SERVICES_META.title);
  await page.reload();
  await expect(page.locator('#ai-product-design')).toBeInViewport();
  await page.locator('.services-intro nav').getByText('Design leadership').click();
  await expect(page.locator('#leadership')).toBeInViewport();
  await expect.poll(() => page.locator('#leadership .services-label').evaluate(element => element.getBoundingClientRect().top)).toBeGreaterThanOrEqual(64);
  await page.goBack();
  await expect(page.locator('#ai-product-design')).toBeFocused();
  await page.goForward();
  await expect(page.locator('#leadership')).toBeInViewport();
  await page.getByRole('banner').getByText('Discuss a project').click();
  await expect(page.locator('#inquiry')).toBeInViewport();
  await page.getByRole('banner').getByText('Services', { exact: true }).click();
  await expect(page.locator('h1')).toBeInViewport();
  await page.locator('.services-example').first().click();
  await expect(page).toHaveURL(/\/work\/posting-asst\/$/);
});

test('mobile project links and keyboard fallback work without verification', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Open navigation menu' }).click();
  await page.getByRole('banner').getByText('Discuss a project').click();
  await expect(page.locator('#inquiry')).toBeFocused();
  await expect(page.locator('#inquiry form')).toHaveCount(0);
  const button = page.getByRole('button', { name: 'Discuss UX audits' });
  await button.focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#inquiry')).toBeFocused();
  await expect(page.locator('#inquiry a[href^="mailto:"]')).toHaveAttribute('href', /subject=.*UX%20audits/);
  await expect(page.locator('#inquiry a[href^="https://koalendar.com"]')).toBeVisible();
});

for (const theme of ['light', 'dark']) {
  test(`services fit mobile, tablet and desktop in ${theme} mode`, async ({ page }, testInfo) => {
    await page.addInitScript(value => localStorage.setItem('omar.theme', value), theme);
    await page.goto('/services/');
    await expect(page.locator('.services-example')).toHaveCount(SERVICE_GROUPS.length);
    await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
    for (const width of [320, 390, 820, 901, 1054, 1440]) {
      await page.setViewportSize({ width, height: 850 });
      await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
      await expect(page.locator('.services-intro nav a').first()).toBeVisible();
      if ([390, 820, 1440].includes(width)) await page.screenshot({ path: testInfo.outputPath(`${theme}-${width}.png`), fullPage: true });
    }
    await page.emulateMedia({ forcedColors: 'active' });
    const question = page.getByRole('button', { name: 'Where do you work?' });
    await question.focus();
    await page.keyboard.press('Space');
    await expect(question).toHaveAttribute('aria-expanded', 'true');
    await expect(page.getByText(/Torrington, Connecticut/)).toBeVisible();
  });
}

test('consulting answers reach services without a model and fragment visits respect consent', async ({ page }) => {
  let modelRequests = 0;
  await page.route('**/api/ask', route => { modelRequests++; return route.abort(); });
  await page.goto('/ask#consulting-audit');
  const link = page.getByRole('link', { name: 'Explore consulting services' });
  await expect(link).toBeVisible();
  expect(modelRequests).toBe(0);
  await page.evaluate(() => {
    window.events = [];
    window.gtag = (command, name, data) => {
      if (command === 'event') window.events.push([name, data]);
    };
    window.__omarGaReady = true;
  });
  await link.click();
  await expect(page.locator('.services h1')).toBeVisible();
  await page.locator('.services-intro nav a').first().click();
  expect(await page.evaluate(() => window.events)).toEqual([]);
});

test('consented Services tracks only one page view across category changes', async ({ page }) => {
  await page.addInitScript(() => {
    window.__omarAnalyticsConsent = 'accepted';
    window.__omarGaReady = true;
    window.events = [];
    window.gtag = (command, name, data) => {
      if (command === 'event') window.events.push([name, data]);
    };
  });
  await page.goto('/services/');
  await page.locator('.services-intro nav a').first().click();
  await page.locator('.services-intro nav a').last().click();
  const events = await page.evaluate(() => window.events);
  expect(events.filter(([event]) => event === 'page_view')).toEqual([
    ['page_view', expect.objectContaining({ page_type: 'services', page_location: SERVICES_META.url })],
  ]);
  expect(events.filter(([event]) => event === 'service_category_clicked')).toHaveLength(2);
});
