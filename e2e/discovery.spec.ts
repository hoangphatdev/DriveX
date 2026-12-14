import { expect, test } from '@playwright/test';

test('guest can search marketplace, view vehicle detail, and calculate on-road cost', async ({
  page,
}) => {
  await page.goto('/');

  await expect(page.getByRole('heading', { level: 1 })).toContainText('Xe đã qua sử dụng');
  const firstCard = page.locator('article').first();
  await expect(firstCard).toBeVisible();

  await firstCard.locator('h3 a').click();
  await expect(page).toHaveURL(/\/listings\/[0-9a-f-]+$/);
  await expect(page.getByRole('heading', { name: 'Thông số kỹ thuật' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Ước tính chi phí lăn bánh' })).toBeVisible();
  await expect(page.getByText('Tổng lăn bánh dự kiến')).toBeVisible();
});

test('buyer can save a car to wishlist and manage it in buyer dashboard', async ({ page }) => {
  await page.goto('/auth');
  await page.getByLabel('Email *').fill('tuan.nguyen@drivex.vn');
  await page.getByLabel('Mật khẩu *').fill('DriveX@12345');
  await page.locator('form').getByRole('button', { name: 'Đăng nhập', exact: true }).click();
  await expect(page).toHaveURL(/\/profile$/);

  await page.goto('/');
  const firstCard = page.locator('article').first();
  await expect(firstCard).toBeVisible();
  const title = (await firstCard.locator('h3 a').textContent())?.trim() ?? '';

  const saveButton = firstCard.getByRole('button', { name: /Lưu xe|Bỏ lưu xe/ });
  const saveLabel = (await saveButton.textContent())?.trim() ?? '';
  if (!saveLabel.startsWith('Bỏ lưu')) {
    await saveButton.click();
  }

  await page.goto('/buyer');
  await expect(page.getByRole('heading', { name: 'Xe đã lưu' })).toBeVisible();
  if (title) {
    const savedCard = page
      .locator('article')
      .filter({ has: page.getByRole('link', { name: title, exact: true }) })
      .last();
    await expect(savedCard).toBeVisible();
    await savedCard.getByRole('button', { name: `Bỏ lưu ${title}` }).click();
  }
});
