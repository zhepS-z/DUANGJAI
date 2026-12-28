import { expect, test, type Page } from '@playwright/test';

interface Probe {
  screenPosition(i: number): { x: number; y: number };
  slotScreenPosition(i: number): { x: number; y: number };
  camera: { position: { x: number; y: number; z: number } };
  cards: { slot: number | null; faceIndex: number; reversed: boolean; body: { quaternion: unknown; matrixWorld: { elements: number[] } } }[];
  stats: { calls: number };
}
const probe = <T>(page: Page, fn: (s: Probe) => T) => page.evaluate(`(${fn.toString()})(window.tarotScene)`) as Promise<T>;
const camera = (page: Page) => probe(page, (s) => [s.camera.position.x, s.camera.position.y, s.camera.position.z]);
const taken = (page: Page) => probe(page, (s) => s.cards.filter((c) => c.slot !== null).length);
const at = (page: Page, i: number) => page.evaluate((n) => (window as unknown as { tarotScene: Probe }).tarotScene.screenPosition(n), i);

async function openTable(page: Page, mode: 'pick' | 'auto' = 'pick') {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript((m) => sessionStorage.setItem('duangjai-reading', JSON.stringify({ state: { mode: m, topic: 'general', cards: [] }, version: 0 })), mode);
  await page.goto('/reading/table');
  await page.getByRole('button', { name: 'สับไพ่' }).click();
  return errors;
}

test('the camera orbits, zooms and never selects a card', async ({ page }) => {
  const errors = await openTable(page);
  const box = (await page.locator('.table3d canvas').boundingBox())!;
  // A click during the shuffle must do nothing
  await page.mouse.click(box.width / 2, box.height / 2);
  expect(await taken(page)).toBe(0);
  await expect(page.getByText('เลือกไพ่ใบที่ 1')).toBeVisible({ timeout: 20_000 });

  // Dragging empty table turns the camera and selects nothing
  const before = await camera(page);
  await page.mouse.move(680, 640);
  await page.mouse.down();
  await page.mouse.move(860, 600, { steps: 8 });
  await page.mouse.up();
  await page.waitForTimeout(500);
  expect(Math.abs((await camera(page))[0]! - before[0]!)).toBeGreaterThan(0.5);
  expect(await taken(page)).toBe(0);
  // Extreme downward drag never takes the camera below the table
  await page.mouse.move(680, 700);
  await page.mouse.down();
  await page.mouse.move(680, 60, { steps: 10 });
  await page.mouse.up();
  await page.waitForTimeout(500);
  expect((await camera(page))[1]).toBeGreaterThan(0.5);
  await page.getByRole('button', { name: 'รีเซ็ตมุมกล้อง' }).click();
  await page.waitForTimeout(1600);

  // Wheel zoom
  const far = Math.hypot(...((await camera(page)) as [number, number, number]));
  await page.mouse.move(680, 500);
  await page.mouse.wheel(0, -400);
  await page.waitForTimeout(600);
  expect(Math.hypot(...((await camera(page)) as [number, number, number]))).toBeLessThan(far);
  await page.getByRole('button', { name: 'รีเซ็ตมุมกล้อง' }).click();
  await page.waitForTimeout(1600);

  expect(errors).toEqual([]);
});

test('cards can be hovered, clicked, dragged, picked by keyboard and revealed', async ({ page }) => {
  const errors = await openTable(page);
  await expect(page.getByText('เลือกไพ่ใบที่ 1')).toBeVisible({ timeout: 20_000 });
  // Hover names the place, a click selects
  const a = await at(page, 11);
  await page.mouse.move(a.x, a.y);
  await expect(page.locator('.table3d__tip')).toHaveText('ใบที่ 12');
  await page.mouse.click(a.x, a.y);
  await expect.poll(() => taken(page)).toBe(1);

  // Dropped far from the spread, a card goes home. The camera must not move while dragging it
  const still = await camera(page);
  const b = await at(page, 40);
  await page.mouse.move(b.x, b.y);
  await page.mouse.down();
  await page.mouse.move(b.x + 60, 90, { steps: 8 });
  await page.mouse.up();
  await page.waitForTimeout(900);
  expect(await taken(page)).toBe(1);
  expect((await camera(page))[0]).toBeCloseTo(still[0]!, 2);

  // Dropped on the last position, it stays there
  const c = await at(page, 60);
  await page.mouse.move(c.x, c.y);
  await page.mouse.down();
  const target = await probe(page, (s) => s.slotScreenPosition(4));
  await page.mouse.move(target.x, target.y, { steps: 12 });
  await page.mouse.up();
  await expect.poll(() => taken(page)).toBe(2);

  // Keyboard
  await page.locator('.table3d').focus();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Enter');
  await expect.poll(() => taken(page)).toBe(3);
  for (let i = 0; i < 2; i++) await page.getByRole('button', { name: 'หยิบให้หนึ่งใบ' }).click();
  await expect(page.getByRole('button', { name: 'อ่านความหมาย' })).toBeVisible({ timeout: 15_000 });

  // Revealed cards face up; a reversed card's top edge points toward the viewer
  const cards = await probe(page, (s) => s.cards.filter((x) => x.slot !== null).map((x) => ({ face: x.faceIndex, reversed: x.reversed, normalY: x.body.matrixWorld.elements[9]!, topZ: x.body.matrixWorld.elements[6]! })));
  expect(new Set(cards.map((x) => x.face)).size).toBe(5);
  for (const x of cards) {
    expect(x.normalY).toBeGreaterThan(0.5);
    expect(Math.sign(x.topZ)).toBe(x.reversed ? 1 : -1);
  }
  expect(errors).toEqual([]);
});

test('automatic mode draws five different cards, with reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const errors = await openTable(page, 'auto');
  await expect(page.getByRole('button', { name: 'อ่านความหมาย' })).toBeVisible({ timeout: 45_000 });
  const cards = await page.evaluate(() => JSON.parse(sessionStorage.getItem('duangjai-reading')!).state.cards as { cardId: string }[]);
  expect(new Set(cards.map((c) => c.cardId)).size).toBe(5);
  expect(errors).toEqual([]);
});

test('falls back to a 2D table without WebGL', async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string, ...rest: unknown[]) {
      return type.startsWith('webgl') ? null : (original as (...a: unknown[]) => unknown).call(this, type, ...rest);
    } as typeof original;
  });
  await openTable(page);
  for (const i of [3, 9, 20, 44, 70]) await page.getByRole('button', { name: `เลือกใบที่ ${i}`, exact: true }).click();
  await expect(page.getByRole('button', { name: 'อ่านความหมาย' })).toBeVisible();
});

test('leaving the table releases the WebGL context', async ({ page }) => {
  await page.goto('/deck');
  await page.waitForFunction(() => 'tarotScene' in window);
  for (let i = 0; i < 4; i++) {
    await page.getByRole('link', { name: 'DUANGJAI หน้าแรก' }).click();
    await expect(page.locator('canvas')).toHaveCount(0);
    await page.goBack();
    await expect(page.locator('canvas')).toHaveCount(1);
  }
});
