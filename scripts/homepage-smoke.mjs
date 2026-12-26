const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
import assert from 'node:assert/strict';
const browser=await chromium.launch({channel:'chrome',headless:true});
const page=await browser.newPage({viewport:{width:1366,height:768},reducedMotion:'reduce'});
await page.goto('http://127.0.0.1:5173');await page.locator('.fh-product').first().waitFor();
await page.screenshot({path:'/tmp/home-desktop.png',fullPage:true});
await page.getByText('Groceries',{exact:true}).click();await page.locator('.shop-dropdown a').first().click();assert.ok(page.url().includes('category='));
await page.goto('http://127.0.0.1:5173');await page.getByRole('button',{name:'Next slide',exact:true}).click();assert.ok(await page.getByRole('link',{name:'Shop Groceries',exact:true}).isVisible());
await page.setViewportSize({width:390,height:844});await page.goto('http://127.0.0.1:5173');await page.locator('.fh-product').first().waitFor();await page.screenshot({path:'/tmp/home-mobile.png',fullPage:true});
for(const width of [320,390,768,1024,1366]){await page.setViewportSize({width,height:844});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`Overflow ${width}`)}
console.log('PASS desktop dropdown, carousel controls, responsive widths 320/390/768/1024/1366');await browser.close();
