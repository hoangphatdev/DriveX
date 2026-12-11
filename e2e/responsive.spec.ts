import { expect, test, type Page } from '@playwright/test';

async function login(page: Page, email: string, password: string) {
  await page.goto('/auth');
  await page.getByLabel('Email *').fill(email);
  await page.getByLabel('Mật khẩu *').fill(password);
  await page.locator('form').getByRole('button', { name: 'Đăng nhập', exact: true }).click();
  await expect(page).toHaveURL(/\/profile$/);
}

async function expectNoHorizontalOverflow(page: Page): Promise<void> {
  const overflow = await page.evaluate(() => ({
    innerWidth: window.innerWidth,
    docScrollWidth: document.documentElement.scrollWidth,
    bodyScrollWidth: document.body.scrollWidth,
  }));
  expect(overflow.docScrollWidth).toBeLessThanOrEqual(overflow.innerWidth + 1);
  expect(overflow.bodyScrollWidth).toBeLessThanOrEqual(overflow.innerWidth + 1);
}

async function expectAllImagesHaveAlt(page: Page): Promise<void> {
  const missingAlt = await page.evaluate(() =>
    Array.from(document.images)
      .filter((img) => !img.hasAttribute('alt'))
      .map((img) => img.currentSrc || img.src),
  );
  expect(missingAlt).toEqual([]);
}

test.use({ viewport: { width: 375, height: 812 } });

test('guest marketplace and listing detail fit mobile viewport with labelled media', async ({
  page,
}) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Xe đã qua sử dụng');
  await expectNoHorizontalOverflow(page);
  await expectAllImagesHaveAlt(page);

  const availableCard = page.locator('article').filter({ hasText: 'Đang bán' }).first();
  await availableCard.locator('h3 a').click();
  await expect(page.getByRole('heading', { name: 'Thông số kỹ thuật' })).toBeVisible();
  await expectNoHorizontalOverflow(page);
  await expectAllImagesHaveAlt(page);
});

test('auth page fits mobile viewport and keeps labelled controls', async ({ page }) => {
  await page.goto('/auth');
  await expect(page.getByRole('heading', { name: 'Đăng nhập', exact: true })).toBeVisible();
  await expect(page.getByLabel('Email *')).toBeVisible();
  await expect(page.getByLabel('Mật khẩu *')).toBeVisible();
  await expectNoHorizontalOverflow(page);
});

test('buyer dashboard fits mobile viewport', async ({ page }) => {
  await login(page, 'tuan.nguyen@drivex.vn', 'DriveX@12345');
  await page.goto('/buyer');
  await expect(page.getByRole('heading', { name: 'Xe đã lưu' })).toBeVisible();
  await expect(page.getByRole('button', { name: /Lịch hẹn/ })).toBeVisible();
  await expectNoHorizontalOverflow(page);
});

test('seller dashboard fits mobile viewport', async ({ page }) => {
  await login(page, 'contact@saigonpremiumauto.vn', 'DriveX@12345');
  await page.goto('/seller');
  await expect(page.getByRole('heading', { name: 'Quản lý tin đăng' })).toBeVisible();
  await page.getByRole('tab', { name: /Lịch hẹn đến/ }).click();
  await expect(page.getByRole('heading', { name: 'Lịch hẹn đến' })).toBeVisible();
  await expectNoHorizontalOverflow(page);
});

test('admin screens fit mobile viewport', async ({ page }) => {
  await login(page, 'admin@drivex.vn', 'DriveX@12345');

  await page.goto('/admin');
  await expect(page.getByRole('heading', { name: 'Kiểm duyệt tin đăng' })).toBeVisible();
  await expectNoHorizontalOverflow(page);

  await page.goto('/admin/master-data');
  await expect(
    page.getByRole('heading', { name: 'Danh mục & Biểu phí (Soft-Toggle)' }),
  ).toBeVisible();
  await expectNoHorizontalOverflow(page);
});
