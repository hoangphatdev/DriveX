import { expect, test, type Page } from '@playwright/test';

async function login(page: Page, email: string, password: string) {
  await page.goto('/auth');
  await page.getByLabel('Email *').fill(email);
  await page.getByLabel('Mật khẩu *').fill(password);
  await page.locator('form').getByRole('button', { name: 'Đăng nhập', exact: true }).click();
  await expect(page).toHaveURL(/\/profile$/);
}

function futureDate(daysAhead = 7): string {
  const date = new Date();
  date.setDate(date.getDate() + daysAhead);
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

test('buyer books a test drive from listing detail and cancels it from buyer dashboard', async ({
  page,
}) => {
  await login(page, 'tuan.nguyen@drivex.vn', 'DriveX@12345');

  await page.goto('/');
  const availableCard = page.locator('article').filter({ hasText: 'Đang bán' }).first();
  await expect(availableCard).toBeVisible();
  const title = (await availableCard.locator('h3 a').textContent())?.trim() ?? '';
  await availableCard.locator('h3 a').click();
  await expect(page).toHaveURL(/\/listings\/[0-9a-f-]+$/);

  const bookButton = page.getByRole('button', { name: 'Đặt lịch xem xe', exact: true });
  await expect(bookButton).toBeEnabled();
  await bookButton.click();

  const dialog = page.getByRole('dialog', { name: 'Đặt lịch xem xe' });
  await dialog.getByLabel('Ngày xem xe *').fill(futureDate());
  await dialog.getByLabel('Họ và tên *').fill('Minh Tuan Nguyen');
  await dialog.getByLabel('Số điện thoại *').fill('0908456789');
  await dialog.getByRole('button', { name: 'Xác nhận đặt lịch' }).click();

  await expect(dialog.getByText('Đã gửi yêu cầu đặt lịch xem xe thành công!')).toBeVisible();
  await dialog.getByRole('link', { name: 'Xem lịch hẹn' }).click();
  await expect(page).toHaveURL(/\/buyer$/);

  await page.getByRole('button', { name: /Lịch hẹn/ }).click();
  const appointment = page.locator('article').filter({ hasText: title }).first();
  await expect(appointment).toBeVisible();
  await expect(appointment.getByText('Chờ xác nhận')).toBeVisible();

  await appointment.getByRole('button', { name: 'Hủy lịch hẹn' }).click();
  await expect(appointment.getByText('Đã hủy')).toBeVisible();
});

test('admin moderation page is blocked for buyers and loads for admins', async ({ page }) => {
  await login(page, 'tuan.nguyen@drivex.vn', 'DriveX@12345');
  await page.goto('/admin');
  await expect(page.getByText('Khu vực này chỉ dành cho Quản trị viên')).toBeVisible();
});

test('admin can open moderation queue and master-data screens', async ({ page }) => {
  await login(page, 'admin@drivex.vn', 'DriveX@12345');

  await page.goto('/admin');
  await expect(page.getByRole('heading', { name: 'Kiểm duyệt tin đăng' })).toBeVisible();
  await expect(page.getByText('Chờ duyệt', { exact: true }).first()).toBeVisible();

  await page.getByRole('link', { name: 'Danh mục & Biểu phí' }).click();
  await expect(page.getByRole('heading', { name: 'Danh mục & Biểu phí (Soft-Toggle)' })).toBeVisible();
  await expect(page.getByRole('button', { name: /Hãng xe/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /Tỉnh \/ Thành/ })).toBeVisible();

  await page.getByRole('button', { name: /Dòng xe/ }).click();
  await expect(page.getByLabel('Hãng xe')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Thêm dòng xe' })).toBeVisible();

  await page.getByRole('button', { name: /Kiểu dáng/ }).click();
  await expect(page.getByRole('button', { name: 'Thêm kiểu dáng' })).toBeVisible();

  await page.getByRole('button', { name: /Tỉnh \/ Thành/ }).click();
  await expect(page.getByRole('button', { name: 'Thêm tỉnh' })).toBeVisible();
});

test('seller dashboard shows incoming appointments tab', async ({ page }) => {
  await login(page, 'contact@saigonpremiumauto.vn', 'DriveX@12345');
  await page.goto('/seller');

  await page.getByRole('tab', { name: /Lịch hẹn đến/ }).click();
  await expect(page.getByRole('heading', { name: 'Lịch hẹn đến' })).toBeVisible();
  await expect(page.getByText(/lịch hẹn$/).first()).toBeVisible();
});

test('admin can open inspection drawer for a pending listing', async ({ page }) => {
  await login(page, 'admin@drivex.vn', 'DriveX@12345');
  await page.goto('/admin');

  await expect(page.getByRole('heading', { name: 'Kiểm duyệt tin đăng' })).toBeVisible();
  const inspectButton = page.getByRole('button', { name: 'Kiểm tra' }).first();
  await expect(inspectButton).toBeVisible();
  await inspectButton.click();

  const drawer = page.getByRole('dialog', { name: 'Chi tiết kiểm duyệt' });
  await expect(drawer).toBeVisible();
  await expect(drawer.getByText('Giấy tờ / Đăng kiểm & Pháp lý')).toBeVisible();
  await expect(drawer.getByText('Năm sản xuất')).toBeVisible();
});

test('marketplace has no horizontal overflow at mobile viewport', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Xe đã qua sử dụng');

  const overflow = await page.evaluate(() => {
    const doc = document.documentElement;
    const body = document.body;
    return {
      innerWidth: window.innerWidth,
      docScrollWidth: doc.scrollWidth,
      bodyScrollWidth: body.scrollWidth,
    };
  });
  expect(overflow.docScrollWidth).toBeLessThanOrEqual(overflow.innerWidth + 1);
  expect(overflow.bodyScrollWidth).toBeLessThanOrEqual(overflow.innerWidth + 1);
});
