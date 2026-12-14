import { expect, test, type Page } from '@playwright/test';

async function login(page: Page, email: string): Promise<void> {
  await page.context().clearCookies();
  await page.goto('/auth');
  await page.getByLabel('Email *').fill(email);
  await page.getByLabel('Mật khẩu *').fill('DriveX@12345');
  await page.locator('form').getByRole('button', { name: 'Đăng nhập', exact: true }).click();
  await expect(page).toHaveURL(/\/profile$/);
}

async function sweep(page: Page, route: string): Promise<void> {
  await page.goto(route);
  await page.waitForLoadState('networkidle');

  const findings = await page.evaluate(() => {
    const problems: string[] = [];
    const controls = Array.from(
      document.querySelectorAll<HTMLElement>('button, a, input, select, textarea'),
    );
    for (const control of controls) {
      if (control.getClientRects().length === 0) continue;
      const labelledBy = control.getAttribute('aria-labelledby');
      const labelledByText = labelledBy
        ? (document.getElementById(labelledBy)?.textContent ?? '').trim()
        : '';
      const labels =
        'labels' in control && control.labels
          ? Array.from(control.labels)
              .map((label) => label.textContent ?? '')
              .join(' ')
              .trim()
          : '';
      const nestedAlt = Array.from(control.querySelectorAll('img'))
        .map((image) => image.getAttribute('alt') ?? '')
        .join(' ')
        .trim();
      const name = [
        control.getAttribute('aria-label') ?? '',
        labelledByText,
        labels,
        control.getAttribute('title') ?? '',
        control.textContent ?? '',
        nestedAlt,
      ]
        .join(' ')
        .trim();
      if (!name) {
        problems.push(`${control.tagName.toLowerCase()}[${control.className}] has no accessible name`);
      }
    }

    const images = Array.from(document.querySelectorAll<HTMLImageElement>('img'));
    for (const image of images) {
      if (image.getClientRects().length === 0) continue;
      if (!image.getAttribute('alt')?.trim()) {
        problems.push(`img[${image.src.slice(0, 80)}] has no alt text`);
      }
    }

    const overflow =
      Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) -
      window.innerWidth;
    if (overflow > 1) problems.push(`horizontal overflow of ${overflow}px`);
    return problems;
  });

  expect(findings, `Accessibility/overflow sweep failed on ${route}`).toEqual([]);
}

test('seller mutates listing status through the browser UI', async ({ page }) => {
  await login(page, 'contact@saigonpremiumauto.vn');
  await page.goto('/seller');

  const card = page
    .locator('article')
    .filter({ has: page.getByRole('button', { name: 'Giữ chỗ' }) })
    .first();
  await expect(card).toBeVisible();

  await card.getByRole('button', { name: 'Giữ chỗ' }).click();
  await expect(card.getByRole('button', { name: 'Bỏ giữ chỗ' })).toBeVisible();

  await card.getByRole('button', { name: 'Bỏ giữ chỗ' }).click();
  await expect(card.getByRole('button', { name: 'Giữ chỗ' })).toBeVisible();
});

test('admin requeues a report and approves the listing through the browser UI', async ({
  page,
}) => {
  // Ensure at least one OPEN report exists, even if earlier runs consumed the seed fixture.
  await login(page, 'tuan.nguyen@drivex.vn');
  const listingResponse = await page.request.get('/api/v1/listings?limit=50');
  const listings = (await listingResponse.json()) as { data: Array<{ id: string }> };
  let reportCreated = false;
  for (const listing of [...listings.data].reverse()) {
    const created = await page.request.post(`/api/v1/listings/${listing.id}/reports`, {
      data: { reasonCategory: 'STALE_SOLD' },
    });
    if (created.ok()) {
      reportCreated = true;
      break;
    }
  }
  expect(reportCreated).toBe(true);

  await login(page, 'admin@drivex.vn');
  await page.goto('/admin/reports');

  const reports = page.locator('main li');
  await expect(reports.first()).toBeVisible();
  const beforeReports = await reports.count();
  await page.getByRole('button', { name: 'Xử lý' }).first().click();
  const drawer = page.getByRole('dialog', { name: 'Chi tiết báo cáo' });
  await expect(drawer).toBeVisible();
  await drawer.getByRole('button', { name: 'Gửi lại duyệt' }).click();
  await expect(drawer).toBeHidden();
  await expect.poll(async () => reports.count()).toBe(beforeReports - 1);

  await page.goto('/admin');
  const queue = page.locator('article');
  await expect(queue.first()).toBeVisible();
  const before = await queue.count();
  expect(before).toBeGreaterThan(0);
  await page.getByRole('button', { name: 'Duyệt tin' }).first().click();
  await expect.poll(async () => queue.count()).toBe(before - 1);
});

test('guest screens pass the automated accessibility/overflow sweep at 375px', async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 812 });
  const response = await page.request.get('/api/v1/listings?limit=1');
  const body = (await response.json()) as { data: Array<{ id: string }> };
  const listingId = body.data[0]?.id;
  expect(listingId).toBeTruthy();

  await sweep(page, '/');
  await sweep(page, '/auth');
  await sweep(page, '/compare');
  await sweep(page, `/listings/${listingId}`);
});

test('authenticated screens pass the automated accessibility/overflow sweep at 375px', async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 812 });

  await login(page, 'tuan.nguyen@drivex.vn');
  await sweep(page, '/buyer');
  await sweep(page, '/chat');

  await page.goto('/auth');
  await login(page, 'admin@drivex.vn');
  await sweep(page, '/admin');
  await sweep(page, '/admin/reports');
  await sweep(page, '/admin/kyc-escrow');
});
