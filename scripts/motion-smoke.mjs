import assert from 'node:assert/strict';

// Reusable local smoke check. Provide Playwright's module path if using npm exec.
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
const page = await context.newPage();
page.setDefaultTimeout(10000);
const errors = [];
page.on('pageerror', error => { errors.push(error.message); console.error(error.stack); });
const base = process.env.MOTION_BASE_URL || 'http://localhost:5173';
const stage = Number(process.env.MOTION_STAGE || 5);
try {
  await page.goto(base);
  await page.locator('.fh-product').first().waitFor();
  await page.waitForTimeout(1200);
  assert.match(await page.locator('h1').innerText(), /Shop groceries\s+in Zindiro\./);
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'No mobile horizontal overflow');
  assert.ok(await page.locator('.fc-mobile-nav').evaluate(node => Math.abs(node.getBoundingClientRect().bottom - innerHeight) < 2), 'Mobile navigation stays at the viewport bottom');
  await page.mouse.wheel(0, 1100);
  await page.waitForFunction(() => window.scrollY > 100, null, { timeout: 3000 });
  await page.waitForTimeout(300);
  assert.ok(await page.locator('.motion-progress > span').evaluate(node => getComputedStyle(node).transform !== 'matrix(0, 0, 0, 1, 0, 0)'), 'Progress updates');
  await page.getByRole('button', { name: 'Search the catalog', exact: true }).click();
  await page.locator('#fc-catalog-search').fill('milk');
  assert.ok(await page.locator('#fc-catalog-search').evaluate(node => node === document.activeElement));
  await page.locator('#fc-catalog-search').press('Escape');
  await page.getByRole('button', { name: /^Open basket with/ }).first().click();
  await page.getByRole('dialog', { name: 'Shopping basket' }).waitFor();
  await page.getByRole('button', { name: 'Close basket', exact: true }).click();
  console.log('Homepage, search, and basket passed.');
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
    if (await page.getByRole('button', { name: 'Refine catalog filters' }).isVisible()) {
      await page.getByRole('button', { name: 'Refine catalog filters' }).click();
    }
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
    const detailUrl = await page.getByRole('link', { name: 'Full product details' }).getAttribute('href');
    await page.getByRole('link', { name: 'Full product details' }).click();
    await page.getByRole('button', { name: 'Add to basket', exact: true }).waitFor();
    const productName = await page.locator('h1').innerText();
    await page.goto(`${base}${detailUrl}/`);
    await page.waitForFunction(name => document.title === `${name} | Boutique La Différence`, productName);
    assert.equal(await page.locator('meta[name=robots]').getAttribute('content'), 'index,follow', 'Trailing slash keeps valid product metadata');
    // Router warnings are expected for malformed encoding; the app must remain usable.
    // Vite rejects a raw percent URL before serving the app. Exercise the same
    // malformed pathname through client navigation to check the router/metadata.
    await page.evaluate(() => {
      history.pushState(null, '', '/products/%');
      dispatchEvent(new PopStateEvent('popstate'));
    });
    await page.getByRole('heading', { name: 'We couldn’t find that product.' }).waitFor();
    await page.waitForFunction(() => document.title === 'Product Not Found | Boutique La Différence');
    await page.goto(`${base}/products`);
    await page.locator('[data-product-card]').first().waitFor();
    console.log('Catalog views and product routes passed.');
  }
  if (stage >= 4) {
    await page.locator('[data-product-card] button[aria-label^="Add "]').first().click();
    await page.waitForTimeout(900);
    assert.equal(await page.locator('[data-basket-count-value]').innerText(), '1');
    assert.equal(await page.locator('.basket-flight-image').count(), 0, 'Flights clean up');
    await page.getByRole('button', { name: /^Open basket with/ }).first().click();
    // Trial click checks visibility and hit testing without clearing the basket.
    await page.getByRole('dialog', { name: 'Shopping basket' }).getByRole('button', { name: 'Clear basket', exact: true }).click({ trial: true });
    await page.getByRole('link', { name: 'Continue to checkout', exact: true }).click();
    await page.getByRole('heading', { name: 'Review your basket.' }).waitFor();
    const checkout = page.locator('form.checkout-layout');
    await checkout.getByRole('textbox', { name: 'Name', exact: true }).fill('Motion smoke');
    await page.setViewportSize({ width: 390, height: 500 });
    assert.equal(await checkout.getByRole('textbox', { name: 'Name', exact: true }).inputValue(), 'Motion smoke', 'Input works with shortened keyboard viewport');
    await page.setViewportSize({ width: 390, height: 844 });
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'Checkout has no mobile overflow');
    await checkout.getByRole('textbox', { name: 'Phone number' }).fill('+250 700 000 000');
    await checkout.getByRole('radio', { name: 'MTN MoMo', exact: true }).check();
    await checkout.getByRole('radio', { name: /^Local delivery/ }).check();
    await checkout.getByLabel('Delivery area').selectOption('kimironko');
    await checkout.getByLabel('Address or nearby landmark').fill('Smoke test landmark');
    await page.screenshot({ path: '/tmp/melal-checkout-mobile.png', fullPage: true });
    await checkout.getByRole('button', { name: /^Increase / }).first().click();
    await checkout.getByRole('button', { name: /^Decrease / }).first().click();
    await page.evaluate(() => { window.open = () => null; });
    await page.getByRole('button', { name: 'Send order request', exact: true }).click();
    await page.getByRole('alert').filter({ hasText: 'Your browser blocked WhatsApp' }).waitFor();
    assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('bld-cart'))[0].qty), 1, 'Blocked popup preserves basket');
    // Simulate a successful handoff without opening WhatsApp or contacting anyone.
    await page.evaluate(() => { window.open = () => ({ close() {}, location: { replace(url) { window.__handoffUrl = url; } } }); });
    await page.getByRole('button', { name: 'Send order request', exact: true }).click();
    await page.getByRole('heading', { name: 'Your message is ready.' }).waitFor();
    assert.ok(await page.evaluate(() => window.__handoffUrl.startsWith('https://wa.me/')), 'Handoff URL preserved');
    const message = await page.evaluate(() => new URL(window.__handoffUrl).searchParams.get('text'));
    assert.match(message, /Contact number: \+250 700 000 000/);
    assert.match(message, /Smoke test landmark/);
    assert.match(message, /No payment is processed on the website/);
    assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('bld-cart')).length), 0);
    assert.ok(await page.evaluate(() => !localStorage.getItem('bld-order-history-v1').includes('+250 700 000 000')), 'Phone number is not stored in history');
    await page.goto(`${base}/orders`);
    await page.getByRole('button', { name: 'Add again', exact: true }).waitFor();
    await page.getByText('View order details', { exact: true }).click();
    await page.getByRole('button', { name: 'Add again', exact: true }).click();
    await page.getByRole('dialog', { name: 'Shopping basket' }).waitFor();
    await page.getByRole('button', { name: 'Close basket', exact: true }).click();
    await page.setViewportSize({ width: 1280, height: 900 });
    for (const theme of ['light', 'dark', 'system']) {
      await page.getByRole('button', { name: /^Current theme:/ }).click();
      await page.waitForTimeout(950);
      assert.equal(await page.evaluate(() => localStorage.getItem('bld-theme')), theme);
    }
    await page.reload();
    await page.getByRole('button', { name: /^Open basket with 1 item/ }).first().waitFor();
    assert.equal(await page.evaluate(() => localStorage.getItem('bld-theme')), 'system');
    await page.setViewportSize({ width: 390, height: 844 });
    console.log('Checkout, history, and themes passed.');
  }
  await page.screenshot({ path: '/tmp/melal-motion-mobile.png' });
  assert.deepEqual(errors, [], 'No browser runtime errors');
  console.log(JSON.stringify({ viewport: '390x844', stage, passed: true, errors }));
} catch (error) {
  await page.screenshot({ path: '/tmp/melal-motion-failure.png', fullPage: true }).catch(() => {});
  console.error(JSON.stringify(await page.evaluate(() => ({
    url: location.href,
    viewport: { width: innerWidth, height: innerHeight },
    headerControls: [...document.querySelectorAll('.fc-icon-button, .fc-mobile-nav')].map(node => ({
      label: node.getAttribute('aria-label'),
      rect: node.getBoundingClientRect().toJSON()
    }))
  })).catch(() => ({}))));
  throw error;
} finally {
  await browser.close();
}
