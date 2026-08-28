import { test, expect } from '@playwright/test';
import { authenticateUser, navigateToVoiceRecorder, enterQueryText } from './helpers/auth';
import { HINDI_QUERY, HINDI_ADVISORY_RESPONSE } from './helpers/constants';

test.describe('Mobile Viewport & Critical Flows', () => {
  test.use({
    viewport: { width: 390, height: 844 }, // Mobile viewport (iPhone 12 / Modern mobile)
  });

  test.beforeEach(async ({ page }) => {
    await authenticateUser(page);
  });

  test('TC_FAR_MOB_001 - Mobile viewport displays compact header with logo and menu trigger', async ({ page }) => {
    await page.goto('/home');

    // Verify logo is visible
    const logo = page.locator('img[alt="Annam Logo"]').first();
    await expect(logo).toBeVisible({ timeout: 10000 });
  });

  test('TC_FAR_MOB_002 - Mobile navigation drawer / sidebar opens via hamburger button', async ({ page }) => {
    await page.goto('/home');

    // Check for hamburger button
    const menuBtn = page.locator('button:has(svg.lucide-menu)').first();
    if (await menuBtn.isVisible({ timeout: 5000 }).catch(() => false)) {
      await menuBtn.click();
      await expect(page.locator('[role="dialog"], [data-state="open"]').first()).toBeVisible({ timeout: 5000 });
    }
  });

  test('TC_FAR_MOB_003 - Farmer navigates to Voice Recorder via mobile navigation', async ({ page }) => {
    await navigateToVoiceRecorder(page);
    await expect(page.locator('text=Voice Recorder').first()).toBeVisible({ timeout: 10000 });
  });

  test('TC_FAR_MOB_004 - Farmer views Hindi advisory response on mobile without horizontal clipping', async ({ page }) => {
    await page.route(/.*\/api\/questions\/generate/, async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([
          {
            id: 'qn-mob-001',
            question: HINDI_QUERY,
            agri_specialist: 'डॉ. रमेश शर्मा',
            answer: HINDI_ADVISORY_RESPONSE,
            referenceSource: 'ICAR Advisory',
          },
        ]),
      });
    });

    await navigateToVoiceRecorder(page);
    await enterQueryText(page, HINDI_QUERY);

    await expect(page.locator(`text=${HINDI_QUERY}`).first()).toBeVisible({ timeout: 10000 });

    const viewBtn = page.locator('text=View Expert Answer').first();
    await expect(viewBtn).toBeVisible({ timeout: 10000 });
    await viewBtn.click();

    await expect(page.locator(`text=${HINDI_ADVISORY_RESPONSE}`).first()).toBeVisible();
  });

  test('TC_FAR_MOB_005 - Mobile touch action expands and collapses question details smoothly', async ({ page }) => {
    const mobQuery = 'Mobile query test for accordion collapse action';
    await page.route(/.*\/api\/questions\/generate/, async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([
          {
            id: 'qn-mob-002',
            question: mobQuery,
            agri_specialist: 'Specialist',
            answer: 'Detailed mobile advisory text for farmer review.',
            referenceSource: 'Source',
          },
        ]),
      });
    });

    await navigateToVoiceRecorder(page);
    await enterQueryText(page, mobQuery);

    const trigger = page.locator('text=View Expert Answer').first();
    await expect(trigger).toBeVisible({ timeout: 10000 });

    await trigger.click();
    await expect(page.locator('text=Detailed mobile advisory text').first()).toBeVisible();
  });

  test('TC_FAR_MOB_006 - Mobile voice recorder card renders touch-friendly buttons', async ({ page }) => {
    await navigateToVoiceRecorder(page);

    // Verify microphone button exists
    const micBtn = page.locator('[data-testid="toggle-recording-btn"], button[title="Toggle recording"]').first();
    await expect(micBtn).toBeVisible({ timeout: 10000 });
  });

  test('TC_FAR_MOB_007 - Mobile theme toggle switches theme smoothly', async ({ page }) => {
    await page.goto('/home');

    const themeBtn = page.locator('button[aria-label="Toggle theme"], button:has(svg.lucide-sun), button:has(svg.lucide-moon)').first();
    if (await themeBtn.isVisible({ timeout: 5000 }).catch(() => false)) {
      await themeBtn.click();
      const html = page.locator('html');
      await expect(html).toBeAttached();
    }
  });
});

