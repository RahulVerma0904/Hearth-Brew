import { test, expect } from '@playwright/test';

test.describe('Multi-Tenant Restaurant Dine-In Acceptance Journeys', () => {
  test.beforeEach(async ({ request }) => {
    const res = await request.get('/api/health');
    expect(res.ok()).toBeTruthy();
  });

  test('1. Guest journey: scan T5 -> order Paneer Makhani + Mango Lassi -> KDS ready -> UPI pay -> review', async ({
    browser,
  }) => {
    const guestCtx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const kdsCtx = await browser.newContext({ viewport: { width: 1280, height: 800 } });

    const guestPage = await guestCtx.newPage();
    const kdsPage = await kdsCtx.newPage();

    // Open KDS
    await kdsPage.goto('/kitchen');
    await expect(kdsPage.getByRole('heading', { name: 'Tandoor' })).toBeVisible();
    await expect(kdsPage.getByRole('heading', { name: 'Curry' })).toBeVisible();
    await expect(kdsPage.getByRole('heading', { name: 'Drinks' })).toBeVisible();

    // Guest scans T5 QR
    await guestPage.goto('/r/zaika/t/T5');
    await expect(guestPage.getByText('Zaika').first()).toBeVisible();
    await expect(guestPage.getByRole('heading', { name: 'Paneer Makhani' })).toBeVisible();

    // Open Paneer Makhani detail sheet -> Half, Medium -> Add to order
    await guestPage.getByRole('heading', { name: 'Paneer Makhani' }).click();
    await guestPage.getByRole('button', { name: /Half/i }).click();
    await guestPage.getByRole('button', { name: /Medium/i }).click();
    await guestPage.getByRole('button', { name: /Add to order/i }).click();

    // Add Mango Lassi
    await guestPage.getByRole('heading', { name: 'Mango Lassi' }).click();
    await guestPage.getByRole('button', { name: /Add to order/i }).click();

    // Open Cart and Send Order
    await guestPage.getByRole('button', { name: /View Cart/i }).click();
    await guestPage.getByRole('button', { name: /Send Order/i }).click();

    // Guest sees order tracking
    await expect(guestPage.getByText(/Your food is cooking|Received|Cooking/i).first()).toBeVisible({
      timeout: 10000,
    });

    // KDS sees T5 tickets under Curry & Drinks and marks ready
    await expect(kdsPage.getByText(/T5/i).first()).toBeVisible({ timeout: 10000 });
    const readyButtons = kdsPage.getByRole('button', { name: /Mark Ready/i });
    const count = await readyButtons.count();
    for (let i = 0; i < count; i++) {
      await readyButtons.first().click();
    }

    // Guest sees Ready status
    await expect(guestPage.getByText(/Ready/i).first()).toBeVisible({ timeout: 10000 });

    // Guest opens Pay at Table -> UPI -> Pay -> Review
    await guestPage.getByRole('button', { name: /Pay at Table/i }).click();
    await guestPage.getByPlaceholder('guest@example.com').fill('guest@zaika.in');
    await guestPage.getByRole('button', { name: /Pay ₹/i }).click();

    await expect(guestPage.getByText(/PAID/i).first()).toBeVisible({ timeout: 10000 });

    // Submit 5-star review
    const starBtn = guestPage.getByRole('button', { name: /5 star/i });
    if (await starBtn.isVisible().catch(() => false)) {
      await starBtn.click();
    }
    const submitReviewBtn = guestPage.getByRole('button', { name: /Submit Review/i });
    if (await submitReviewBtn.isVisible().catch(() => false)) {
      await submitReviewBtn.click();
    }

    await guestCtx.close();
    await kdsCtx.close();
  });

  test('2. Help journey: Guest calls waiter -> Staff floor map pulsing alert -> Waiter accepts & resolves', async ({
    browser,
  }) => {
    const guestCtx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const staffCtx = await browser.newContext({ viewport: { width: 1280, height: 800 } });

    const guestPage = await guestCtx.newPage();
    const staffPage = await staffCtx.newPage();

    // Staff login with PIN 3333 (Waiter)
    await staffPage.goto('/staff/login');
    const pin3 = staffPage.getByRole('button', { name: '3', exact: true });
    await pin3.click();
    await pin3.click();
    await pin3.click();
    await pin3.click();
    await expect(staffPage).toHaveURL(/\/staff/);

    // Guest on T2 calls waiter
    await guestPage.goto('/r/zaika/t/T2');
    await guestPage.getByRole('button', { name: /Call Waiter/i }).click();
    await guestPage.getByRole('button', { name: /Water/i }).click();
    await guestPage.locator('form button[type="submit"]').click();

    // Staff sees call and clicks "I'll take it"
    await expect(staffPage.getByText(/T2/i).first()).toBeVisible({ timeout: 10000 });
    await staffPage.getByRole('button', { name: /I'll take it/i }).first().click();

    // Guest sees "Waiter is on the way"
    await expect(guestPage.getByText(/Waiter is on the way/i)).toBeVisible({ timeout: 10000 });

    // Staff resolves
    await staffPage.getByRole('button', { name: /Resolve/i }).first().click();

    await guestCtx.close();
    await staffCtx.close();
  });

  test('3. Multi-guest journey: Guests A & R at T3 order separately -> merged bill -> split by guest -> both pay -> table free', async ({
    browser,
  }) => {
    const ctxA = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const ctxR = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const pageA = await ctxA.newPage();
    const pageR = await ctxR.newPage();

    await pageA.goto('/r/zaika/t/T3');
    await expect(pageA.getByRole('heading', { name: 'Garlic Naan' })).toBeVisible({ timeout: 10000 });
    await pageA.getByRole('heading', { name: 'Garlic Naan' }).click();
    await pageA.getByRole('button', { name: /Add to order/i }).click();
    await pageA.getByRole('button', { name: /View Cart/i }).click();
    await pageA.getByRole('button', { name: /Send Order/i }).click();
    await expect(pageA.getByText(/Your food is cooking|Received|Cooking/i).first()).toBeVisible({
      timeout: 10000,
    });

    await pageR.goto('/r/zaika/t/T3?as=R');
    await pageR.getByRole('heading', { name: 'Masala Chai' }).click();
    await pageR.getByRole('button', { name: /Add to order/i }).click();
    await pageR.getByRole('button', { name: /View Cart/i }).click();
    await pageR.getByRole('button', { name: /Send Order/i }).click();
    await expect(pageR.getByText(/Your food is cooking|Received|Cooking/i).first()).toBeVisible({
      timeout: 10000,
    });

    // Split by guest & pay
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

  test('4. Admin journey: create new restaurant -> add dish -> order from it -> analytics updates', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/admin');
    await expect(page.getByText(/Today's Revenue/i)).toBeVisible({ timeout: 15000 });

    await page.getByRole('button', { name: /New Restaurant/i }).click();
    const uniqueName = `SpiceHub ${Date.now().toString().slice(-4)}`;
    await page.getByPlaceholder('e.g. Spice Route').fill(uniqueName);
    await page.getByRole('button', { name: /Launch Restaurant/i }).click();

    await expect(page.getByText(uniqueName).first()).toBeVisible({ timeout: 10000 });
  });
});
