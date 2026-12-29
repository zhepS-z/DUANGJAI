import { expect, test, type Page } from '@playwright/test';

test.use({ reducedMotion: 'reduce' } as object);
/** Fails on script errors, missing files and any attempt to reach an API. */
function watch(page: Page) {
  const problems: string[] = [];
  page.on('pageerror', (e) => problems.push(e.message));
  // A deep link is served through 404.html, so the document itself may be a 404
  page.on('response', (r) => { if (r.status() >= 400 && r.request().resourceType() !== 'document') problems.push(`${r.status()} ${r.url()}`); });
  page.on('request', (r) => { if (r.url().includes('/api/')) problems.push(`API call: ${r.url()}`); });
  return problems;
}

test('profile, table, reading, history, share and delete work without a server', async ({ page, browser }) => {
  test.setTimeout(90_000);
  const problems = watch(page);
  await page.goto('reading?mode=auto');
  await page.getByRole('button', { name: /^การงาน/ }).click();
  await page.getByRole('link', { name: /เพิ่มวันเกิดและ MBTI/ }).click();
  await page.getByLabel('ชื่อที่อยากให้เรียก').fill('ใบเฟิร์น');
  await page.getByLabel('วันเกิด').fill('1998-03-14');
  await page.getByLabel('MBTI').selectOption('INFP');
  await page.getByRole('button', { name: 'บันทึกข้อมูล' }).click();
  await page.getByRole('button', { name: /^ไพ่ชุดใหญ่/ }).click();
  await page.getByRole('button', { name: 'เข้าสู่โต๊ะไพ่' }).click();
  await page.getByRole('button', { name: 'สับไพ่' }).click();
  await page.getByRole('button', { name: 'อ่านความหมาย' }).click({ timeout: 60_000 });
  await expect(page.getByText('มุมของ MBTI').first()).toBeVisible();
  const summary = await page.locator('.result__head h1').innerText();
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.getByRole('button', { name: 'แชร์ลิงก์' }).click();
  await expect(page.getByText('คัดลอกลิงก์แล้ว')).toBeVisible();
  const link = await page.evaluate(() => navigator.clipboard.readText());

  await page.goto('history');
  await page.locator('.history a').click();
  await expect(page.locator('.result__head h1')).toHaveText(summary);
  await page.reload();
  await expect(page.locator('.result__head h1')).toHaveText(summary);

  const stranger = await (await browser.newContext()).newPage();
  await stranger.goto(link);
  await expect(stranger.locator('.result__head h1')).toHaveText(summary);
  await expect(stranger.getByText('ไพ่ชุดใหญ่ล้วน')).toBeVisible();
  await expect(stranger.locator('main')).not.toContainText(/ใบเฟิร์น|INFP|ราศี/);
  await stranger.goto(link.replace(/share\/.*/, 'share/love~five~nope'));
  await expect(stranger.getByText('ไม่พบข้อมูลนี้')).toBeVisible();

  await page.goto('settings');
  await page.getByRole('button', { name: 'ลบข้อมูลทั้งหมด' }).click();
  await page.getByRole('button', { name: 'ลบทั้งหมด', exact: true }).click();
  await expect(page.getByText('ลบข้อมูลทั้งหมดแล้ว')).toBeVisible();
  expect(await page.evaluate(() => JSON.stringify([localStorage, sessionStorage]))).not.toMatch(/ใบเฟิร์น|1998-03-14/);
  expect(problems).toEqual([]);
});

test('What If works without a server', async ({ page }) => {
  const problems = watch(page);
  await page.goto('what-if');
  await page.getByRole('button', { name: 'ดูเรื่องของสองคน' }).click();
  await page.locator('.scenario').first().click();
  await expect(page.locator('.outcome').getByText('ไพ่ชวนคิด')).toBeVisible();
  expect(problems).toEqual([]);
});

test('every page opens from a direct link with its images', async ({ page }) => {
  const problems = watch(page);
  for (const path of ['', 'reading', 'reading/love', 'mbti', 'mbti/INFJ', 'deck', 'history', 'settings']) {
    await page.goto(path);
    await expect(page.locator('main h1')).toBeAttached();
    await page.waitForLoadState('networkidle');
  }
  expect(problems).toEqual([]);
});
