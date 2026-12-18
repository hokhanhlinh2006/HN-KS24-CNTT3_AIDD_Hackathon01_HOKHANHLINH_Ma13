const { test, expect } = require('@playwright/test');
const { execSync } = require('child_process');
const path = require('path');

const SCREENSHOTS_DIR = path.resolve(__dirname, '../screenshots');

function queryMysql(sql) {
  return execSync(
    `mysql -h 127.0.0.1 -P 3307 -u root -N -B deskhub_db -e "${sql.replace(/"/g, '\\"')}"`,
    { encoding: 'utf8' }
  ).trim();
}

test.describe('DeskHub Booking E2E Browser QA', () => {

  test('Full E2E flow: A. Bookings/Filters, B. Check-in, C. Extend/History, D. Checkout, E. Monthly Report, 3-way DB check, Responsive', async ({ page }) => {
    const pageErrors = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    await expect(page.locator('.meta').first()).toContainText('2026-12-15');

    const bookingRows = page.locator('table').last().locator('tbody tr');
    // Wait until initial 22 bookings load
    const bookingsTable = page.locator('.card', { hasText: 'Danh sách đơn thuê chỗ' }).locator('table');
    await expect(bookingsTable.locator('tbody tr')).toHaveCount(22);

    // A. Search & Filters
    const searchInput = page.getByPlaceholder('Tìm tên khách');
    await searchInput.fill('bui');
    await expect(bookingsTable.locator('tbody tr')).toHaveCount(2);

    await searchInput.fill('  bui  ');
    await expect(bookingsTable.locator('tbody tr')).toHaveCount(2);

    const statusSelect = page.locator('.filter-row select').nth(0);
    const zoneTypeSelect = page.locator('.filter-row select').nth(1);

    await statusSelect.selectOption('ACTIVE');
    await zoneTypeSelect.selectOption('QUIET');
    await expect(bookingsTable.locator('tbody tr')).toHaveCount(1);
    await expect(bookingsTable.locator('tbody tr').first()).toContainText('Bui Thanh Mai');

    await searchInput.fill('Khong Ton Tai 999');
    // Check empty state
    await expect(bookingsTable.locator('tbody tr', { hasText: 'Bui Thanh Mai' })).toHaveCount(0);
    await expect(bookingsTable).toContainText('Không tìm thấy đơn nào phù hợp.');

    await page.screenshot({ path: path.join(SCREENSHOTS_DIR, '01-filters-and-empty.png'), fullPage: true });

    // Reset filters
    await statusSelect.selectOption('');
    await zoneTypeSelect.selectOption('');
    await searchInput.fill('');
    await expect(bookingsTable.locator('tbody tr')).toHaveCount(22);

    // Test individual zoneType filters
    await zoneTypeSelect.selectOption('PRIVATE');
    await expect(bookingsTable.locator('tbody tr')).toHaveCount(5);
    await zoneTypeSelect.selectOption('OPEN');
    await expect(bookingsTable.locator('tbody tr')).toHaveCount(9);
    await zoneTypeSelect.selectOption('');
    await expect(bookingsTable.locator('tbody tr')).toHaveCount(22);

    // B. Check-in
    const row2 = bookingsTable.locator('tbody tr').filter({ hasText: 'Tran Quoc Bao' }).first();
    await row2.getByRole('button', { name: 'Check-in' }).click();
    await expect(page.locator('.banner.err')).toContainText('Check-in is only allowed during the booking period');

    const row1 = bookingsTable.locator('tbody tr').filter({ hasText: 'Nguyen Minh Anh' }).first();
    await row1.getByRole('button', { name: 'Check-in' }).click();
    await expect(page.locator('.banner.ok')).toContainText('Check-in thành công đơn #1');
    await expect(row1).toContainText('Đang ngồi');
    await page.screenshot({ path: path.join(SCREENSHOTS_DIR, '02-checkin-success.png'), fullPage: true });

    // C. Extension & History
    // Extend #8 (endDate=2026-12-15 == TODAY) by 5 days -> 750,000 VND
    const row8 = bookingsTable.locator('tbody tr').filter({ hasText: 'Bui Thanh Mai' }).first();
    await row8.getByRole('button', { name: 'Gia hạn' }).click();
    await page.locator('.highlight input[type="number"]').fill('5');
    await page.getByRole('button', { name: 'Xác nhận gia hạn' }).click();
    await expect(page.locator('.banner.ok')).toContainText('750.000 VND');
    await expect(row8).toContainText('2026-12-20');

    // Extend #10 by 6 days (5*100k + 1*70k = 570,000 VND)
    const row10 = bookingsTable.locator('tbody tr').filter({ hasText: 'Ngo Bao Chau' }).first();
    await row10.getByRole('button', { name: 'Gia hạn' }).click();
    await page.locator('.highlight input[type="number"]').fill('6');
    await page.getByRole('button', { name: 'Xác nhận gia hạn' }).click();
    await expect(page.locator('.banner.ok')).toContainText('570.000 VND');

    // Extend #1 (15d held) by 1 day -> ok; then by 10 days -> >20 days error
    await row1.getByRole('button', { name: 'Gia hạn' }).click();
    await page.locator('.highlight input[type="number"]').fill('1');
    await page.getByRole('button', { name: 'Xác nhận gia hạn' }).click();
    await expect(page.locator('.banner.ok')).toContainText('Gia hạn đơn #1 thành công');

    await row1.getByRole('button', { name: 'Gia hạn' }).click();
    await page.locator('.highlight input[type="number"]').fill('10');
    await page.getByRole('button', { name: 'Xác nhận gia hạn' }).click();
    await expect(page.locator('.banner.err')).toContainText('Customer would hold more than 20 days of bookings');
    await page.getByRole('button', { name: 'Đóng', exact: true }).click();

    // Extend #9 (already 3 extensions) -> 4th extension error
    const row9 = bookingsTable.locator('tbody tr').filter({ hasText: 'Dang Quang Vinh' }).first();
    await row9.getByRole('button', { name: 'Gia hạn' }).click();
    await page.locator('.highlight input[type="number"]').fill('1');
    await page.getByRole('button', { name: 'Xác nhận gia hạn' }).click();
    await expect(page.locator('.banner.err')).toContainText('Maximum extension limit (3) reached');
    await page.getByRole('button', { name: 'Đóng', exact: true }).click();

    // Extend #3 (Zone 5, seatCount=1) by 1 day -> ok; then by 1 day -> zone full (409)
    const row3 = bookingsTable.locator('tbody tr').filter({ hasText: 'Pham Gia Huy' }).first();
    await row3.getByRole('button', { name: 'Gia hạn' }).click();
    await page.locator('.highlight input[type="number"]').fill('1');
    await page.getByRole('button', { name: 'Xác nhận gia hạn' }).click();
    await expect(page.locator('.banner.ok')).toContainText('Gia hạn đơn #3 thành công');

    await row3.getByRole('button', { name: 'Gia hạn' }).click();
    await page.locator('.highlight input[type="number"]').fill('1');
    await page.getByRole('button', { name: 'Xác nhận gia hạn' }).click();
    await expect(page.locator('.banner.err')).toContainText('The zone has no free seat on at least one day of the extension period');
    await page.getByRole('button', { name: 'Đóng', exact: true }).click();

    // Reload page and verify history for #8 persists from MySQL
    await page.reload();
    await expect(bookingsTable.locator('tbody tr')).toHaveCount(22);
    const row8AfterReload = bookingsTable.locator('tbody tr').filter({ hasText: 'Bui Thanh Mai' }).first();
    await row8AfterReload.getByRole('button', { name: 'Lịch sử' }).click();
    const historyCard = page.locator('.card', { hasText: 'Lịch sử gia hạn đơn #8' });
    await expect(historyCard).toContainText('2026-12-15');
    await expect(historyCard).toContainText('2026-12-20');
    await expect(historyCard).toContainText('750.000 VND');
    await page.screenshot({ path: path.join(SCREENSHOTS_DIR, '03-extension-history-after-reload.png'), fullPage: true });
    await page.getByRole('button', { name: 'Đóng lịch sử' }).click();

    // D. Checkout
    // #5 (1 day overstay, cardReturned = true)
    const row5 = bookingsTable.locator('tbody tr').filter({ hasText: 'Vo Lan Chi' }).first();
    await row5.getByRole('button', { name: 'Trả chỗ' }).click();
    await page.getByRole('button', { name: 'Xác nhận trả chỗ' }).click();
    await expect(page.locator('.banner.ok')).toContainText('Hoàn cọc: 100.000 VND');
    await expect(row5).toContainText('Đã trả chỗ');
    await expect(row5.getByRole('button', { name: 'Gia hạn' })).toHaveCount(0);
    await expect(row5.getByRole('button', { name: 'Check-in' })).toHaveCount(0);

    // #6 (5 days overstay -> capped 3d, lost card = 200k -> extraCharge = 240k)
    const row6 = bookingsTable.locator('tbody tr').filter({ hasText: 'Hoang Duc Anh' }).first();
    await row6.getByRole('button', { name: 'Trả chỗ' }).click();
    await page.locator('.highlight input[type="radio"]').nth(1).check();
    await page.getByRole('button', { name: 'Xác nhận trả chỗ' }).click();
    await expect(page.locator('.banner.ok')).toContainText('Thu thêm: 240.000 VND');
    await expect(row6).toContainText('Đã trả chỗ');
    await page.screenshot({ path: path.join(SCREENSHOTS_DIR, '04-checkout-result.png'), fullPage: true });

    // E. Monthly Report
    const reportCard = page.locator('.card', { hasText: 'Báo cáo doanh thu theo tháng' });
    const monthInput = reportCard.locator('input[type="text"]');
    await monthInput.fill('2026-11');
    await reportCard.getByRole('button', { name: 'Xem báo cáo' }).click();
    await expect(reportCard).toContainText('1.340.000 VND');
    await expect(reportCard).toContainText('750.000 VND');
    await expect(reportCard).toContainText('2.100.000 VND');
    await expect(reportCard).toContainText('4.190.000 VND');
    await page.screenshot({ path: path.join(SCREENSHOTS_DIR, '05-monthly-report.png'), fullPage: true });

    await monthInput.fill('2026-01');
    await reportCard.getByRole('button', { name: 'Xem báo cáo' }).click();
    await expect(reportCard).toContainText('Tổng cộng (2026-01)');

    await monthInput.fill('2026-13');
    await reportCard.getByRole('button', { name: 'Xem báo cáo' }).click();
    await expect(page.locator('.banner.err')).toContainText('month is not a valid calendar month');

    // 3-Way Data Verification (UI vs API vs MySQL)
    const apiRes = await page.request.get('/api/bookings/8');
    const apiJson = await apiRes.json();
    expect(apiJson.booking.endDate).toBe('2026-12-20');
    expect(apiJson.booking.extensionFee).toBe(750000);
    expect(apiJson.history.length).toBe(1);

    const dbRow8 = queryMysql('SELECT status, end_date, extension_fee FROM bookings WHERE id = 8;');
    expect(dbRow8).toBe('ACTIVE\t2026-12-20\t750000');

    const dbRow6 = queryMysql('SELECT status, overstay_fee, card_fee, refund_amount, extra_charge FROM bookings WHERE id = 6;');
    expect(dbRow6).toBe('COMPLETED\t540000\t200000\t0\t240000');

    // Responsive checks: Desktop 1440x900, Tablet 768x1024, Mobile 390x844
    for (const vp of [
      { name: '06-desktop-1440x900', width: 1440, height: 900 },
      { name: '07-tablet-768x1024', width: 768, height: 1024 },
      { name: '08-mobile-390x844', width: 390, height: 844 },
    ]) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(150);
      await page.screenshot({ path: path.join(SCREENSHOTS_DIR, `${vp.name}.png`), fullPage: true });
      const overflow = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
      }));
      expect(overflow.scrollWidth, `${vp.name} horizontal overflow`).toBeLessThanOrEqual(overflow.innerWidth);
    }

    expect(pageErrors).toEqual([]);
  });
});
