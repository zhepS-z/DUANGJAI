import { expect, test, type Page } from '@playwright/test';

test.use({ reducedMotion: 'reduce' } as object);

const drawn = [['major-17', 'upright'], ['cups-02', 'reversed'], ['major-13', 'upright'], ['swords-10', 'upright'], ['major-19', 'reversed']].map(([cardId, orientation]) => ({ cardId, orientation }));
/** Skips the table, which table.spec.ts covers. */
const withSpread = (page: Page, state: object = {}) =>
  page.addInitScript((s) => { if (!sessionStorage.getItem('duangjai-reading')) sessionStorage.setItem('duangjai-reading', JSON.stringify({ state: s, version: 0 })); }, { mode: 'pick', topic: 'career', cards: drawn, ...state });
const people = (page: Page) => ({ self: page.getByRole('group', { name: 'คุณ', exact: true }), other: page.getByRole('group', { name: 'อีกฝ่าย', exact: true }) });

test('profile, automatic draw, result, save, history, share and delete', async ({ page, browser }) => {
  test.setTimeout(120_000);
  await page.goto('/reading?mode=auto');
  await page.getByRole('link', { name: 'ใส่ข้อมูลเพื่อปรับคำอ่าน' }).click();
  await page.getByLabel('ชื่อที่อยากให้เรียก').fill('ใบเฟิร์น');
  await page.getByLabel('วันเกิด').fill('1998-03-14');
  await page.getByLabel('MBTI').selectOption('INFP');
  await page.getByRole('button', { name: 'บันทึกข้อมูล' }).click();
  await expect(page.getByText('คำอ่านจะปรับตามวันเกิด และ INFP')).toBeVisible();
  await page.getByRole('button', { name: /^ให้สำรับเลือก|ระบบสุ่ม/ }).click();
  await page.getByRole('button', { name: /^การงาน/ }).click();
  await page.getByRole('button', { name: 'ไปที่โต๊ะไพ่' }).click();
  await page.getByRole('button', { name: 'สับไพ่' }).click();
  await page.getByRole('button', { name: 'อ่านความหมาย' }).click({ timeout: 60_000 });

  await expect(page.locator('.result__card')).toHaveCount(5);
  await expect(page.getByText('มุมของ MBTI').first()).toBeVisible();
  await page.getByRole('button', { name: 'บันทึกคำอ่าน' }).click();
  await expect(page.getByRole('button', { name: 'บันทึกแล้ว' })).toBeDisabled();
  const summary = await page.locator('.result__head h1').innerText();

  await page.goto('/history');
  await expect(page.locator('.history li')).toHaveCount(1);
  await page.locator('.history a').click();
  await expect(page.locator('.result__head h1')).toHaveText(summary);
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.getByRole('button', { name: 'แชร์ลิงก์' }).click();
  await expect(page.getByText('คัดลอกลิงก์แล้ว')).toBeVisible();
  const url = await page.evaluate(() => navigator.clipboard.readText());

  const stranger = await (await browser.newContext()).newPage();
  await stranger.goto(url);
  await expect(stranger.locator('.result__card')).toHaveCount(5);
  await expect(stranger.locator('main')).not.toContainText(/ใบเฟิร์น|INFP|ราศี/);

  await page.getByRole('button', { name: 'เลิกแชร์' }).click();
  await expect(page.getByText('ปิดลิงก์แล้ว')).toBeVisible();
  await stranger.reload();
  await expect(stranger.getByText('ไม่พบข้อมูลนี้')).toBeVisible();

  await page.goto('/settings');
  await page.getByRole('button', { name: 'ลบข้อมูลทั้งหมด' }).click();
  await page.getByRole('button', { name: 'ลบทั้งหมด', exact: true }).click();
  await expect(page.getByText('ลบข้อมูลทั้งหมดแล้ว')).toBeVisible();
  await page.goto('/history');
  await expect(page.getByText('ยังไม่มีคำอ่านที่บันทึกไว้')).toBeVisible();
});

test('relationship reading uses both people and the relationship spread', async ({ page }) => {
  await page.goto('/reading/love');
  const { self, other } = people(page);
  await page.getByRole('button', { name: 'คนรักเก่า' }).click();
  await self.getByLabel('วันเกิด').fill('1998-03-14');
  await other.getByLabel('ชื่อ').fill('ต้น');
  await other.getByLabel('MBTI').selectOption('ESTJ');
  await page.getByRole('button', { name: 'ไปที่โต๊ะไพ่' }).click();
  await expect(page.getByText('นึกถึงคนสองคน')).toBeVisible();
  await page.evaluate((cards) => { const s = JSON.parse(sessionStorage.getItem('duangjai-reading')!); s.state.cards = cards; sessionStorage.setItem('duangjai-reading', JSON.stringify(s)); }, drawn);
  await page.goto('/result');
  await expect(page.getByRole('heading', { name: 'เรื่องของคนสองคน' })).toBeVisible();
  await expect(page.locator('.people')).toContainText('ต้น');
  await expect(page.locator('.sections').first().locator('section')).toHaveCount(7);
});

test('settings remove MBTI and birth context from the reading', async ({ page }) => {
  await page.request.put('/api/profile', { data: { displayName: null, birthDate: '1998-03-14', birthTime: null, mbti: 'INFP' } });
  await withSpread(page);
  await page.goto('/result');
  await expect(page.getByText('มุมของ MBTI').first()).toBeVisible();
  await page.goto('/settings');
  await page.getByRole('switch', { name: /ใช้ MBTI/ }).click();
  await page.getByRole('switch', { name: /วันเกิด/ }).click();
  await page.goto('/result');
  await expect(page.locator('.result__card')).toHaveCount(5);
  await expect(page.locator('main')).not.toContainText(/มุมของ MBTI|สัญลักษณ์วันเกิด/);
});

test('MBTI pages cover sixteen types, four topics and comparison', async ({ page }) => {
  await page.goto('/mbti');
  await expect(page.locator('.type')).toHaveCount(16);
  await page.getByLabel('แบบแรก').selectOption('ISTJ');
  await expect(page.locator('.sections')).toContainText('ISTJ');
  await page.locator('.type', { hasText: 'ENTP' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('ENTP');
  for (const name of ['การงาน', 'จุดแข็งและจุดอ่อน', 'การเติบโต', 'ความรัก']) {
    await page.getByRole('button', { name, exact: true }).click();
    await expect(page.getByRole('button', { name, exact: true })).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('.type__detail dl')).toHaveCount(1);
  }
  await page.getByRole('button', { name: 'จับคู่กับไพ่ใบอื่น' }).click();
  await expect(page.locator('.split .muted')).toBeVisible();
});

test('What If explores all six paths', async ({ page }) => {
  await page.goto('/what-if');
  const { other } = people(page);
  await other.getByLabel('ชื่อ').fill('ต้น');
  await page.getByRole('button', { name: 'ดูเรื่องของสองคน' }).click();
  await expect(page.locator('.whatif .sections section')).toHaveCount(7);
  await expect(page.locator('.scenario')).toHaveCount(6);
  for (let i = 0; i < 6; i++) {
    await page.locator('.scenario').nth(i).click();
    await expect(page.locator('.outcome').getByText('ไพ่ชวนคิด')).toBeVisible();
  }
});

test('a reading still opens when the API is down', async ({ page }) => {
  await page.route('**/api/**', (r) => r.fulfill({ status: 502, body: '' }));
  await withSpread(page);
  await page.goto('/result');
  await expect(page.getByText('ติดต่อเซิร์ฟเวอร์ไม่ได้ คำอ่านนี้สร้างในเครื่อง')).toBeVisible();
  await expect(page.locator('.result__card')).toHaveCount(5);
  await page.getByRole('button', { name: 'บันทึกคำอ่าน' }).click();
  await expect(page.getByText('ตรวจอินเทอร์เน็ต')).toBeVisible();
});

for (const [name, width, height] of [['phone', 360, 740], ['tablet', 768, 1024], ['desktop', 1360, 820]] as const) {
  test(`no page overflows or logs errors on ${name}`, async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.setViewportSize({ width, height });
    await withSpread(page);
    for (const path of ['/', '/reading', '/reading/love', '/result', '/mbti', '/mbti/infj', '/what-if', '/history', '/profile', '/settings', '/nowhere']) {
      await page.goto(path);
      await expect(page.locator('main h1')).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), path).toBeLessThanOrEqual(0);
      const unnamed = await page.evaluate(() => [...document.querySelectorAll('button, a[href], input, select')].filter((e) => !(e.getAttribute('aria-label') || e.textContent?.trim() || (e as HTMLInputElement).labels?.length)).length);
      expect(unnamed, `${path}: controls without a name`).toBe(0);
    }
    expect(errors).toEqual([]);
  });
}
