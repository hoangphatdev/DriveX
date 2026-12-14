import { expect, test } from '@playwright/test';

test('buyer sees the unread price-drop badge and alert list', async ({ page }) => {
  await page.goto('/auth');
  await page.getByLabel('Email *').fill('tuan.nguyen@drivex.vn');
  await page.getByLabel('Mật khẩu *').fill('DriveX@12345');
  await page.locator('form').getByRole('button', { name: 'Đăng nhập', exact: true }).click();
  await expect(page).toHaveURL(/\/profile$/);

  await expect(page.getByLabel(/thông báo giảm giá chưa đọc/)).toBeVisible();

  await page.goto('/buyer');
  const alerts = page.getByRole('region', { name: 'Thông báo giảm giá' });
  await expect(alerts).toBeVisible();
  await expect(alerts.getByText('Mới')).toBeVisible();
  await expect(alerts.locator('li').first()).toContainText('→');
  await expect(alerts.getByRole('link').first()).toHaveAttribute('href', /\/listings\//);
});
