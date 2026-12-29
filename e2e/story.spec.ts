import { expect, test, type Page } from '@playwright/test';
import jsQR from 'jsqr';
import { readFileSync } from 'node:fs';

const cards = [['wands-10', 'reversed'], ['cups-05', 'upright'], ['major-13', 'upright'], ['pentacles-14', 'upright'], ['major-10', 'reversed']].map(([cardId, orientation]) => ({ cardId, orientation }));
const person = { name: 'ใบเฟิร์น', birthDate: '1998-03-14', birthTime: '', mbti: 'INFP' };
const pages = {
  tarot: ['/result', { mode: 'pick', topic: 'career', cards }],
  relationship: ['/result', { mode: 'love', relationshipType: 'partner', cards, self: person, other: { ...person, name: 'ต้น' } }],
  mbti: ['/mbti/INTJ', {}],
} as const;
async function openStory(page: Page, kind: keyof typeof pages = 'tarot') {
  const [path, state] = pages[kind];
  await page.addInitScript((s) => { if (!sessionStorage.getItem('duangjai-reading')) sessionStorage.setItem('duangjai-reading', JSON.stringify({ state: s, version: 0 })); }, state);
  await page.goto(path);
  await page.getByRole('button', { name: 'แชร์ลง Instagram Story' }).click();
  await expect(preview(page)).toBeVisible({ timeout: 20_000 });
}
const preview = (page: Page) => page.locator('.story__preview img');
const dialog = (page: Page) => page.getByRole('dialog');
// The package's types and its CommonJS file disagree about where the function is
const readCode = (jsQR as unknown as { default?: typeof jsQR }).default ?? jsQR;
/** Reads the code the way a phone would: from the bottom right quarter, at half size. */
async function scan(page: Page) {
  const pixels = await preview(page).evaluate((img: HTMLImageElement) => {
    const canvas = document.createElement('canvas');
    canvas.width = 270; canvas.height = 480;
    const ctx = canvas.getContext('2d')!;
    ctx.drawImage(img, 540, 960, 540, 960, 0, 0, 270, 480);
    return [...ctx.getImageData(0, 0, 270, 480).data];
  });
  return readCode(new Uint8ClampedArray(pixels), 270, 480)?.data;
}
const src = (page: Page) => preview(page).getAttribute('src');

for (const kind of ['tarot', 'relationship', 'mbti'] as const) {
  test(`${kind}: both looks are full-size PNG files and are drawn on the device`, async ({ page }) => {
    await openStory(page, kind);
    const sent: string[] = [];
    page.on('request', (r) => { if (r.method() !== 'GET') sent.push(r.url()); });
    const seen = new Set<string>();
    for (const look of await dialog(page).locator('.tabs button').all()) {
      await look.click();
      await expect(look).toHaveAttribute('aria-pressed', 'true');
      await expect(dialog(page).getByText('กำลังวาดรูป')).toBeHidden();
      expect(await scan(page)).toBe(new URL('/reading', page.url()).href);
      const [download] = await Promise.all([page.waitForEvent('download'), dialog(page).getByRole('button', { name: 'ดาวน์โหลดรูป' }).click()]);
      expect(download.suggestedFilename()).toBe('duangjai-story.png');
      const png = readFileSync(await download.path());
      expect(png.subarray(1, 4).toString()).toBe('PNG');
      expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1080, 1920]);
      seen.add(png.toString('base64'));
    }
    expect(seen.size).toBe(2);
    const before = await src(page);
    await dialog(page).getByRole('button', { name: 'เปลี่ยนแสง' }).click();
    await expect.poll(async () => (await preview(page).count()) && (await src(page))).not.toBe(before);
    expect(await page.evaluate((u) => fetch(u!).then(() => 'alive', () => 'revoked'), before)).toBe('revoked');
    expect(sent).toEqual([]);
  });
}

test.describe('on a phone', () => {
  test.use({ viewport: { width: 375, height: 760 }, hasTouch: true, isMobile: true });
  /** Stands in for the phone's share sheet. It records what it was given and ends as asked. */
  const sheet = (page: Page, outcome: 'ok' | 'AbortError' | 'NotAllowedError') => page.addInitScript((end) => {
    const w = window as unknown as { shared: unknown[] };
    w.shared = [];
    Object.assign(navigator, {
      canShare: (d: ShareData) => !!d.files?.length,
      share: async (d: ShareData) => { w.shared.push({ active: navigator.userActivation.isActive, keys: Object.keys(d), type: d.files![0]!.type, name: d.files![0]!.name }); if (end !== 'ok') throw new DOMException('x', end); },
    });
  }, outcome);
  const press = (page: Page) => dialog(page).getByRole('button', { name: 'เลือกแอปที่จะแชร์' }).tap();

  test('the picture goes to the share sheet straight from the tap, without claiming it was posted', async ({ page }) => {
    await sheet(page, 'ok');
    await openStory(page);
    await press(page);
    await expect(dialog(page).getByRole('status')).toContainText('กดโพสต์ในแอปอีกครั้ง');
    expect(await page.evaluate(() => (window as unknown as { shared: unknown[] }).shared)).toEqual([{ active: true, keys: ['files', 'title'], type: 'image/png', name: 'duangjai-story.png' }]);
    expect(await page.evaluate(() => { const d = document.querySelector('dialog.story')!; return d.scrollWidth <= d.clientWidth; })).toBe(true);
  });
  test('closing the share sheet is not an error', async ({ page }) => {
    await sheet(page, 'AbortError');
    await openStory(page);
    await press(page);
    await expect(dialog(page).getByRole('status')).toContainText('ยังไม่ได้แชร์');
  });
  test('a failed share points to the download', async ({ page }) => {
    await sheet(page, 'NotAllowedError');
    await openStory(page);
    await press(page);
    await expect(dialog(page).getByRole('status')).toContainText('ดาวน์โหลดรูปไปลงเอง');
    await expect(dialog(page).getByRole('button', { name: 'ดาวน์โหลดรูป' })).toBeEnabled();
  });
  test('without file sharing there is a download and an explanation instead of a dead button', async ({ page }) => {
    await page.addInitScript(() => Object.assign(navigator, { canShare: undefined, share: undefined }));
    await openStory(page);
    await expect(dialog(page).getByRole('button', { name: 'เลือกแอปที่จะแชร์' })).toHaveCount(0);
    await expect(dialog(page).getByText('สร้างสตอรี่ และเลือกรูปนี้')).toBeVisible();
    await expect(dialog(page).getByRole('button', { name: 'ดาวน์โหลดรูป' })).toBeEnabled();
  });
});

test('a drawing that fails can be tried again', async ({ page }) => {
  const [path, state] = pages.tarot;
  await page.addInitScript((s) => sessionStorage.setItem('duangjai-reading', JSON.stringify({ state: s, version: 0 })), state);
  await page.goto(path);
  await expect(page.locator('.result__card')).toHaveCount(5);
  let broken = true;
  await page.route('**/cards/major-10.svg', (r) => (broken && r.request().resourceType() === 'fetch' ? r.abort() : r.continue()));
  await page.getByRole('button', { name: 'แชร์ลง Instagram Story' }).click();
  await expect(dialog(page).getByText('วาดรูปไม่สำเร็จ')).toBeVisible();
  broken = false;
  await dialog(page).getByRole('button', { name: 'ลองใหม่' }).click();
  await expect(preview(page)).toBeVisible();
});

test('share loop: a friend opens the link, draws without an account and can share in turn', async ({ page, browser }) => {
  test.setTimeout(120_000);
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  await openStory(page);
  await dialog(page).getByRole('button', { name: 'คัดลอกลิงก์' }).click();
  await expect(dialog(page).getByRole('status')).toContainText('คัดลอกลิงก์แล้ว');
  const url = await page.evaluate(() => navigator.clipboard.readText());

  const friend = await (await browser.newContext({ reducedMotion: 'reduce' })).newPage();
  await friend.goto(url);
  await expect(friend.locator('.result__card')).toHaveCount(5);
  await friend.locator('.invite').getByRole('link', { name: 'เริ่มเปิดไพ่' }).click();
  await friend.getByRole('button', { name: /สุ่มไพ่ให้ฉัน/ }).click();
  await friend.getByRole('button', { name: /^การงาน/ }).click();
  await friend.getByRole('button', { name: /^ไพ่เต็มสำรับ/ }).click();
  await friend.getByRole('button', { name: 'เข้าสู่โต๊ะไพ่' }).click();
  await friend.getByRole('button', { name: 'สับไพ่' }).click();
  await friend.getByRole('button', { name: 'อ่านความหมาย' }).click({ timeout: 60_000 });
  await friend.getByRole('button', { name: 'แชร์ลง Instagram Story' }).click();
  await expect(preview(friend)).toBeVisible({ timeout: 20_000 });
});
