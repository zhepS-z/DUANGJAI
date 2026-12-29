import { expect, test, type Page } from '@playwright/test';

const session = (page: Page) => page.evaluate(() => JSON.parse(sessionStorage.getItem('duangjai-reading')!).state as Record<string, unknown>);
const option = (page: Page, name: RegExp) => page.locator('.option').filter({ hasText: name });
const start = (page: Page) => page.getByRole('button', { name: 'เข้าสู่โต๊ะไพ่' });

test('shows one question at a time and reveals the next only after an answer', async ({ page }) => {
  await page.goto('/reading');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('อยากเปิดไพ่แบบไหน');
  await expect(page.locator('.option')).toHaveCount(3);
  await expect(page.locator('.chip')).toHaveCount(0);
  await expect(start(page)).toHaveCount(0);

  await option(page, /เลือกไพ่เอง/).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('อยากถามเรื่องไหน');
  await expect(page.getByRole('heading', { level: 1 })).toBeFocused();
  await expect(page.locator('.option')).toHaveCount(6);
  await expect(page.getByText('ไพ่เต็มสำรับ')).toHaveCount(0);

  await option(page, /ฉันควรมองเรื่องเงินอย่างไร/).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('เลือกสำรับไพ่');
  await expect(page.locator('.option')).toHaveCount(2);
  await expect(start(page)).toHaveCount(0);
  await option(page, /ไพ่ชุดใหญ่/).click();
  await expect(start(page)).toBeVisible();
});

test('no address can skip a question', async ({ page }) => {
  await page.goto('/reading?step=setup');
  await expect(page.locator('.option')).toHaveCount(3);
  await page.goto('/reading/table');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('อยากเปิดไพ่แบบไหน');
  await page.goto('/reading/love');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('อยากเปิดไพ่เรื่องใคร');
});

test('going back keeps answers, and changing the mode asks only what is missing', async ({ page }) => {
  await page.goto('/reading');
  await option(page, /เลือกไพ่เอง/).click();
  await option(page, /ก้าวต่อไปของฉัน/).click();
  await option(page, /ไพ่ชุดใหญ่/).click();
  await page.goBack();
  await expect(option(page, /ก้าวต่อไปของฉัน/)).toHaveAttribute('aria-pressed', 'true');
  await page.goForward();
  await expect(start(page)).toBeVisible();

  await page.getByRole('button', { name: /เปลี่ยนวิธีเปิดไพ่/ }).click();
  await expect(option(page, /เลือกไพ่เอง/)).toHaveAttribute('aria-pressed', 'true');
  await option(page, /ไพ่ความสัมพันธ์/).click();
  // The topic does not apply here, so the person is asked instead
  await expect(page.locator('.option')).toHaveCount(4);
  await expect(page.locator('.option[aria-pressed=true]')).toHaveCount(0);
  await option(page, /คนที่ชอบ/).click();
  // The deck is still valid and stays chosen
  await expect(option(page, /ไพ่ชุดใหญ่/)).toHaveAttribute('aria-pressed', 'true');
  await expect(start(page)).toBeVisible();
  expect(await session(page)).toMatchObject({ mode: 'love', relationshipType: 'crush', topic: 'direction', deck: 'majors' });
});

test('works with the keyboard alone', async ({ page }) => {
  await page.goto('/reading');
  await option(page, /สุ่มไพ่ให้ฉัน/).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { level: 1 })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(option(page, /ช่วงนี้ชีวิต/)).toBeFocused();
  await page.keyboard.press('Space');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('เลือกสำรับไพ่');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  await expect(start(page)).toBeVisible();
});

test('the chosen deck, mode and topic reach the table, and returning keeps them', async ({ page }) => {
  await page.goto('/reading');
  await option(page, /เลือกไพ่เอง/).click();
  await option(page, /อะไรในตัวฉันกำลังเปลี่ยน/).click();
  await option(page, /ไพ่ชุดใหญ่/).click();
  await start(page).click();
  await expect(page.getByText('อะไรในตัวฉันกำลังเปลี่ยน')).toBeVisible();
  await page.waitForFunction(() => 'tarotScene' in window);
  expect(await page.evaluate(() => (window as unknown as { tarotScene: { cards: unknown[] } }).tarotScene.cards.length)).toBe(22);

  await page.getByRole('button', { name: 'สับไพ่' }).click();
  await expect(page.getByText('เลือกไพ่ใบที่ 1')).toBeVisible({ timeout: 20_000 });
  for (let i = 0; i < 5; i++) await page.getByRole('button', { name: 'หยิบให้หนึ่งใบ' }).click();
  await page.getByRole('button', { name: 'อ่านความหมาย' }).click({ timeout: 20_000 });
  await expect(page.getByText('คำอ่านเรื่องการเติบโต')).toBeVisible();
  await expect(page.getByText('ไพ่ชุดใหญ่ล้วน')).toBeVisible();
  expect(((await session(page)).cards as { cardId: string }[]).every((c) => c.cardId.startsWith('major-'))).toBe(true);
  // A different answer makes the drawn cards stale
  await page.goto('/reading?step=setup');
  await option(page, /ไพ่เต็มสำรับ/).click();
  expect((await session(page)).cards).toEqual([]);
});

test('sound and fullscreen controls act and report their state', async ({ page }) => {
  await page.addInitScript(() => {
    // Records every gain so the test can hear whether sound is really off
    const w = window as unknown as { gains: GainNode[] };
    w.gains = [];
    const make = AudioContext.prototype.createGain;
    AudioContext.prototype.createGain = function () { const g = make.call(this); w.gains.push(g); return g; };
  });
  const master = () => page.evaluate(() => (window as unknown as { gains: GainNode[] }).gains[0]?.gain.value);
  await page.goto('/deck');
  await page.waitForFunction(() => 'tarotScene' in window);
  expect(await master()).toBeUndefined();
  await page.getByRole('button', { name: 'ปิดเสียง' }).click();
  await expect(page.getByRole('button', { name: 'เปิดเสียง' })).toBeVisible();
  await expect.poll(master).toBeLessThan(0.01);
  await page.reload();
  await page.getByRole('button', { name: 'เปิดเสียง' }).click();
  await expect.poll(master).toBeGreaterThan(0.5);

  await page.getByRole('button', { name: 'เต็มจอ', exact: true }).click();
  await expect.poll(() => page.evaluate(() => !!document.fullscreenElement)).toBe(true);
  await page.getByRole('button', { name: 'ออกจากเต็มจอ' }).click();
  await expect.poll(() => page.evaluate(() => !!document.fullscreenElement)).toBe(false);
});

test('the hover bubble follows the pointed card and ignores touch', async ({ page }) => {
  await page.goto('/reading');
  const bubble = page.locator('.options .bubbles__bubble');
  await expect(bubble).toHaveCSS('opacity', '0');
  for (const i of [0, 2]) {
    await page.locator('.option').nth(i).hover();
    await expect(bubble).toHaveCSS('opacity', '1');
    await expect.poll(() => page.evaluate((n) => {
      const a = document.querySelector('.options .bubbles__bubble')!.getBoundingClientRect();
      const b = document.querySelectorAll('.option')[n]!.getBoundingClientRect();
      return Math.abs(a.left - b.left) + Math.abs(a.width - b.width) < 2;
    }, i)).toBe(true);
  }
  await page.mouse.move(5, 500);
  await expect(bubble).toHaveCSS('opacity', '0');
});

test('floating controls stay clear of cards and actions on a phone', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(() => sessionStorage.setItem('duangjai-reading', JSON.stringify({ state: { mode: 'pick', topic: 'love', deck: 'full', cards: [] }, version: 0 })));
  await page.goto('/reading/table');
  await page.getByRole('button', { name: 'สับไพ่' }).click();
  await expect(page.getByText('เลือกไพ่ใบที่ 1')).toBeVisible({ timeout: 20_000 });
  const covered = await page.evaluate(() => {
    const scene = (window as unknown as { tarotScene: { cards: unknown[]; screenPosition(i: number): { x: number; y: number }; slotScreenPosition(i: number): { x: number; y: number } } }).tarotScene;
    const points = [...scene.cards.map((_, i) => scene.screenPosition(i)), ...[0, 1, 2, 3, 4].map((i) => scene.slotScreenPosition(i))];
    return points.filter(({ x, y }) => x < 0 || x > innerWidth || document.elementFromPoint(x, y)?.tagName !== 'CANVAS').length;
  });
  expect(covered).toBe(0);
});
