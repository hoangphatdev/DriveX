import { expect, test } from '@playwright/test';

async function login(page: import('@playwright/test').Page, email: string, password: string) {
  await page.goto('/auth');
  await page.getByLabel('Email *').fill(email);
  await page.getByLabel('Mật khẩu *').fill(password);
  await page.locator('form').getByRole('button', { name: 'Đăng nhập', exact: true }).click();
  await expect(page).toHaveURL(/\/profile$/);
}

test('buyer can log in, view the profile, and log out', async ({ page }) => {
  await login(page, 'tuan.nguyen@drivex.vn', 'DriveX@12345');

  await expect(page.getByRole('heading', { name: 'Minh Tuan Nguyen' })).toBeVisible();
  await expect(page.getByText('Người mua').first()).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Hồ sơ cá nhân' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Đổi mật khẩu' })).toBeVisible();
  await expect(page.getByLabel('Số điện thoại')).toHaveValue('0908456789');

  await page.getByRole('button', { name: 'Đăng xuất' }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole('link', { name: 'Đăng nhập' })).toBeVisible();
});

test('dealer profile links to the public storefront with public-only inventory', async ({
  page,
}) => {
  await login(page, 'contact@saigonpremiumauto.vn', 'DriveX@12345');

  await expect(page.getByRole('heading', { name: 'Duc Minh Vo' })).toBeVisible();
  await expect(page.getByText('Đại lý / Showroom').first()).toBeVisible();

  await page.getByRole('link', { name: 'Xem cửa hàng công khai' }).click();
  await expect(page).toHaveURL(/\/sellers\/[0-9a-f-]+$/);
  await expect(page.getByRole('heading', { name: 'Saigon Premium Auto' })).toBeVisible();
  await expect(page.getByRole('heading', { name: /Xe đang bán/ })).toBeVisible();

  const cards = page.locator('article');
  await expect(cards.first()).toBeVisible();
  await expect(cards.first().getByText('Đang bán')).toBeVisible();
  await expect(page.getByText('Đã bán', { exact: true })).toHaveCount(0);
});

test('registration shows required dealership fields when the dealer role is chosen', async ({
  page,
}) => {
  await page.goto('/auth?mode=register');

  await expect(page.getByRole('heading', { name: 'Tạo tài khoản mới' })).toBeVisible();
  await page.getByRole('radio', { name: /Đại lý \/ Showroom/ }).check();

  await expect(page.getByPlaceholder('Tên showroom *')).toBeVisible();
  await expect(page.getByPlaceholder('Địa chỉ showroom *')).toBeVisible();
});
