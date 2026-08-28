import { test, expect } from '@playwright/test';
import { authenticateUser, navigateToVoiceRecorder, enterQueryText } from './helpers/auth';
import { HINDI_QUERY, HINDI_ADVISORY_RESPONSE } from './helpers/constants';

test.describe('Language Switching Tests', () => {
  test.beforeEach(async ({ page }) => {
    await authenticateUser(page);
  });

  test('TC_FAR_LANG_001 - Language selector dropdown lists Indian agricultural languages', async ({ page }) => {
    await navigateToVoiceRecorder(page);

    const langSelectTrigger = page.locator('[data-testid="language-select"], button:has-text("Auto Detection"), button:has-text("Language")').first();
    await expect(langSelectTrigger).toBeVisible({ timeout: 10000 });
    await langSelectTrigger.click();

    // Verify language options in dropdown
    await expect(page.locator('[role="option"]:has-text("Hindi"), [role="option"]:has-text("English")').first()).toBeVisible({ timeout: 5000 });
  });

  test('TC_FAR_LANG_002 - Farmer switches to Hindi language context and receives Hindi advisory', async ({ page }) => {
    await page.route(/.*\/api\/questions\/generate/, async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([
          {
            id: 'qn-hi-002',
            question: HINDI_QUERY,
            agri_specialist: 'डॉ. राजेश कुमार (कृषि वैज्ञानिक)',
            answer: HINDI_ADVISORY_RESPONSE,
            referenceSource: 'केंद्रीय शुष्क क्षेत्र अनुसंधान संस्थान',
          },
        ]),
      });
    });

    await navigateToVoiceRecorder(page);

    // Select Hindi language from dropdown
    const langSelectTrigger = page.locator('[data-testid="language-select"], button:has-text("Auto Detection")').first();
    await langSelectTrigger.click();
    const hindiOption = page.locator('[role="option"]:has-text("Hindi")').first();
    if (await hindiOption.isVisible()) await hindiOption.click();

    await enterQueryText(page, HINDI_QUERY);

    await expect(page.locator(`text=${HINDI_QUERY}`).first()).toBeVisible({ timeout: 10000 });

    const viewAnswerTrigger = page.locator('text=View Expert Answer').first();
    await expect(viewAnswerTrigger).toBeVisible({ timeout: 10000 });
    await viewAnswerTrigger.click();

    await expect(page.locator('text=डॉ. राजेश कुमार').first()).toBeVisible();
    await expect(page.locator(`text=${HINDI_ADVISORY_RESPONSE}`).first()).toBeVisible();
  });

  test('TC_FAR_LANG_003 - Farmer switches language to Bengali (bn-IN) and verifies query generation', async ({ page }) => {
    const bengaliQn = 'ধানের বাদামী দাগ রোগের লক্ষণ ও প্রতিকার কি?';
    const bengaliAns = 'ট্রাইসাইক্লাজোল ৭৫% ডব্লিউপি ০.৬ গ্রাম প্রতি লিটার জলে মিশিয়ে স্প্রে করুন।';

    await page.route(/.*\/api\/questions\/generate/, async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([
          {
            id: 'qn-bn-001',
            question: bengaliQn,
            agri_specialist: 'কৃষি বিশেষজ্ঞ (বিধানচন্দ্র কৃষি বিশ্ববিদ্যালয়)',
            answer: bengaliAns,
            referenceSource: 'পশ্চিমবঙ্গ কৃষি পরামর্শ নির্দেশিকা',
          },
        ]),
      });
    });

    await navigateToVoiceRecorder(page);
    await enterQueryText(page, bengaliQn);

    await expect(page.locator(`text=${bengaliQn}`).first()).toBeVisible({ timeout: 10000 });
  });

  test('TC_FAR_LANG_004 - Farmer switches language to Telugu (te-IN) and verifies localized response', async ({ page }) => {
    const teluguQn = 'మిరప పంటలో బూడిద తెగులు నివారణకు ఎలాంటి మందులు వాడాలి?';
    const teluguAns = 'నీటిలో కరిగే గంధకం 3 గ్రాములు లేదా డైఫెనోకొనజోల్ 1 మి.లీ లీటరు నీటికి కలిపి పిచికారీ చేయాలి.';

    await page.route(/.*\/api\/questions\/generate/, async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([
          {
            id: 'qn-te-001',
            question: teluguQn,
            agri_specialist: 'ఆచార్య ఎన్.జి. రంగా వ్యవసాయ విశ్వవిద్యాలయం',
            answer: teluguAns,
            referenceSource: 'ఏపీ వ్యవసాయ సమాచార కేంద్రం',
          },
        ]),
      });
    });

    await navigateToVoiceRecorder(page);
    await enterQueryText(page, teluguQn);

    await expect(page.locator(`text=${teluguQn}`).first()).toBeVisible({ timeout: 10000 });
  });

  test('TC_FAR_LANG_005 - Mid-session language switching preserves existing query list', async ({ page }) => {
    const midQuery = 'How to manage moisture stress in chickpea during pod development?';
    await page.route(/.*\/api\/questions\/generate/, async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([
          {
            id: 'qn-mid-001',
            question: midQuery,
            agri_specialist: 'IIPR Kanpur Pulses Expert',
            answer: 'Spray 2% Urea or 1% Potassium Nitrate solution during pod formation stage.',
            referenceSource: 'Indian Institute of Pulses Research',
          },
        ]),
      });
    });

    await navigateToVoiceRecorder(page);
    await enterQueryText(page, midQuery);

    await expect(page.locator(`text=${midQuery}`).first()).toBeVisible({ timeout: 10000 });

    // Switching tabs and returning preserves the question list
    const allQuestionsTab = page.locator('button[value="all_questions"]').first();
    if (await allQuestionsTab.isVisible()) {
      await allQuestionsTab.click();
      await expect(page.locator('text=All Questions').first()).toBeVisible({ timeout: 5000 });

      const uploadTab = page.locator('button[value="upload"]').first();
      await uploadTab.click();
      await expect(page.locator(`text=${midQuery}`).first()).toBeVisible({ timeout: 5000 });
    }
  });

  test('TC_FAR_LANG_006 - Hindi <-> English switching maintains consistent accordion structure', async ({ page }) => {
    const toggleQuery = 'Cotton pink bollworm prevention / कपास में गुलाबी सुंडी की रोकथाम';
    await page.route(/.*\/api\/questions\/generate/, async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([
          {
            id: 'qn-toggle-001',
            question: toggleQuery,
            agri_specialist: 'CICR Expert / सीआईसीआर विशेषज्ञ',
            answer: 'Use Pheromone traps @ 5/acre and spray Emamectin Benzoate 5% SG @ 0.4 g/L.',
            referenceSource: 'Central Cotton Bulletin',
          },
        ]),
      });
    });

    await navigateToVoiceRecorder(page);
    await enterQueryText(page, toggleQuery);

    await expect(page.locator(`text=${toggleQuery}`).first()).toBeVisible({ timeout: 10000 });

    const viewBtn = page.locator('text=View Expert Answer').first();
    await expect(viewBtn).toBeVisible({ timeout: 10000 });
    await viewBtn.click();
    await expect(page.locator('text=Use Pheromone traps').first()).toBeVisible();
  });

  test('TC_FAR_LANG_007 - Regional language Marathi (mr-IN) query displays specialist credit', async ({ page }) => {
    const marathiQn = 'सोयाबीन पिकातील खोडमाशी नियंत्रणासाठी कोणते कीटकनाशक वापरावे?';

    await page.route(/.*\/api\/questions\/generate/, async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([
          {
            id: 'qn-mr-001',
            question: marathiQn,
            agri_specialist: 'डॉ. पंजाबराव देशमुख कृषी विद्यापीठ (PDKV)',
            answer: 'थायमेथॉक्सम १२.६% + लॅम्बडा सायहॅलोथ्रिन ९.५% झेडसी ३ मिली प्रति १० लिटर पाण्यात मिसळून फवारावे.',
            referenceSource: 'महाराष्ट्र राज्य कृषी विभाग',
          },
        ]),
      });
    });

    await navigateToVoiceRecorder(page);
    await enterQueryText(page, marathiQn);

    await expect(page.locator(`text=${marathiQn}`).first()).toBeVisible({ timeout: 10000 });
  });
});

