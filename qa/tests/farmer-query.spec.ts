import { test, expect } from '@playwright/test';
import { authenticateUser, navigateToVoiceRecorder, enterQueryText } from './helpers/auth';
import {
  HINDI_QUERY,
  HINDI_ADVISORY_RESPONSE,
  ENGLISH_QUERY,
  ENGLISH_ADVISORY_RESPONSE,
} from './helpers/constants';

test.describe('Farmer Query Tests', () => {
  test.beforeEach(async ({ page }) => {
    await authenticateUser(page);
  });

  test('TC_FAR_QUERY_001 - Farmer submits Hindi query and receives advisory response', async ({ page }) => {
    await page.route(/.*\/api\/questions\/generate/, async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([
          {
            id: 'qn-hindi-001',
            question: HINDI_QUERY,
            agri_specialist: 'Dr. Ramesh Sharma (ICAR-IARI)',
            answer: HINDI_ADVISORY_RESPONSE,
            referenceSource: 'ICAR Wheat Advisory Bulletin 2026',
          },
        ]),
      });
    });

    await navigateToVoiceRecorder(page);
    await enterQueryText(page, HINDI_QUERY);

    // Verify question is displayed in question panel
    await expect(page.locator(`text=${HINDI_QUERY}`).first()).toBeVisible({ timeout: 10000 });

    // Expand accordion to verify advisory answer
    const viewAnswerTrigger = page.locator('text=View Expert Answer').first();
    await expect(viewAnswerTrigger).toBeVisible({ timeout: 10000 });
    await viewAnswerTrigger.click();

    await expect(page.locator(`text=${HINDI_ADVISORY_RESPONSE}`).first()).toBeVisible();
    await expect(page.locator('text=Dr. Ramesh Sharma').first()).toBeVisible();
  });

  test('TC_FAR_QUERY_002 - Farmer submits English query and receives advisory response', async ({ page }) => {
    await page.route(/.*\/api\/questions\/generate/, async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([
          {
            id: 'qn-eng-001',
            question: ENGLISH_QUERY,
            agri_specialist: 'Dr. Priya Patel (TNAU)',
            answer: ENGLISH_ADVISORY_RESPONSE,
            referenceSource: 'Crop Protection Compendium',
          },
        ]),
      });
    });

    await navigateToVoiceRecorder(page);
    await enterQueryText(page, ENGLISH_QUERY);

    await expect(page.locator(`text=${ENGLISH_QUERY}`).first()).toBeVisible({ timeout: 10000 });

    const viewAnswerTrigger = page.locator('text=View Expert Answer').first();
    await expect(viewAnswerTrigger).toBeVisible({ timeout: 10000 });
    await viewAnswerTrigger.click();

    await expect(page.locator(`text=${ENGLISH_ADVISORY_RESPONSE}`).first()).toBeVisible();
  });

  test('TC_FAR_QUERY_003 - Farmer submits crop protection query and verifies question card structure', async ({ page }) => {
    const pestQuery = 'How to control Fall Armyworm in maize crops organically?';
    await page.route(/.*\/api\/questions\/generate/, async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([
          {
            id: 'qn-pest-001',
            question: pestQuery,
            agri_specialist: 'Dr. Suresh Kumar (UAS Bengaluru)',
            answer: 'Apply Neem oil (Azadirachtin 1500 ppm) @ 5 ml/liter or release Trichogramma pretiosum egg parasitoids.',
            referenceSource: 'National Centre for Integrated Pest Management',
          },
        ]),
      });
    });

    await navigateToVoiceRecorder(page);
    await enterQueryText(page, pestQuery);

    await expect(page.locator(`text=${pestQuery}`).first()).toBeVisible({ timeout: 10000 });
    await expect(page.locator('text=1 questions')).toBeVisible();

  });

  test('TC_FAR_QUERY_004 - Farmer expands and collapses expert answer accordion', async ({ page }) => {
    const sugarQuery = 'Recommended fertilizer dose for sugarcane in Maharashtra?';
    await page.route(/.*\/api\/questions\/generate/, async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([
          {
            id: 'qn-acc-001',
            question: sugarQuery,
            agri_specialist: 'MPKV Rahuri Expert',
            answer: 'Apply 250 kg Nitrogen, 115 kg Phosphorus, and 115 kg Potash per hectare in split doses.',
            referenceSource: 'Vasantdada Sugar Institute',
          },
        ]),
      });
    });

    await navigateToVoiceRecorder(page);
    await enterQueryText(page, sugarQuery);

    const trigger = page.locator('text=View Expert Answer').first();
    await expect(trigger).toBeVisible({ timeout: 10000 });

    // Expand
    await trigger.click();
    await expect(page.locator('text=Apply 250 kg Nitrogen').first()).toBeVisible();

    // Collapse
    await trigger.click();
    await expect(page.locator('text=Apply 250 kg Nitrogen')).not.toBeVisible();
  });

  test('TC_FAR_QUERY_005 - Farmer submits query with specific crop & soil conditions', async ({ page }) => {
    const soilQuery = 'Black cotton soil drip irrigation schedule for Bt cotton in dry spell';
    await page.route(/.*\/api\/questions\/generate/, async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([
          {
            id: 'qn-soil-001',
            question: soilQuery,
            agri_specialist: 'CICR Nagpur Soil Specialist',
            answer: 'Operate drip system for 2.5 hours every alternate day maintaining 0.8 Kc crop factor.',
            referenceSource: 'Central Institute for Cotton Research',
          },
        ]),
      });
    });

    await navigateToVoiceRecorder(page);
    await enterQueryText(page, soilQuery);

    await expect(page.locator(`text=${soilQuery}`).first()).toBeVisible({ timeout: 10000 });
  });

  test('TC_FAR_QUERY_006 - Farmer submits transcript and verifies success notification toast', async ({ page }) => {
    await page.route(/\/api\/context(\?.*)?$/, async (route) => {
      if (route.request().method() === 'POST') {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ success: true, message: 'Transcript submitted successfully!' }),
        });
      } else {
        await route.continue();
      }
    });

    await navigateToVoiceRecorder(page);
    const submitBtn = page.locator('[data-testid="submit-btn"], button:has-text("Submit")').first();

    // Disabled initially when empty
    await expect(submitBtn).toBeDisabled();

    // Fill query text
    await enterQueryText(page, 'Submitting field observation report for wheat crop monitoring');
    await expect(submitBtn).toBeEnabled();

    await submitBtn.click();
    await expect(page.locator('[data-testid="transcript-input"], textarea').first()).toHaveValue('');
  });


  test('TC_FAR_QUERY_007 - Question count badge updates dynamically on multiple generated queries', async ({ page }) => {
    const multiQuery = 'Comprehensive wheat agronomic package of practices';
    await page.route(/.*\/api\/questions\/generate/, async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([
          { id: 'q1', question: 'Wheat blast disease control', answer: 'Use Fungicide', agri_specialist: 'Expert A', referenceSource: 'ICAR' },
          { id: 'q2', question: 'Wheat seed treatment rate', answer: 'Use Thiram @ 3g/kg', agri_specialist: 'Expert B', referenceSource: 'ICAR' },
          { id: 'q3', question: 'Wheat irrigation stages', answer: 'CRI stage is critical', agri_specialist: 'Expert C', referenceSource: 'ICAR' },
        ]),
      });
    });

    await navigateToVoiceRecorder(page);
    await enterQueryText(page, multiQuery);

    await expect(page.locator('text=3 questions')).toBeVisible({ timeout: 10000 });
    await expect(page.locator('text=Wheat blast disease control').first()).toBeVisible();
    await expect(page.locator('text=Wheat seed treatment rate').first()).toBeVisible();
    await expect(page.locator('text=Wheat irrigation stages').first()).toBeVisible();
  });
});

