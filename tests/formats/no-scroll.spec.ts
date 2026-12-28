import { test, expect } from '@playwright/test';
import { FORMATS, watchErrors, expectFits } from './formats';
import { expectNoScroll, openAs } from '../support';

const SMALL = [['narrow old phone', 360, 600], ['phone', 390, 780], ['small window', 1000, 700], ['phone on its side', 740, 360], ['wide monitor', 3440, 1300]] as const;
const ALL = [...FORMATS, ...SMALL.map(([name, width, height]) => ({ name: `${name} ${width}×${height}`, touch: width < 800, use: { viewport: { width, height } } }))];

for (const f of ALL) test.describe(f.name, () => {
  test.use(f.use);
  test('every screen fits without scrolling', async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto('/');
    await expect(page.locator('#pick button')).toHaveCount(3);
    await expect(page.locator('#st')).not.toHaveText(/Loading/);
    await expect(page.locator('#say')).toContainText('Which bird lives with you');
    await expectNoScroll(page, 'chooser');
    await expectFits(page, f.touch, 'chooser');
    await page.getByRole('button', { name: 'Cockatiel' }).click();
    await expectNoScroll(page, 'talk: sounds');
    await expectFits(page, f.touch, 'talk');
    await page.locator('#ans button').first().click();
    await expectNoScroll(page, 'talk: what happened before');
    await page.locator('#ans button').first().click();
    await expectNoScroll(page, 'talk: what did you try');
    await page.locator('#ans button').nth(1).click();
    await expectNoScroll(page, 'talk: did it work');
    await page.getByRole('button', { name: 'Yes, quiet' }).click();
    for (const [name, id] of [['Patterns', 'stats'], ['Log', 'log'], ['Settings', 'more']]) {
      await page.locator('nav').getByRole('button', { name }).click();
      await expect(page.locator('#v-' + id)).toBeVisible();
      await expectNoScroll(page, name);
      await expectFits(page, f.touch, name);
    }
    // the longest things Pip says
    for (let i = 0; i < 5; i++) { await page.getByRole('button', { name: 'What do you keep?' }).click(); await expectNoScroll(page, `privacy text ${i + 1}`); }
    expect(errors).toEqual([]);
  });
});
