import { expect, test, type Page } from '@playwright/test';

async function login(page: Page, email: string, password: string) {
  await page.goto('/auth');
  await page.getByLabel('Email *').fill(email);
  await page.getByLabel('Mật khẩu *').fill(password);
  await page.locator('form').getByRole('button', { name: 'Đăng nhập', exact: true }).click();
  await expect(page).toHaveURL(/\/profile$/);
}

test('dealer opens the seller dashboard with KPIs and own inventory', async ({ page }) => {
  await login(page, 'contact@saigonpremiumauto.vn', 'DriveX@12345');

  await page.getByRole('link', { name: 'Kênh người bán' }).click();
  await expect(page).toHaveURL(/\/seller$/);
  await expect(page.getByRole('heading', { name: 'Quản lý tin đăng' })).toBeVisible();
  await expect(page.getByText('Kênh người bán · SCR-06')).toBeVisible();

  const kpis = ['Tổng tin đăng', 'Đang bán', 'Đã giữ chỗ', 'Chờ duyệt', 'Đã bán'];
  const kpiStrip = page.locator('section').filter({ hasText: 'Tổng tin đăng' }).first();
  for (const label of kpis) {
    await expect(kpiStrip.getByText(label, { exact: true })).toBeVisible();
  }

  await expect(page.getByRole('heading', { name: 'Xe của tôi' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Đăng xe mới' })).toBeVisible();
  await expect(page.locator('article').first()).toBeVisible();
});

test('listing form filters models by make and blocks submission without required data', async ({
  page,
}) => {
  await login(page, 'contact@saigonpremiumauto.vn', 'DriveX@12345');
  await page.goto('/seller/listings/new');

  await expect(page.getByRole('heading', { name: 'Đăng xe đã qua sử dụng' })).toBeVisible();
  await expect(page.getByText('1. Thông tin xe')).toBeVisible();
  await expect(page.getByText('3. Ảnh xe (3–15 ảnh)')).toBeVisible();

  await page.getByLabel('Hãng xe *').selectOption({ label: 'Mazda' });
  const modelSelect = page.getByLabel('Dòng xe *');
  await expect(modelSelect.locator('option', { hasText: 'CX-5' })).toHaveCount(1);
  await expect(modelSelect.locator('option', { hasText: 'Camry' })).toHaveCount(0);

  await page.getByRole('button', { name: 'Gửi duyệt', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('Vui lòng nhập tiêu đề tin đăng.');
  await expect(page).toHaveURL(/\/seller\/listings\/new$/);
});

test('buyer cannot access the seller workspace', async ({ page }) => {
  await login(page, 'tuan.nguyen@drivex.vn', 'DriveX@12345');
  await page.goto('/seller');

  await expect(page.getByRole('heading', { name: 'Khu vực dành cho người bán' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Về trang chủ' })).toBeVisible();
});
