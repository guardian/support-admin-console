import { expect, test } from '@playwright/test';
import { exitReorderModeIfActive, releaseEditModeIfActive } from '../test-list-helpers';

test.describe('Test/Campaign CRUD Tools (Epic, Header, Banner, Campaigns, etc.)', () => {
  test('Test list renders with status badges and is navigable', async ({ page }) => {
    // 1. Navigate to /epic-tests
    await page.goto('/epic-tests');
    const draft = page.getByRole('button', { name: /^Draft / }).first();
    const live = page.getByRole('button', { name: /^Live / }).first();
    await expect(draft).toBeVisible();
    await expect(live).toBeVisible();

    // 2. Click on a Draft test in the list
    await exitReorderModeIfActive(page);
    await draft.focus();
    await page.keyboard.press('Enter');
    await exitReorderModeIfActive(page);
    await releaseEditModeIfActive(page);
    await expect(page.getByRole('button', { name: 'Copy link' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Copy test' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Edit test' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Audit' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'New variant' })).toBeVisible();

    // 3. Click on a Live test in the list
    await live.focus();
    await page.keyboard.press('Enter');
    await expect(live).toBeVisible();
    await expect(page).toHaveURL('/epic-tests');
  });
});
