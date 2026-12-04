import assert from 'node:assert/strict';

// Reusable local smoke check. Provide Playwright's module path if using npm exec.
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
const page = await context.newPage();
const errors = [];
page.on('pageerror', error => { errors.push(error.message); console.error(error.stack); });
const base = process.env.MOTION_BASE_URL || 'http://localhost:5173';
const stage = Number(process.env.MOTION_STAGE || 5);
try {
  await page.goto(base);
  await page.locator('.fh-product').first().waitFor();
  await page.waitForTimeout(1200);
  assert.equal(await page.locator('h1').innerText(), 'Everyday.\nBut better.');
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'No mobile horizontal overflow');
  await page.mouse.wheel(0, 1100);
  await page.waitForFunction(() => window.scrollY > 100, null, { timeout: 3000 });
  await page.waitForTimeout(300);
  assert.ok(await page.locator('.motion-progress > span').evaluate(node => getComputedStyle(node).transform !== 'matrix(0, 0, 0, 1, 0, 0)'), 'Progress updates');
  await page.getByRole('button', { name: 'Search the catalog', exact: true }).click();
  await page.locator('#fc-catalog-search').fill('milk');
  assert.ok(await page.locator('#fc-catalog-search').evaluate(node => node === document.activeElement));
  await page.locator('#fc-catalog-search').press('Escape');
  await page.getByRole('button', { name: /^Open basket with/ }).click();
  await page.getByRole('dialog', { name: 'Shopping basket' }).waitFor();
  await page.getByRole('button', { name: 'Close cart', exact: true }).click();
  if (stage >= 2) {
    assert.ok(await page.locator('h1 .motion-word').count() > 0, 'Headlines split on capable devices');
    assert.equal(await page.locator('.pin-spacer').count(), 0, 'Tall mobile hero never pins');
  }
  if (stage >= 3) {
    assert.equal(await page.locator('canvas').count(), 0, 'No per-image canvas work');
    await page.goto(`${base}/products`);
    await page.locator('[data-product-card]').first().waitFor();
    assert.equal(await page.locator('[data-product-card]').count(), 24, 'Initial catalog stays progressive');
    await page.locator('.catalog-tools input[type=search]').fill('milk');
    await page.waitForTimeout(700);
    assert.ok(await page.locator('[data-product-card]').count() > 0, 'Search returns products');
    assert.ok(await page.locator('[data-product-card]').count() < 24, 'Search filters the whole catalog');
    await page.getByRole('button', { name: 'Clear search', exact: true }).click();
    await page.waitForTimeout(700);
    await page.getByRole('button', { name: 'Refine catalog filters' }).click();
    await page.locator('#product-filter-panel .catalog-category-chip').first().click();
    assert.equal(await page.locator('#product-filter-panel .catalog-category-chip[aria-pressed=true]').count(), 1);
    await page.getByRole('button', { name: 'Clear every filter', exact: true }).click();
    await page.getByRole('button', { name: 'Close catalog filters' }).click();
    for (const view of ['List', 'Icon', 'Detailed list', 'Big icon']) {
      await page.getByRole('radio', { name: view, exact: true }).click();
      await page.waitForTimeout(850);
      assert.equal(await page.getByRole('radio', { name: view, exact: true }).getAttribute('aria-checked'), 'true');
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `No overflow in ${view}`);
    }
    await page.getByRole('button', { name: 'Show 24 more', exact: true }).click();
    assert.equal(await page.locator('[data-product-card]').count(), 48);
    await page.locator('[data-product-card] button[aria-label^="View "]').first().click();
    await page.getByRole('button', { name: 'Close product details' }).click();
  }
  if (stage >= 4) {
    await page.locator('[data-product-card] button[aria-label^="Add "]').first().click();
    await page.waitForTimeout(900);
    assert.equal(await page.locator('[data-basket-count-value]').innerText(), '1');
    assert.equal(await page.locator('.basket-flight-image').count(), 0, 'Flights clean up');
    await page.getByRole('button', { name: /^Open basket with/ }).click();
    const cart = page.getByRole('dialog', { name: 'Shopping basket' });
    await cart.locator('input[type=text]').fill('Motion smoke');
    await page.setViewportSize({ width: 390, height: 500 });
    assert.equal(await cart.locator('input[type=text]').inputValue(), 'Motion smoke', 'Input works with shortened keyboard viewport');
    await page.setViewportSize({ width: 390, height: 844 });
    await cart.getByRole('button', { name: /^Increase / }).first().click();
    await cart.getByRole('button', { name: /^Decrease / }).first().click();
    await page.getByRole('button', { name: 'Review checkout', exact: true }).click();
    await page.evaluate(() => { window.open = () => null; });
    await page.getByRole('button', { name: 'Save & open WhatsApp', exact: true }).click();
    await page.getByRole('alert').filter({ hasText: 'WhatsApp was blocked' }).waitFor();
    assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('bld-cart'))[0].qty), 1, 'Blocked popup preserves basket');
    // Simulate a successful handoff without opening WhatsApp or contacting anyone.
    await page.evaluate(() => { window.open = () => ({ close() {}, location: { replace(url) { window.__handoffUrl = url; } } }); });
    await page.getByRole('button', { name: 'Save & open WhatsApp', exact: true }).click();
    await page.waitForTimeout(900);
    assert.ok(await page.evaluate(() => window.__handoffUrl.startsWith('https://wa.me/')), 'Handoff URL preserved');
    assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('bld-cart')).length), 0);
    await page.goto(`${base}/orders`);
    await page.getByRole('button', { name: 'Add again', exact: true }).waitFor();
    await page.getByText('View order details', { exact: true }).click();
    await page.getByRole('button', { name: 'Add again', exact: true }).click();
    await page.getByRole('dialog', { name: 'Shopping basket' }).waitFor();
    await page.getByRole('button', { name: 'Close cart', exact: true }).click();
    for (const theme of ['light', 'dark', 'system']) {
      await page.getByRole('button', { name: /^Current theme:/ }).click();
      await page.waitForTimeout(950);
      assert.equal(await page.evaluate(() => localStorage.getItem('bld-theme')), theme);
    }
    await page.reload();
    await page.getByRole('button', { name: /^Open basket with 1 item/ }).waitFor();
    assert.equal(await page.evaluate(() => localStorage.getItem('bld-theme')), 'system');
  }
  await page.screenshot({ path: '/tmp/melal-motion-mobile.png' });
  assert.deepEqual(errors, [], 'No browser runtime errors');
  console.log(JSON.stringify({ viewport: '390x844', stage, passed: true, errors }));
} finally {
  await browser.close();
}
