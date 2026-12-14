import { expect, test, type Page } from '@playwright/test';

async function login(page: Page, email: string): Promise<void> {
  await page.goto('/auth');
  await page.getByLabel('Email *').fill(email);
  await page.getByLabel('Mật khẩu *').fill('DriveX@12345');
  await page.locator('form').getByRole('button', { name: 'Đăng nhập', exact: true }).click();
  await expect(page).toHaveURL(/\/profile$/);
}

test('buyer and dealer exchange real-time messages on a listing thread', async ({ page, browser }) => {
  const buyerText = `Xin chào, xe còn xem được cuối tuần này không? ${Date.now()}`;
  const sellerText = `Dạ còn lịch xem xe, anh qua showroom nhé. ${Date.now()}`;

  await login(page, 'tuan.nguyen@drivex.vn');
  await page.goto('/');
  await page.locator('article').first().locator('h3 a').click();
  await expect(page).toHaveURL(/\/listings\/[0-9a-f-]+$/);

  await page.getByRole('button', { name: 'Nhắn tin với người bán' }).click();
  await expect(page).toHaveURL(/\/chat\/[0-9a-f-]+$/);
  await page.getByLabel('Nội dung tin nhắn').fill(buyerText);
  await page.getByRole('button', { name: 'Gửi', exact: true }).click();
  await expect(page.getByText(buyerText)).toBeVisible();

  const sellerContext = await browser.newContext();
  const sellerPage = await sellerContext.newPage();
  await login(sellerPage, 'sales@hoangnamauto.vn');
  await sellerPage.goto('/chat');
  await sellerPage.getByRole('link', { name: /Xe [0-9a-f]{8}/ }).first().click();
  await expect(sellerPage).toHaveURL(/\/chat\/[0-9a-f-]+$/);
  await expect(sellerPage.getByText(buyerText)).toBeVisible();

  await sellerPage.getByLabel('Nội dung tin nhắn').fill(sellerText);
  await sellerPage.getByRole('button', { name: 'Gửi', exact: true }).click();
  await expect(sellerPage.getByText(sellerText)).toBeVisible();

  // Buyer receives the dealer's reply over the same WebSocket session.
  await expect(page.getByText(sellerText)).toBeVisible();

  await sellerContext.close();
});
