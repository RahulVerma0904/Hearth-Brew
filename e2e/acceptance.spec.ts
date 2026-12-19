import { test, expect } from '@playwright/test';

test.describe('Hearth & Brew Restaurant Dine-In Acceptance Journeys', () => {
  test.beforeEach(async ({ request }) => {
    const res = await request.get('/api/health');
    expect(res.ok()).toBeTruthy();
  });

  test('1. Direct / & QR T5 guest journey: order Margherita + Flat White -> KDS ready -> UPI pay -> review', async ({
    browser,
  }) => {
    const guestCtx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const kdsCtx = await browser.newContext({ viewport: { width: 1280, height: 800 } });

    const guestPage = await guestCtx.newPage();
    const kdsPage = await kdsCtx.newPage();

    // Open KDS
    await kdsPage.goto('/kitchen');
    await expect(kdsPage.getByRole('heading', { name: 'Grill & Oven' })).toBeVisible();
    await expect(kdsPage.getByRole('heading', { name: 'Kitchen' })).toBeVisible();
    await expect(kdsPage.getByRole('heading', { name: 'Espresso & Bar' })).toBeVisible();

    // Guest opens Hearth & Brew homepage (/) and clicks Scan & Order -> /t/T5
    await guestPage.goto('/');
    await expect(guestPage.getByText("Your waiters can't be everywhere.").first()).toBeVisible();
    await guestPage.getByRole('link', { name: /Scan & Order/i }).click();
    await expect(guestPage).toHaveURL(/\/t\/T5/);
    await expect(guestPage.getByText('Hearth & Brew').first()).toBeVisible();
    await expect(guestPage.getByRole('heading', { name: 'Smoked Burrata Margherita' })).toBeVisible({ timeout: 10000 });

    // Order Smoked Burrata Margherita
    await guestPage.getByRole('heading', { name: 'Smoked Burrata Margherita' }).click();
    await guestPage.getByRole('button', { name: /Medium/i }).click();
    await guestPage.getByRole('button', { name: /Add to order/i }).click();

    // Order Single-Origin Flat White
    await guestPage.getByRole('heading', { name: 'Single-Origin Flat White' }).click();
    await guestPage.getByRole('button', { name: /Add to order/i }).click();

    // Open Cart and Send Order
    await guestPage.getByRole('button', { name: /View Cart/i }).click();
    await guestPage.getByRole('button', { name: /Send Order/i }).click();

    // Guest sees order tracking
    await expect(guestPage.getByText(/Your food is cooking|Received|Cooking/i).first()).toBeVisible({
      timeout: 10000,
    });

    // KDS sees T5 tickets and marks ready
    await expect(kdsPage.getByText(/T5/i).first()).toBeVisible({ timeout: 10000 });
    const readyButtons = kdsPage.getByRole('button', { name: /Mark Ready/i });
    const count = await readyButtons.count();
    for (let i = 0; i < count; i++) {
      await readyButtons.first().click();
    }

    // Guest sees Ready status
    await expect(guestPage.getByText(/Ready/i).first()).toBeVisible({ timeout: 10000 });

    // Pay at Table -> UPI -> PAID
    await guestPage.getByRole('button', { name: /Pay at Table/i }).click();
    await guestPage.getByPlaceholder('guest@example.com').fill('guest@hearthandbrew.in');
    await guestPage.getByRole('button', { name: /Pay ₹/i }).click();
    await expect(guestPage.getByText(/PAID/i).first()).toBeVisible({ timeout: 10000 });

    await guestCtx.close();
    await kdsCtx.close();
  });

  test('2. Help journey: Guest calls waiter on /t/T2 -> Staff floor map pulsing alert -> Waiter accepts & resolves', async ({
    browser,
  }) => {
    const guestCtx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const staffCtx = await browser.newContext({ viewport: { width: 1280, height: 800 } });

    const guestPage = await guestCtx.newPage();
    const staffPage = await staffCtx.newPage();

    await staffPage.goto('/staff/login');
    const pin3 = staffPage.getByRole('button', { name: '3', exact: true });
    await pin3.click();
    await pin3.click();
    await pin3.click();
    await pin3.click();
    await expect(staffPage).toHaveURL(/\/staff/);

    await guestPage.goto('/t/T2');
    await guestPage.getByRole('button', { name: /Call Waiter/i }).click();
    await guestPage.getByRole('button', { name: /Water/i }).click();
    await guestPage.locator('form button[type="submit"]').click();

    await expect(staffPage.getByText(/T2/i).first()).toBeVisible({ timeout: 10000 });
    await staffPage.getByRole('button', { name: /I'll take it/i }).first().click();

    await expect(guestPage.getByText(/Waiter is on the way/i)).toBeVisible({ timeout: 10000 });
    await staffPage.getByRole('button', { name: /Resolve/i }).first().click();

    await guestCtx.close();
    await staffCtx.close();
  });

  test('3. Multi-guest journey: Guests A & R at /t/T3 order separately -> merged bill -> split by guest -> both pay', async ({
    browser,
  }) => {
    const ctxA = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const ctxR = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const pageA = await ctxA.newPage();
    const pageR = await ctxR.newPage();

    await pageA.goto('/t/T3');
    await expect(pageA.getByRole('heading', { name: 'Confit Garlic Sourdough' })).toBeVisible({ timeout: 10000 });
    await pageA.getByRole('heading', { name: 'Confit Garlic Sourdough' }).click();
    await pageA.getByRole('button', { name: /Add to order/i }).click();
    await pageA.getByRole('button', { name: /View Cart/i }).click();
    await pageA.getByRole('button', { name: /Send Order/i }).click();
    await expect(pageA.getByText(/Your food is cooking|Received|Cooking/i).first()).toBeVisible({
      timeout: 10000,
    });

    await pageR.goto('/t/T3?as=R');
    await expect(pageR.getByRole('heading', { name: 'Orange Tonic Cold Brew' })).toBeVisible({ timeout: 10000 });
    await pageR.getByRole('heading', { name: 'Orange Tonic Cold Brew' }).click();
    await pageR.getByRole('button', { name: /Add to order/i }).click();
    await pageR.getByRole('button', { name: /View Cart/i }).click();
    await pageR.getByRole('button', { name: /Send Order/i }).click();
    await expect(pageR.getByText(/Your food is cooking|Received|Cooking/i).first()).toBeVisible({
      timeout: 10000,
    });

    await pageA.getByRole('button', { name: /Pay at Table/i }).click();
    await pageA.getByRole('button', { name: /Split by Guest/i }).click();
    await pageA.getByRole('button', { name: /Pay ₹/i }).click();
    await expect(pageA.getByText(/PAID/i).first()).toBeVisible({ timeout: 10000 });

    await pageR.reload();
    await pageR.getByRole('button', { name: /Pay at Table/i }).click();
    await pageR.getByRole('button', { name: /Pay ₹/i }).click();
    await expect(pageR.getByText(/PAID/i).first()).toBeVisible({ timeout: 10000 });

    await ctxA.close();
    await ctxR.close();
  });

  test('4. Owner Console unlocks with PIN 1111, loads analytics, and controls worker access', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/admin');
    await page.getByPlaceholder(/Owner PIN/i).fill('1111');
    await page.getByRole('button', { name: /Unlock Owner Console/i }).click();
    await expect(page.getByText(/Today's Revenue/i)).toBeVisible({ timeout: 15000 });
    await expect(page.getByText('Hearth & Brew').first()).toBeVisible();

    // Owner can revoke and re-allow worker access
    await page.getByRole('button', { name: /Staff & Settings/i }).click();
    const revokeBtn = page.getByRole('button', { name: 'Revoke' }).first();
    await expect(revokeBtn).toBeVisible();
    await revokeBtn.click();
    await expect(page.getByRole('button', { name: 'Allow' }).first()).toBeVisible({ timeout: 5000 });
    await page.getByRole('button', { name: 'Allow' }).first().click();
    await expect(page.getByRole('button', { name: 'Revoke' }).first()).toBeVisible({ timeout: 5000 });
  });
});
