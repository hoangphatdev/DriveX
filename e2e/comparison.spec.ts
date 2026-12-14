import { expect, test } from '@playwright/test';

test('guest can compare two public vehicles with a shared-province estimate', async ({ page }) => {
  await page.goto('/compare');

  await expect(page.getByRole('heading', { name: 'Chọn 2–3 xe để so sánh' })).toBeVisible();
  const choices = page.locator('button[aria-pressed]');
  await expect(choices.first()).toBeVisible();

  await page.getByRole('button', { name: /So sánh 2 xe/ }).click();

  await expect(page.getByRole('heading', { name: 'Kết quả so sánh' })).toBeVisible();
  await expect(page.getByText('Chi phí lăn bánh ước tính')).toBeVisible();
  await expect(page.locator('table tbody tr')).toHaveCount(6);
});

test('comparison requires at least two selected vehicles', async ({ page }) => {
  await page.goto('/compare');

  const choices = page.locator('button[aria-pressed="true"]');
  await expect(choices).toHaveCount(2);
  await choices.first().click();

  await expect(page.getByRole('button', { name: /So sánh 1 xe/ })).toBeDisabled();
});
