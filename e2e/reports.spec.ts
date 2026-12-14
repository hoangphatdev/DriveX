import { expect, test } from '@playwright/test';

test('buyer can open the listing report modal with mandatory reason categories', async ({
  page,
}) => {
  await page.goto('/auth');
  await page.getByLabel('Email *').fill('tuan.nguyen@drivex.vn');
  await page.getByLabel('Mật khẩu *').fill('DriveX@12345');
  await page.locator('form').getByRole('button', { name: 'Đăng nhập', exact: true }).click();
  await expect(page).toHaveURL(/\/profile$/);

  const response = await page.request.get('/api/v1/listings?limit=50');
  const body = (await response.json()) as { data: Array<{ id: string }> };
  const listingId = body.data.at(-1)?.id;
  expect(listingId).toBeTruthy();

  await page.goto(`/listings/${listingId}`);
  await page.getByRole('button', { name: 'Báo cáo tin đăng' }).click();

  const dialog = page.getByRole('dialog', { name: 'Báo cáo tin đăng' });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('radio')).toHaveCount(3);
  await dialog.getByRole('button', { name: 'Đóng', exact: true }).click();
  await expect(dialog).toBeHidden();
});

test('admin can open the report queue and inspect a report', async ({ page }) => {
  await page.goto('/auth');
  await page.getByLabel('Email *').fill('admin@drivex.vn');
  await page.getByLabel('Mật khẩu *').fill('DriveX@12345');
  await page.locator('form').getByRole('button', { name: 'Đăng nhập', exact: true }).click();
  await expect(page).toHaveURL(/\/profile$/);

  await page.goto('/admin/reports');
  await expect(page.getByRole('heading', { name: 'Hàng đợi báo cáo' })).toBeVisible();

  const processButton = page.getByRole('button', { name: 'Xử lý' }).first();
  if ((await processButton.count()) === 0) return;
  await processButton.click();

  const drawer = page.getByRole('dialog', { name: 'Chi tiết báo cáo' });
  await expect(drawer).toBeVisible();
  await expect(drawer.getByRole('button', { name: 'Bỏ qua' })).toBeVisible();
  await expect(drawer.getByRole('button', { name: 'Gửi lại duyệt' })).toBeVisible();
  await expect(drawer.getByRole('button', { name: 'Từ chối tin' })).toBeVisible();
  await drawer.getByRole('button', { name: 'Đóng', exact: true }).click();
});
