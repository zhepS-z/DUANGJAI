import { expect, test } from '@playwright/test';

test.use({ reducedMotion: 'reduce' } as object);

const pages = [['/profile', 1], ['/what-if', 2], ['/reading?step=setup', 2]] as const;

for (const width of [320, 375, 390, 430, 768, 1024, 1440]) {
  test.describe(`${width}px`, () => {
    const phone = width < 1024;
    test.use({ viewport: { width, height: 844 }, hasTouch: phone, isMobile: phone });

    test('birth date and time fit their form', async ({ page }) => {
      await page.addInitScript(() => sessionStorage.setItem('duangjai-reading', JSON.stringify({ state: { mode: 'love', relationshipType: 'partner', deck: 'full', cards: [] }, version: 0 })));
      for (const [path, count] of pages) {
        await page.goto(path);
        if (path.includes('setup')) await page.getByRole('button', { name: /เพิ่ม MBTI หรือวันเกิด/ }).click();
        const date = page.locator('input[type=date]');
        await expect(date).toHaveCount(count);
        await date.first().fill('1998-03-14');
        await expect(date.first()).toHaveValue('1998-03-14');
        await expect(page.locator('input[type=time]').first()).toBeEnabled();
        // iOS sizes native date controls as content-box, which desktop engines do not do by themselves
        await page.addStyleTag({ content: 'input[type=date], input[type=time] { box-sizing: content-box !important; }' });
        const problems = await page.evaluate(() => [...document.querySelectorAll('.field input, .field select')].flatMap((e) => {
          const box = e.getBoundingClientRect(), field = e.parentElement!.getBoundingClientRect();
          return Math.abs(box.left - field.left) < 1 && Math.abs(box.right - field.right) < 1 && box.right <= innerWidth ? [] : [`${e.getAttribute('type') ?? e.tagName}: ${box.right} past ${field.right}`];
        }));
        expect(problems, path).toEqual([]);
        expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), path).toBeLessThanOrEqual(0);
      }
    });

    if (phone && width < 760) test('every field has the same touchable height', async ({ page }) => {
      await page.goto('/profile');
      await expect(page.locator('.field input')).toHaveCount(3);
      const heights = await page.locator('.field input, .field select').evaluateAll((all) => all.map((e) => e.getBoundingClientRect().height));
      expect(new Set(heights)).toEqual(new Set([46]));
    });
  });
}
