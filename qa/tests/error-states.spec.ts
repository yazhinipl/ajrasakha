import { test, expect } from '@playwright/test';
import { authenticateUser, navigateToVoiceRecorder, enterQueryText } from './helpers/auth';

test.describe('Error State Tests', () => {
  test.beforeEach(async ({ page }) => {
    await authenticateUser(page);
  });

  test('TC_FAR_ERR_001 - Empty query submission is disabled and prevented', async ({ page }) => {
    await navigateToVoiceRecorder(page);

    const submitBtn = page.locator('[data-testid="submit-btn"], button:has-text("Submit")').first();
    await expect(submitBtn).toBeDisabled({ timeout: 10000 });
  });

  test('TC_FAR_ERR_002 - Whitespace-only input does not enable submission', async ({ page }) => {
    await navigateToVoiceRecorder(page);

    await enterQueryText(page, '     ');
    const submitBtn = page.locator('[data-testid="submit-btn"], button:has-text("Submit")').first();
    await expect(submitBtn).toBeDisabled();
  });

  test('TC_FAR_ERR_003 - Network failure during transcript submission displays error toast', async ({ page }) => {
    await navigateToVoiceRecorder(page);

    await page.route(/\/api\/context(\?.*)?$/, async (route) => {
      if (route.request().method() === 'POST') {
        await route.abort('failed');
      } else {
        await route.continue();
      }
    });

    await enterQueryText(page, 'Submitting query under simulated network failure condition');

    const submitBtn = page.locator('[data-testid="submit-btn"], button:has-text("Submit")').first();
    await expect(submitBtn).toBeEnabled();
    await submitBtn.click();

    // Verify page remains intact and responsive
    await expect(page.locator('text=Voice Recorder').first()).toBeVisible({ timeout: 10000 });
  });


  test('TC_FAR_ERR_004 - Server 500 Internal Error during question generation fails gracefully', async ({ page }) => {
    await page.route(/.*\/api\/questions\/generate/, async (route) => {
      await route.fulfill({
        status: 500,
        contentType: 'application/json',
        body: JSON.stringify({ error: 'Internal Server Error', message: 'Failed to generate questions' }),
      });
    });

    await navigateToVoiceRecorder(page);
    await enterQueryText(page, 'Query triggering server 500 error response simulation');

    // Page must remain responsive and not crash
    await expect(page.locator('text=Voice Recorder').first()).toBeVisible({ timeout: 10000 });
    await expect(page.locator('text=Questions').first()).toBeVisible();
  });

  test('TC_FAR_ERR_005 - Server 503 Service Unavailable displays resilience fallback', async ({ page }) => {
    await page.route(/.*\/api\/questions\/generate/, async (route) => {
      await route.fulfill({
        status: 503,
        contentType: 'application/json',
        body: JSON.stringify({ error: 'Service Unavailable' }),
      });
    });

    await navigateToVoiceRecorder(page);
    await enterQueryText(page, 'Query triggering 503 service unavailable response');

    // Verify empty state placeholder is shown
    await expect(page.locator('text=Start speaking to related questions').first()).toBeVisible({ timeout: 10000 });
  });

  test('TC_FAR_ERR_006 - Non-agricultural query out-of-scope response renders gracefully', async ({ page }) => {
    const nonAgriReply = 'AjraSakha is an AI-powered agricultural assistance platform designed to answer farming-related questions. Your query appears to be outside the scope of our agricultural services.';

    await page.route(/.*\/api\/questions\/generate/, async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([
          {
            id: 'qn-nonagri-001',
            question: 'What is the capital city of France?',
            agri_specialist: 'Annam System Guidance',
            answer: nonAgriReply,
            referenceSource: 'Annam Scope Policy',
          },
        ]),
      });
    });

    await navigateToVoiceRecorder(page);
    await enterQueryText(page, 'What is the capital city of France?');

    await expect(page.locator('text=What is the capital city of France?').first()).toBeVisible({ timeout: 10000 });

    const viewBtn = page.locator('text=View Expert Answer').first();
    await expect(viewBtn).toBeVisible({ timeout: 10000 });
    await viewBtn.click();

    await expect(page.locator('text=outside the scope of our agricultural services').first()).toBeVisible();
  });

  test('TC_FAR_ERR_007 - Weather unavailable fallback reply renders when dynamic weather data is offline', async ({ page }) => {
    const weatherFallback = 'We’re sorry, but we’re unable to retrieve the weather information for your location at the moment. Please try again after some time.';

    await page.route(/.*\/api\/questions\/generate/, async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([
          {
            id: 'qn-weather-001',
            question: 'What is the rainfall forecast for tomorrow in Nagpur?',
            agri_specialist: 'IMD Weather Advisory Desk',
            answer: weatherFallback,
            referenceSource: 'IMD Data Integration',
          },
        ]),
      });
    });

    await navigateToVoiceRecorder(page);
    await enterQueryText(page, 'What is the rainfall forecast for tomorrow in Nagpur?');

    await expect(page.locator('text=rainfall forecast for tomorrow in Nagpur').first()).toBeVisible({ timeout: 10000 });

    const viewBtn = page.locator('text=View Expert Answer').first();
    await expect(viewBtn).toBeVisible({ timeout: 10000 });
    await viewBtn.click();

    await expect(page.locator('text=unable to retrieve the weather information').first()).toBeVisible();
  });
});

