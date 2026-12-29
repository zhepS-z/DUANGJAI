import { expect, test } from '@playwright/test';

test.use({ reducedMotion: 'reduce' } as object);
const cards = [['major-17', 'upright'], ['cups-02', 'reversed'], ['major-13', 'upright'], ['pentacles-13', 'upright'], ['major-19', 'reversed']].map(([cardId, orientation]) => ({ cardId, orientation }));

test('ticks and answers are kept, follow the saved reading, and go when it is deleted', async ({ page }) => {
  await page.addInitScript((s) => { if (!sessionStorage.getItem('duangjai-reading')) sessionStorage.setItem('duangjai-reading', JSON.stringify({ state: s, version: 0 })); }, { mode: 'pick', topic: 'career', cards });
  await page.goto('/result');
  const part = page.locator('.takeaway');
  await expect(page.locator('.result__card h3').nth(3)).toContainText('Queen of Pentacles (ราชินีเหรียญ)');

  // The questions stay hidden until their card is turned
  await expect(part.getByRole('textbox')).toHaveCount(0);
  await part.getByRole('checkbox').first().check();
  await expect(part.getByRole('status')).toContainText('ทำแล้ว 1 จาก');
  await part.getByRole('button', { name: 'พลิกคำถามที่ 2' }).press('Enter');
  await part.getByRole('textbox').fill('คำตอบส่วนตัว');
  await part.getByRole('button', { name: 'พลิกคำถามที่ 1' }).click();
  await expect(part.getByRole('textbox')).toHaveValue('');

  await page.getByRole('button', { name: 'บันทึกคำอ่าน' }).click();
  await expect(page.getByRole('button', { name: 'บันทึกแล้ว' })).toBeDisabled();
  await page.goto('/history');
  await page.locator('.history a').first().click();
  await expect(part.getByRole('checkbox').first()).toBeChecked();
  await expect(part.getByRole('textbox')).toHaveValue('คำตอบส่วนตัว');

  await page.getByRole('button', { name: 'ลบคำอ่านนี้' }).click();
  await page.getByRole('button', { name: 'ยืนยันลบ' }).click();
  await expect(page).toHaveURL(/\/history$/);
  expect(await page.evaluate(() => localStorage.getItem('duangjai-takeaway'))).not.toContain('คำตอบส่วนตัว');
});

test('deleting everything also deletes the notes', async ({ page }) => {
  await page.goto('/settings');
  await page.evaluate(() => localStorage.setItem('duangjai-takeaway', JSON.stringify({ state: { entries: { x: { done: [], notes: { 0: 'คำตอบส่วนตัว' } } } }, version: 0 })));
  await page.reload();
  await page.getByRole('button', { name: 'ลบข้อมูลทั้งหมด' }).click();
  await page.getByRole('button', { name: 'ลบทั้งหมด', exact: true }).click();
  await expect(page.getByText('ลบข้อมูลทั้งหมดแล้ว')).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem('duangjai-takeaway'))).not.toContain('คำตอบส่วนตัว');
});
