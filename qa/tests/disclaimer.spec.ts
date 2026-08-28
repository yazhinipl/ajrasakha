import { test, expect } from '@playwright/test';
import { authenticateUser, navigateToVoiceRecorder, enterQueryText } from './helpers/auth';
import {
  DISCLAIMER_2HR_EN,
  DISCLAIMER_2HR_HI,
  TESTING_NOTICE_EN,
} from './helpers/constants';

test.describe('Disclaimer Tests', () => {
  test.beforeEach(async ({ page }) => {
    await authenticateUser(page);
  });

  test('TC_FAR_DISC_001 - 2-hour disclaimer displayed when there is no GDB match', async ({ page }) => {
    const noMatchQuery = 'What is the precise fertilizer schedule for Dragon Fruit in red sandy loam soil?';
    await page.route(/.*\/api\/questions\/generate/, async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([
          {
            id: 'qn-nomatch-001',
            question: noMatchQuery,
            agri_specialist: 'Annam Agri Expert Queue',
            answer: DISCLAIMER_2HR_EN,
            referenceSource: 'https://annam.ai/expert-queue',
          },
        ]),
      });
    });

    await navigateToVoiceRecorder(page);
    await enterQueryText(page, noMatchQuery);

    await expect(page.locator(`text=${noMatchQuery}`).first()).toBeVisible({ timeout: 10000 });

    const viewAnswerTrigger = page.locator('text=View Expert Answer').first();
    await expect(viewAnswerTrigger).toBeVisible({ timeout: 10000 });
    await viewAnswerTrigger.click();

    // Verify 2-hour disclaimer is present in answer box
    await expect(page.locator('text=within 2 hours').first()).toBeVisible();
    await expect(page.locator('text=shared with our agri expert').first()).toBeVisible();
  });

  test('TC_FAR_DISC_002 - Disclaimer text is displayed in English when English query is processed', async ({ page }) => {
    const englishNoMatch = 'New exotic crop query without prior database entry in knowledge graph';
    await page.route(/.*\/api\/questions\/generate/, async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([
          {
            id: 'qn-nomatch-en',
            question: englishNoMatch,
            agri_specialist: 'Annam Agri Desk',
            answer: DISCLAIMER_2HR_EN,
            referenceSource: 'Annam Knowledge Hub',
          },
        ]),
      });
    });

    await navigateToVoiceRecorder(page);
    await enterQueryText(page, englishNoMatch);

    await expect(page.locator(`text=${englishNoMatch}`).first()).toBeVisible({ timeout: 10000 });

    const viewBtn = page.locator('text=View Expert Answer').first();
    await expect(viewBtn).toBeVisible({ timeout: 10000 });
    await viewBtn.click();

    await expect(page.locator(`text=${DISCLAIMER_2HR_EN}`).first()).toBeVisible();
  });

  test('TC_FAR_DISC_003 - Disclaimer text is displayed in Hindi Devanagari when Hindi query is processed', async ({ page }) => {
    const hindiNoMatch = 'ड्रैगन फ्रूट की खेती के लिए जैविक खाद की मात्रा क्या होनी चाहिए?';
    await page.route(/.*\/api\/questions\/generate/, async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([
          {
            id: 'qn-nomatch-hi',
            question: hindiNoMatch,
            agri_specialist: 'अन्नम कृषि विशेषज्ञ डेस्क',
            answer: DISCLAIMER_2HR_HI,
            referenceSource: 'annam.ai/hi/expert-review',
          },
        ]),
      });
    });

    await navigateToVoiceRecorder(page);
    await enterQueryText(page, hindiNoMatch);

    await expect(page.locator(`text=${hindiNoMatch}`).first()).toBeVisible({ timeout: 10000 });

    const viewBtn = page.locator('text=View Expert Answer').first();
    await expect(viewBtn).toBeVisible({ timeout: 10000 });
    await viewBtn.click();

    await expect(page.locator(`text=${DISCLAIMER_2HR_HI}`).first()).toBeVisible();
  });

  test('TC_FAR_DISC_004 - Verified GDB response displays expert citations without 2-hour disclaimer', async ({ page }) => {
    const gdbQuery = 'How to manage zinc deficiency in paddy fields?';
    const verifiedAnswer = 'Apply Zinc Sulphate 21% @ 25 kg/ha at sowing time to correct zinc deficiency in paddy.';

    await page.route(/.*\/api\/questions\/generate/, async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([
          {
            id: 'qn-verified-001',
            question: gdbQuery,
            agri_specialist: 'Dr. A. K. Nayak (Director, ICAR-NRRI)',
            answer: verifiedAnswer,
            referenceSource: 'ICAR-National Rice Research Institute Bulletin',
          },
        ]),
      });
    });

    await navigateToVoiceRecorder(page);
    await enterQueryText(page, gdbQuery);

    await expect(page.locator(`text=${gdbQuery}`).first()).toBeVisible({ timeout: 10000 });

    const viewBtn = page.locator('text=View Expert Answer').first();
    await expect(viewBtn).toBeVisible({ timeout: 10000 });
    await viewBtn.click();

    // Verify verified content is displayed and 2-hour disclaimer is absent
    await expect(page.locator(`text=${verifiedAnswer}`).first()).toBeVisible();
    await expect(page.locator('text=within 2 hours')).not.toBeVisible();
  });

  test('TC_FAR_DISC_005 - Experimental advisory testing notice disclaimer renders correctly', async ({ page }) => {
    const blightQuery = 'Early blight control in potato with experimental fungicides';
    const testingNoticeAnswer = `Advisory: Spray Mancozeb 75 WP @ 2.5 g/L.\n\n${TESTING_NOTICE_EN}\nThis advisory is experimental and for validation.`;

    await page.route(/.*\/api\/questions\/generate/, async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([
          {
            id: 'qn-notice-001',
            question: blightQuery,
            agri_specialist: 'CPRI Shimla Expert',
            answer: testingNoticeAnswer,
            referenceSource: 'CPRI Advisory 2026',
          },
        ]),
      });
    });

    await navigateToVoiceRecorder(page);
    await enterQueryText(page, blightQuery);

    await expect(page.locator(`text=${blightQuery}`).first()).toBeVisible({ timeout: 10000 });

    const viewBtn = page.locator('text=View Expert Answer').first();
    await expect(viewBtn).toBeVisible({ timeout: 10000 });
    await viewBtn.click();

    await expect(page.locator(`text=${TESTING_NOTICE_EN}`).first()).toBeVisible();
  });

  test('TC_FAR_DISC_006 - Overnight query off-hours disclaimer message verification', async ({ page }) => {
    const nightQuery = 'Late evening urgent query about sudden pest infestation in mustard crop';
    const lateNightDisclaimer = 'Your question has been forwarded to our agri expert. You will receive a response by tomorrow, 8:00 AM.';

    await page.route(/.*\/api\/questions\/generate/, async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([
          {
            id: 'qn-late-001',
            question: nightQuery,
            agri_specialist: 'Overnight Agri Queue',
            answer: lateNightDisclaimer,
            referenceSource: 'Annam 24/7 Operations',
          },
        ]),
      });
    });

    await navigateToVoiceRecorder(page);
    await enterQueryText(page, nightQuery);

    await expect(page.locator(`text=${nightQuery}`).first()).toBeVisible({ timeout: 10000 });

    const viewBtn = page.locator('text=View Expert Answer').first();
    await expect(viewBtn).toBeVisible({ timeout: 10000 });
    await viewBtn.click();

    await expect(page.locator(`text=${lateNightDisclaimer}`).first()).toBeVisible();
  });
});

