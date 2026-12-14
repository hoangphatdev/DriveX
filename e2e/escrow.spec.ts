import { expect, test } from '@playwright/test';

test('buyer places a deposit from listing detail and lands on escrow status', async ({ page }) => {
  await page.goto('/auth');
  await page.getByLabel('Email *').fill('tuan.nguyen@drivex.vn');
  await page.getByLabel('Mật khẩu *').fill('DriveX@12345');
  await page.locator('form').getByRole('button', { name: 'Đăng nhập', exact: true }).click();
  await expect(page).toHaveURL(/\/profile$/);

  const listingsRes = await page.request.get('/api/v1/listings?limit=50');
  const listingsBody = (await listingsRes.json()) as {
    data: Array<{ id: string; seller: { name: string } }>;
  };
  const verifiedListing = listingsBody.data.find((item) => item.seller.name.includes('Hoang Nam'));
  expect(verifiedListing).toBeTruthy();

  await page.goto(`/listings/${verifiedListing!.id}`);
  await expect(page).toHaveURL(/\/listings\/[0-9a-f-]+$/);

  await page.getByRole('button', { name: 'Đặt cọc giữ xe (ký quỹ)' }).click();
  const dialog = page.getByRole('dialog', { name: 'Đặt cọc giữ xe' });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByText('Thanh toán thử nghiệm (sandbox)')).toBeVisible();

  await dialog.getByRole('button', { name: 'Xác nhận đặt cọc' }).click();
  await expect(page).toHaveURL(/\/deposits\/[0-9a-f-]+$/);
  await expect(page.getByRole('heading', { name: 'Trạng thái ký quỹ (escrow)' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Đang giữ ký quỹ' })).toBeVisible();
});

test('admin can open the KYC and escrow console', async ({ page }) => {
  await page.goto('/auth');
  await page.getByLabel('Email *').fill('admin@drivex.vn');
  await page.getByLabel('Mật khẩu *').fill('DriveX@12345');
  await page.locator('form').getByRole('button', { name: 'Đăng nhập', exact: true }).click();
  await expect(page).toHaveURL(/\/profile$/);

  await page.goto('/admin/kyc-escrow');
  await expect(page.getByRole('heading', { name: 'KYC & ký quỹ' })).toBeVisible();
  await expect(page.getByRole('heading', { name: /Chờ duyệt KYC/ })).toBeVisible();
  await expect(page.getByRole('heading', { name: /Đang giữ ký quỹ/ })).toBeVisible();
});
