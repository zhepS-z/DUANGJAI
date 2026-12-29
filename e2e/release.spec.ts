import { expect, test, type Page } from '@playwright/test';

test.use({ reducedMotion: 'reduce' } as object);

const drawn = ['major-17', 'cups-02', 'major-13', 'swords-10', 'major-19'].map((cardId, i) => ({ cardId, orientation: i % 2 ? 'reversed' : 'upright' }));
const withSession = (page: Page, state: object) => page.addInitScript((s) => sessionStorage.setItem('duangjai-reading', JSON.stringify({ state: s, version: 0 })), state);
const dialog = (page: Page) => page.getByRole('dialog');
const locked = [
  ['MBTI', 'MBTI กับไพ่'],
  ['ถ้าหาก', 'ถ้าหากเลือกอีกทาง'],
] as const;

for (const [mode, topic, label] of [[/เลือกไพ่เอง/, /ช่วงนี้ชีวิต/, 'ภาพรวมชีวิต'], [/สุ่มไพ่ให้ฉัน/, /งานของฉัน/, 'การงาน']] as const) {
  test(`a whole reading works from the home page: ${label}`, async ({ page }) => {
    test.setTimeout(90_000);
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('response', (r) => { if (r.status() >= 400) errors.push(`${r.status()} ${r.url()}`); });
    await page.goto('/');
    await page.getByRole('link', { name: 'เริ่มเปิดไพ่' }).click();
    await page.getByRole('button', { name: mode }).click();
    await expect(page.locator('.option')).toHaveCount(6);
    await page.getByRole('button', { name: topic }).click();
    await page.getByRole('button', { name: /^ไพ่เต็มสำรับ/ }).click();
    await page.getByRole('button', { name: 'เข้าสู่โต๊ะไพ่' }).click();
    await page.waitForFunction(() => 'tarotScene' in window);
    expect(await page.evaluate(() => (window as unknown as { tarotScene: { cards: unknown[] } }).tarotScene.cards.length)).toBe(78);
    await page.getByRole('button', { name: 'สับไพ่' }).click();
    if (label === 'ภาพรวมชีวิต') {
      await expect(page.getByText('เลือกไพ่ใบที่ 1')).toBeVisible({ timeout: 20_000 });
      for (let i = 0; i < 5; i++) await page.getByRole('button', { name: 'หยิบให้หนึ่งใบ' }).click();
    }
    await page.getByRole('button', { name: 'อ่านความหมาย' }).click({ timeout: 60_000 });
    await expect(page.getByText(`คำอ่านเรื่อง${label}`)).toBeVisible();
    await expect(page.locator('.result__card')).toHaveCount(5);
    await expect(page.locator('main')).not.toContainText('MBTI');
    await page.getByRole('button', { name: 'บันทึกคำอ่าน' }).click();
    await expect(page.getByText('บันทึกแล้ว ดูย้อนหลัง')).toBeVisible();
    await page.goto('/history');
    await expect(page.locator('.history li')).toHaveCount(1);
    expect(errors).toEqual([]);
  });
}

for (const width of [375, 768, 1024, 1440]) {
  test(`locked features explain themselves and go nowhere at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/');
    const nav = page.getByRole('navigation', { name: 'เมนูหลัก' });
    for (const [name, title] of locked) {
      const button = nav.getByRole('button', { name: new RegExp(`${name}.*Coming Soon`) });
      await button.click();
      await expect(dialog(page).getByRole('heading', { name: title })).toBeVisible();
      await expect(dialog(page).getByText('Coming Soon')).toBeVisible();
      const box = (await dialog(page).boundingBox())!;
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(width);
      await page.keyboard.press('Escape');
      await expect(dialog(page)).toBeHidden();
      await expect(button).toBeFocused();
    }
    expect(new URL(page.url()).pathname).toBe('/');

    await expect(page.locator('.shelf .option')).toHaveCount(3);
    // The text must have room for more than one word a line
    for (const text of await page.locator('.shelf .option__text').all()) expect((await text.boundingBox())!.width).toBeGreaterThan(140);
    await page.locator('.shelf .option').filter({ hasText: 'ไพ่ความสัมพันธ์' }).click();
    await page.getByRole('button', { name: 'ไว้เจอกัน' }).click();
    await expect(dialog(page)).toBeHidden();

    await page.goto('/reading');
    const love = page.locator('.option').filter({ hasText: 'ไพ่ความสัมพันธ์' });
    await expect(love).toContainText('Coming Soon');
    await love.click();
    await expect(dialog(page).getByRole('heading', { name: 'ไพ่ความสัมพันธ์' })).toBeVisible();
    // Pressing outside closes it too
    await page.mouse.click(5, 5);
    await expect(dialog(page)).toBeHidden();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('อยากเปิดไพ่แบบไหน');
    for (const path of ['/', '/reading', '/mbti', '/profile', '/settings']) {
      await page.goto(path);
      await expect(page.locator('main h1')).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), path).toBeLessThanOrEqual(0);
    }
  });
}

test('direct links to locked features show the Coming Soon page', async ({ page }) => {
  const loaded: string[] = [];
  page.on('request', (r) => loaded.push(r.url()));
  for (const [path, title] of [['/mbti', 'MBTI กับไพ่'], ['/mbti/INFJ', 'MBTI กับไพ่'], ['/what-if', 'ถ้าหากเลือกอีกทาง'], ['/reading/love', 'ไพ่ความสัมพันธ์'], ['/reading?mode=love', 'ไพ่ความสัมพันธ์']]) {
    await page.goto(path!);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(title!);
    await expect(page.locator('main').getByText('Coming Soon')).toBeVisible();
  }
  expect(loaded.filter((u) => /MbtiPages|WhatIfPage/.test(u))).toEqual([]);
  await page.getByRole('link', { name: 'เปิดไพ่ตอนนี้' }).click();
  await expect(page.locator('.option').first()).toBeVisible();
});

test('an old tab cannot continue a relationship reading', async ({ page }) => {
  await withSession(page, { mode: 'love', topic: null, relationshipType: 'partner', deck: 'full', cards: drawn, other: { name: 'ต้น', birthDate: '', birthTime: '', mbti: 'ESTJ' } });
  await page.goto('/result');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('ยังไม่มีไพ่ที่เปิดไว้');
  await page.goto('/reading/table');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('อยากเปิดไพ่แบบไหน');
});

test('an MBTI saved earlier is kept but not used or offered', async ({ page }) => {
  await page.request.put('/api/profile', { data: { displayName: 'ฟ้า', birthDate: '1998-04-08', birthTime: null, mbti: 'INFJ' } });
  await withSession(page, { mode: 'pick', topic: 'career', deck: 'full', cards: drawn });
  await page.goto('/result');
  await expect(page.locator('.result__birth')).toBeVisible();
  await expect(page.locator('main')).not.toContainText(/MBTI|INFJ/);
  await page.goto('/profile');
  await expect(page.getByLabel('วันเกิด')).toHaveValue('1998-04-08');
  await expect(page.locator('main')).not.toContainText('MBTI');
  await page.getByLabel('ชื่อที่อยากให้เรียก').fill('ใหม่');
  await page.getByRole('button', { name: 'บันทึกข้อมูล' }).click();
  await expect(page.getByText('บันทึกแล้ว')).toBeVisible();
  expect((await (await page.request.get('/api/profile')).json()).profile).toMatchObject({ displayName: 'ใหม่', mbti: 'INFJ' });
  await page.goto('/settings');
  await expect(page.getByText('ใช้ MBTI ในคำอ่าน')).toHaveCount(0);
});
