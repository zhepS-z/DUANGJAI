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
  await page.getByRole('link', { name: /เพิ่มวันเกิด/ }).click();
  await page.getByLabel('ชื่อที่อยากให้เรียก').fill('ใบเฟิร์น');
  await page.getByLabel('วันเกิด').fill('1998-03-14');
  await page.getByRole('button', { name: 'บันทึกข้อมูล' }).click();
  await page.getByRole('button', { name: /^ไพ่ชุดใหญ่/ }).click();
  await page.getByRole('button', { name: 'เข้าสู่โต๊ะไพ่' }).click();
  await page.getByRole('button', { name: 'สับไพ่' }).click();
  await page.getByRole('button', { name: 'อ่านความหมาย' }).click({ timeout: 60_000 });
  await expect(page.locator('.result__birth')).toBeVisible();
  await expect(page.locator('main')).not.toContainText('MBTI');
  const summary = await page.locator('.result__head h1').innerText();
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.getByRole('button', { name: 'แชร์ลิงก์' }).click();
  await expect(page.getByText('คัดลอกลิงก์แล้ว')).toBeVisible();
  const link = await page.evaluate(() => navigator.clipboard.readText());
  await page.getByRole('button', { name: 'แชร์ลง Instagram Story' }).click();
  await expect(page.locator('.story__preview img')).toBeVisible({ timeout: 20_000 });
  await page.getByRole('button', { name: 'ปิด', exact: true }).click();

  await page.goto('history');
  await page.locator('.history a').click();
  await expect(page.locator('.result__head h1')).toHaveText(summary);
  await page.reload();
  await expect(page.locator('.result__head h1')).toHaveText(summary);

  const stranger = await (await browser.newContext()).newPage();
  await stranger.goto(link);
  await expect(stranger.locator('.result__head h1')).toHaveText(summary);
  await expect(stranger.getByText('ไพ่ชุดใหญ่ล้วน')).toBeVisible();
  await expect(stranger.locator('main')).not.toContainText(/ใบเฟิร์น|ราศี/);
  await stranger.goto(link.replace(/share\/.*/, 'share/love~five~nope'));
  await expect(stranger.getByText('ไม่พบข้อมูลนี้')).toBeVisible();
  await stranger.goto(link.replace('~five', '~love'));
  await expect(stranger.getByRole('heading', { level: 1 })).toHaveText('ไพ่ความสัมพันธ์');
  await expect(stranger.locator('main').getByText('Coming Soon')).toBeVisible();

  await page.goto('settings');
  await page.getByRole('button', { name: 'ลบข้อมูลทั้งหมด' }).click();
  await page.getByRole('button', { name: 'ลบทั้งหมด', exact: true }).click();
  await expect(page.getByText('ลบข้อมูลทั้งหมดแล้ว')).toBeVisible();
  expect(await page.evaluate(() => JSON.stringify([localStorage, sessionStorage]))).not.toMatch(/ใบเฟิร์น|1998-03-14/);
  expect(problems).toEqual([]);
});

test('readings saved before the release open without their locked parts', async ({ page }) => {
  const problems = watch(page);
  const card = (cardId: string, i: number) => ({ cardId, orientation: 'upright', theme: 'hope', position: { id: `p${i}`, label: 'ตำแหน่ง', hint: '' }, symbolism: '', traditionalMeaning: '', interpretation: 'ความหมาย', mbtiPerspective: 'มุมลับ' });
  const reading = { engine: 'x', topic: 'career', summary: 'สรุปเก่า', cards: ['major-01', 'major-02', 'major-03', 'major-04', 'major-05'].map(card), narrative: [], strengths: ['INFJ: จุดแข็งลับ'], challenges: [], reflectionQuestions: [], guidance: [], mbti: 'INFJ' };
  await page.addInitScript((r) => { if (!localStorage.getItem('duangjai-readings')) localStorage.setItem('duangjai-readings', JSON.stringify([
    { id: 'old', mode: 'pick', createdAt: '2026-12-01T00:00:00Z', shareToken: null, reading: { ...r, spread: 'five-card' } },
    { id: 'pair', mode: 'love', createdAt: '2026-12-01T00:00:00Z', shareToken: null, reading: { ...r, spread: 'relationship' } },
  ])); }, reading);
  await page.goto('history/old');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('สรุปเก่า');
  await expect(page.locator('main')).not.toContainText(/ลับ|INFJ|MBTI/);
  await page.goto('history/pair');
  await expect(page.getByText('คำอ่านนี้ยังเก็บไว้ให้')).toBeVisible();
  await page.getByRole('button', { name: 'ลบคำอ่านนี้' }).click();
  await page.getByRole('button', { name: 'ยืนยันลบ' }).click();
  await expect(page.locator('.history li')).toHaveCount(1);
  expect(problems).toEqual([]);
});

test('every page opens from a direct link with its images', async ({ page }) => {
  const problems = watch(page);
  for (const path of ['', 'reading', 'reading/love', 'mbti', 'mbti/INFJ', 'what-if', 'deck', 'profile', 'history', 'settings']) {
    await page.goto(path);
    await expect(page.locator('main h1')).toBeAttached();
    await page.reload();
    await expect(page.locator('main h1')).toBeAttached();
    await page.waitForLoadState('networkidle');
  }
  expect(problems).toEqual([]);
});

test('missing files are not answered with the app', async ({ request }, info) => {
  test.skip(info.project.name === 'pages', 'vite preview answers every path with the app; GitHub Pages does not');
  for (const path of ['assets/nope.js', 'cards/nope.svg', 'api/profile']) expect((await request.get(path)).ok(), path).toBe(false);
});

test('AdSense is set up on Vercel only, and the site works when it is blocked', async ({ page, request }, info) => {
  await page.goto('settings');
  const script = page.locator('head script[src*="adsbygoogle.js?client=ca-pub-6929307269767971"]');
  const onVercel = info.project.name === 'vercel' || page.url().includes('vercel.app');
  await expect(script).toHaveCount(onVercel ? 1 : 0);
  await expect(page.getByRole('heading', { name: 'โฆษณาบนเว็บนี้' })).toHaveCount(onVercel ? 1 : 0);
  if (onVercel) expect(await (await request.get('ads.txt')).text()).toContain('google.com, pub-6929307269767971, DIRECT');
});
