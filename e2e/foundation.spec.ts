import { expect, test } from '@playwright/test';

test('foundation shell loads real catalog data through the API', async ({ page }) => {
  await page.goto('/foundation');

  await expect(page.getByRole('heading', { level: 1 })).toContainText('Xe đã qua sử dụng');
  await expect(page.getByRole('heading', { name: 'Danh mục xe đang hoạt động' })).toBeVisible();
  await expect(page.getByText('Toyota', { exact: true })).toBeVisible();
  await expect(page.getByText('Mitsubishi', { exact: true })).toBeVisible();
  await expect(page.getByText('Online')).toBeVisible();
  await expect(page.getByText(/63 tỉnh thành/)).toBeVisible();
});
