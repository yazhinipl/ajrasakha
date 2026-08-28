import { Page, expect } from '@playwright/test';

export const MOCK_USER_STATE = {
  state: {
    user: {
      uid: 'mock-user-001',
      email: 'demo@ajrasakha.local',
      name: 'Demo User',
      avatar: '',
      role: 'admin',
    },
    firebaseUser: {
      uid: 'mock-user-001',
      email: 'demo@ajrasakha.local',
      displayName: 'Demo User',
    },
    isAuthenticated: true,
    loading: false,
    error: null,
  },
  version: 0,
};

/**
 * Ensures the page is authenticated as a farmer / demo user using local session state.
 */
export async function authenticateUser(page: Page) {
  await page.addInitScript((state) => {
    window.localStorage.setItem('auth-storage', JSON.stringify(state));
    window.localStorage.setItem('user-email', state.state.user.email);
    window.localStorage.setItem('user-id', state.state.user.uid);
    window.localStorage.setItem('playground_active_tab_demo@ajrasakha.local', 'upload');
  }, MOCK_USER_STATE);
}

/**
 * Performs a full interactive UI login through the /auth page.
 */
export async function loginViaUI(
  page: Page,
  email = 'demo@ajrasakha.local',
  password = 'password123'
) {
  await page.goto('/auth');
  await page.waitForLoadState('domcontentloaded');

  const emailInput = page.locator('input#email, input[name="email"]').first();
  await expect(emailInput).toBeVisible({ timeout: 10000 });

  await emailInput.fill(email);
  await page.locator('input#password, input[name="password"]').first().fill(password);
  await page.locator('button[type="submit"]').first().click();

  // Wait for navigation away from /auth to /home
  await page.waitForURL(/\/home/, { timeout: 10000 });
}

/**
 * Navigates to the Voice Recorder / Agents Interface tab on the playground page.
 */
export async function navigateToVoiceRecorder(page: Page) {
  await page.goto('/home');
  await page.waitForLoadState('domcontentloaded');

  if (page.url().includes('/auth')) {
    await loginViaUI(page);
  }

  const uploadTab = page.locator('button[value="upload"], [role="tab"][value="upload"]').first();
  if (await uploadTab.isVisible({ timeout: 2000 }).catch(() => false)) {
    await uploadTab.click().catch(() => {});
  }

  const input = page.getByPlaceholder('Your speech will appear here...').or(page.locator('textarea')).first();
  await expect(input).toBeVisible({ timeout: 15000 });
}

/**
 * Enters query text into the transcript input to trigger question generation.
 */
export async function enterQueryText(page: Page, text: string) {
  const input = page.getByPlaceholder('Your speech will appear here...').or(page.locator('textarea')).first();
  await expect(input).toBeVisible({ timeout: 10000 });
  await input.fill(text);
}


