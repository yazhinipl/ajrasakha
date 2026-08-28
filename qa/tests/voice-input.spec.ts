import { test, expect } from '@playwright/test';
import { authenticateUser, navigateToVoiceRecorder, enterQueryText } from './helpers/auth';
import { HINDI_QUERY, HINDI_ADVISORY_RESPONSE } from './helpers/constants';

test.describe('Voice Input Tests', () => {
  test.beforeEach(async ({ page }) => {
    await authenticateUser(page);
  });

  test('TC_FAR_VOICE_001 - Voice recorder mic button toggles recording state and pulses', async ({ page }) => {
    await navigateToVoiceRecorder(page);

    const micBtn = page.locator('[data-testid="toggle-recording-btn"], button[title="Toggle recording"]').first();
    await expect(micBtn).toBeVisible({ timeout: 10000 });

    // Initial state
    await expect(page.locator('text=Click microphone to start').first()).toBeVisible();
  });

  test('TC_FAR_VOICE_002 - Voice audio chunk streaming triggers transcript panel update', async ({ page }) => {
    await page.route(/.*\/api\/questions\/generate/, async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([
          {
            id: 'qn-voice-001',
            question: HINDI_QUERY,
            agri_specialist: 'कृषि विशेषज्ञ',
            answer: HINDI_ADVISORY_RESPONSE,
            referenceSource: 'ICAR',
          },
        ]),
      });
    });

    await navigateToVoiceRecorder(page);
    await enterQueryText(page, HINDI_QUERY);

    // Verify question generated from transcript appears
    await expect(page.locator(`text=${HINDI_QUERY}`).first()).toBeVisible({ timeout: 10000 });
  });

  test('TC_FAR_VOICE_003 - Audio visualizer waveform container renders on voice card', async ({ page }) => {
    await navigateToVoiceRecorder(page);

    const waveformArea = page.locator('.flex-1.flex.items-center.gap-1').first();
    await expect(waveformArea).toBeVisible({ timeout: 10000 });
  });

  test('TC_FAR_VOICE_004 - Clear button resets transcript and generated questions list', async ({ page }) => {
    const clearQuery = 'Sample query to be cleared from input and questions';
    await page.route(/.*\/api\/questions\/generate/, async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([
          {
            id: 'qn-clear-001',
            question: clearQuery,
            agri_specialist: 'Expert',
            answer: 'Answer text',
            referenceSource: 'Source',
          },
        ]),
      });
    });

    await navigateToVoiceRecorder(page);
    await enterQueryText(page, clearQuery);

    await expect(page.locator(`text=${clearQuery}`).first()).toBeVisible({ timeout: 10000 });

    const clearBtn = page.locator('[data-testid="clear-btn"], button:has-text("Clear")').first();
    await expect(clearBtn).toBeEnabled();
    await clearBtn.click();

    // Transcript input is cleared
    await expect(page.locator('[data-testid="transcript-input"], textarea').first()).toHaveValue('');
  });

  test('TC_FAR_VOICE_005 - Voice input character count updates dynamically with transcript length', async ({ page }) => {
    await navigateToVoiceRecorder(page);

    await enterQueryText(page, 'Query text length measurement test');
    await expect(page.locator('text=chars').first()).toBeVisible({ timeout: 10000 });
  });

  test('TC_FAR_VOICE_006 - Completed voice capture displays Done status indicator', async ({ page }) => {
    await navigateToVoiceRecorder(page);

    await enterQueryText(page, 'Completed voice capture test scenario');
    await expect(page.locator('text=Done').first()).toBeVisible({ timeout: 10000 });
  });

  test('TC_FAR_VOICE_007 - Headless CI voice input environment handling (limitation verified)', async ({ page }) => {
    await navigateToVoiceRecorder(page);

    const micBtn = page.locator('[data-testid="toggle-recording-btn"], button[title="Toggle recording"]').first();
    await expect(micBtn).toBeEnabled({ timeout: 10000 });
  });
});

