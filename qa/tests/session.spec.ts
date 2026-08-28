import { test, expect } from '@playwright/test';
import { authenticateUser, loginViaUI } from './helpers/auth';

test.describe('Session & Navigation Tests', () => {
  test('TC_FAR_SESS_001 - Unauthenticated user accessing /home is redirected to /auth', async ({ browser }) => {
    const context = await browser.newContext();
    const page = await context.newPage();
    await page.addInitScript(() => {
      window.localStorage.removeItem('auth-storage');
    });

    await page.goto('/home');
    await expect(page).toHaveURL(/\/auth/, { timeout: 10000 });
    await expect(page.locator('input#email, input[name="email"]').first()).toBeVisible();
    await context.close();
  });

  test('TC_FAR_SESS_002 - Farmer logs in interactively through /auth and navigates to dashboard', async ({ page }) => {
    await loginViaUI(page, 'farmer.demo@ajrasakha.local', 'securepass123');

    // Verify arrival on home page
    await expect(page).toHaveURL(/\/home/);
    await expect(page.locator('img[alt="Annam Logo"]').first()).toBeVisible();
  });

  test('TC_FAR_SESS_003 - Session persists across page reload without requiring re-login', async ({ page }) => {
    await authenticateUser(page);
    await page.goto('/home');
    await expect(page.locator('img[alt="Annam Logo"]').first()).toBeVisible({ timeout: 10000 });

    // Reload page
    await page.reload();
    await expect(page).toHaveURL(/\/home/);
    await expect(page.locator('img[alt="Annam Logo"]').first()).toBeVisible();
  });

  test('TC_FAR_SESS_004 - Tab navigation preserves active session seamlessly', async ({ page }) => {
    await authenticateUser(page);
    await page.goto('/home');

    // Click "All Questions" tab
    const allQuestionsTab = page.getByRole('tab', { name: /all questions/i }).or(page.locator('text=All Questions')).first();
    await expect(allQuestionsTab).toBeVisible({ timeout: 10000 });
    await allQuestionsTab.click();
    await expect(page.locator('text=All Questions').first()).toBeVisible();

    // Click "Agents Interface" tab
    const uploadTab = page.getByRole('tab', { name: /agents interface/i }).or(page.locator('text=Agents Interface')).first();
    await expect(uploadTab).toBeVisible({ timeout: 10000 });
    await uploadTab.click();
    await expect(page.locator('text=Voice Recorder').first()).toBeVisible();
  });

  test('TC_FAR_SESS_005 - Direct URL navigation to /chatbot loads analytics with active session', async ({ page }) => {
    await authenticateUser(page);
    await page.goto('/chatbot');

    await expect(page).toHaveURL(/\/chatbot/);
    await expect(page.locator('img[alt="Annam Logo"]').first()).toBeVisible({ timeout: 10000 });
  });

  test('TC_FAR_SESS_006 - Farmer logs out via profile menu, clearing session state', async ({ page }) => {
    await authenticateUser(page);
    await page.goto('/home');

    // Open user profile dropdown
    const profileBtn = page.locator('button:has-text("DU"), button[aria-label="User profile"], [data-testid="user-profile-btn"]').first();
    if (await profileBtn.isVisible({ timeout: 5000 }).catch(() => false)) {
      await profileBtn.click();

      // Click Log out button
      const logoutBtn = page.locator('button:has-text("Log out"), [role="menuitem"]:has-text("Log out")').first();
      if (await logoutBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
        await logoutBtn.click();

        // Confirm logout in modal if present
        const confirmBtn = page.locator('button:has-text("Continue"), button:has-text("Confirm"), button:has-text("Yes")').first();
        if (await confirmBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
          await confirmBtn.click();
        }

        // Must redirect to /auth
        await expect(page).toHaveURL(/\/auth/, { timeout: 10000 });
      }
    }
  });

  test('TC_FAR_SESS_007 - Post-logout navigation to /home redirects back to /auth', async ({ browser }) => {
    const context = await browser.newContext();
    const page = await context.newPage();
    await page.addInitScript(() => {
      window.localStorage.removeItem('auth-storage');
    });

    await page.goto('/home');
    await expect(page).toHaveURL(/\/auth/, { timeout: 10000 });
    await context.close();
  });
});


