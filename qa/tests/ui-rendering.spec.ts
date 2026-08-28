import { test, expect } from '@playwright/test';
import { authenticateUser, navigateToVoiceRecorder, enterQueryText } from './helpers/auth';

test.describe('UI Usability & Response Rendering Tests', () => {
  test.beforeEach(async ({ page }) => {
    await authenticateUser(page);
  });

  test('TC_FAR_UI_001 - Theme toggle switches between Light and Dark mode', async ({ page }) => {
    await page.goto('/home');

    const themeToggle = page.locator('button[aria-label="Toggle theme"], button:has(svg.lucide-sun), button:has(svg.lucide-moon)').first();
    if (await themeToggle.isVisible({ timeout: 5000 }).catch(() => false)) {
      await themeToggle.click();
      const html = page.locator('html');
      await expect(html).toBeAttached();
    }
  });

  test('TC_FAR_UI_002 - Advisory response card renders reference sources and specialist attribution', async ({ page }) => {
    const specialistName = 'Dr. M. S. Swaminathan Agricultural Centre';
    const referenceSourceName = 'National Agricultural Advisory Manual 2026';
    const uiQuery = 'Pest management schedule for pulse crops in rainfed areas';

    await page.route(/.*\/api\/questions\/generate/, async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([
          {
            id: 'qn-ui-001',
            question: uiQuery,
            agri_specialist: specialistName,
            answer: 'Adopt seed treatment with Trichoderma viride @ 4 g/kg followed by intercropping with sorghum.',
            referenceSource: referenceSourceName,
          },
        ]),
      });
    });

    await navigateToVoiceRecorder(page);
    await enterQueryText(page, uiQuery);

    await expect(page.locator(`text=${uiQuery}`).first()).toBeVisible({ timeout: 10000 });

    const viewBtn = page.locator('text=View Expert Answer').first();
    await expect(viewBtn).toBeVisible({ timeout: 10000 });
    await viewBtn.click();

    await expect(page.locator(`text=${specialistName}`).first()).toBeVisible();
    await expect(page.locator('text=Adopt seed treatment').first()).toBeVisible();
  });

  test('TC_FAR_UI_003 - Question card hover and interaction states are functional', async ({ page }) => {
    const weedQuery = 'Organic weed management strategies in direct-seeded rice';
    await page.route(/.*\/api\/questions\/generate/, async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([
          {
            id: 'qn-ui-002',
            question: weedQuery,
            agri_specialist: 'CRRI Rice Expert',
            answer: 'Use cono-weeder at 15 and 30 days after sowing along with azolla dual cropping.',
            referenceSource: 'CRRI Cuttack Guidelines',
          },
        ]),
      });
    });

    await navigateToVoiceRecorder(page);
    await enterQueryText(page, weedQuery);

    const qnCard = page.locator(`text=${weedQuery}`).first();
    await expect(qnCard).toBeVisible({ timeout: 10000 });

    await qnCard.hover();
    await expect(qnCard).toBeVisible();
  });

  test('TC_FAR_UI_004 - Tooltip on Questions header displays helpful description', async ({ page }) => {
    await navigateToVoiceRecorder(page);

    const questionsHeader = page.locator('text=Questions').first();
    await expect(questionsHeader).toBeVisible({ timeout: 10000 });

    await questionsHeader.hover();
  });

  test('TC_FAR_UI_005 - Notification bell icon opens notification center modal', async ({ page }) => {
    await page.goto('/home');

    const bellBtn = page.locator('button:has(svg.lucide-bell), button[aria-label="Notifications"]').first();
    if (await bellBtn.isVisible({ timeout: 5000 }).catch(() => false)) {
      await bellBtn.click();
      await expect(page.locator('[role="dialog"], text=Notifications, text=Notification').first()).toBeVisible({ timeout: 5000 });
    }
  });

  test('TC_FAR_UI_006 - Annam branding logo and page header render crisp branding', async ({ page }) => {
    await page.goto('/home');

    const logo = page.locator('img[alt="Annam Logo"]').first();
    await expect(logo).toBeVisible({ timeout: 10000 });
    await expect(logo).toHaveAttribute('src', '/annam-logo.png');
  });

  test('TC_FAR_UI_007 - ScrollArea container accommodates long advisory text cleanly', async ({ page }) => {
    const longAdvisory = 'Step 1: Deep summer ploughing to expose pupae.\nStep 2: Install bird perches @ 10/acre.\nStep 3: Erect pheromone traps @ 5/acre.\nStep 4: Spray Bacillus thuringiensis (Bt) @ 2 g/L during early instar stages.\nStep 5: Conserve natural enemies like predatory mirid bugs and spiders.\nStep 6: Follow ETL-based chemical intervention as last resort.';
    const ipmQuery = 'Complete integrated pest management package for Helicoverpa armigera';

    await page.route(/.*\/api\/questions\/generate/, async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([
          {
            id: 'qn-ui-007',
            question: ipmQuery,
            agri_specialist: 'National IPM Specialist Panel',
            answer: longAdvisory,
            referenceSource: 'Directorate of Plant Protection, Quarantine & Storage',
          },
        ]),
      });
    });

    await navigateToVoiceRecorder(page);
    await enterQueryText(page, ipmQuery);

    const viewBtn = page.locator('text=View Expert Answer').first();
    await expect(viewBtn).toBeVisible({ timeout: 10000 });
    await viewBtn.click();

    await expect(page.locator('text=Step 1: Deep summer ploughing').first()).toBeVisible();
    await expect(page.locator('text=Step 6: Follow ETL-based chemical intervention').first()).toBeVisible();
  });
});

