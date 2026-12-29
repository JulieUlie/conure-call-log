import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { BIRDS, openAs, type Bird } from '../support';

test.describe('first visit @every-browser', () => {
  test('three birds to choose from, conure preselected, and the choice is remembered', async ({ page }) => {
    await page.goto('/');
    const birds = page.locator('#pick button');
    await expect(birds).toHaveText(Object.values(BIRDS));
    await expect(birds.first()).toHaveAttribute('aria-pressed', 'true');
    await birds.nth(1).click();
    await expect(page.locator('#say')).toContainText('I’m your cockatiel now');
    await expect(page.locator('#bird')).toHaveAttribute('data-bird', 'tiel');
    await page.reload();
    await expect(page.locator('#st')).not.toHaveText(/Loading/);
    await expect(page.locator('#pick')).toBeHidden();
    await expect(page.locator('#bird')).toHaveAttribute('data-bird', 'tiel');
  });

  test('Change bird in Settings swaps Pip', async ({ page }) => {
    await openAs(page, 'gcc');
    await page.getByRole('button', { name: 'Settings' }).click();
    await page.getByRole('button', { name: 'Change bird' }).click();
    await page.locator('#pick').getByRole('button', { name: 'Budgie' }).click();
    await expect(page.locator('#bird')).toHaveAttribute('data-bird', 'budgie');
    await expect(page.locator('#v-talk')).toBeVisible();
  });
});

for (const bird of Object.keys(BIRDS) as Bird[]) test(`${bird}: every painted part loads and the feathers move @every-browser`, async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('response', r => { if (r.status() >= 400) errors.push(r.status() + ' ' + r.url()); });
  await openAs(page, bird);
  const parts = page.locator('#bird img');
  await expect(parts).toHaveCount(bird === 'tiel' ? 11 : 10);
  await expect.poll(() => parts.evaluateAll(l => (l as HTMLImageElement[]).every(i => i.complete && i.naturalWidth > 0))).toBe(true);
  // sample the real position of each part over time: it has to change, not just have a CSS rule
  const moved = await page.evaluate(async ids => {
    const seen: Record<string, Set<string>> = {}, end = performance.now() + 2600;
    while (performance.now() < end) {
      await new Promise(requestAnimationFrame);
      for (const id of ids) (seen[id] ??= new Set()).add(getComputedStyle(document.getElementById(id)!).transform);
    }
    return Object.fromEntries(Object.entries(seen).map(([k, v]) => [k, v.size]));
  }, ['torso', 'p-tail', 'p-fluff', ...(bird === 'tiel' ? ['p-crest'] : [])]);
  for (const [part, positions] of Object.entries(moved)) expect(positions, `${part} moves`).toBeGreaterThan(10);
  expect(errors).toEqual([]);
});

test('tapping Pip flaps the wing, fans the flight feathers and lets a small feather go @every-browser', async ({ page }) => {
  await openAs(page);
  await page.locator('#pip').click();
  await expect(page.locator('#pip')).toHaveClass(/happy/);
  const names = await page.evaluate(() => ['wing', 'p-prim', 'plume'].map(i => getComputedStyle(document.getElementById(i)!).animationName));
  expect(names).toEqual(['flap', 'fan', 'drift']);
});

test('reduced motion: Pip sits still and everything still works', async ({ browser }) => {
  const context = await browser.newContext({ reducedMotion: 'reduce' }), page = await context.newPage();
  await openAs(page);
  await page.locator('#pip').click();
  expect(await page.evaluate(() => document.getAnimations().filter(a => a.playState === 'running').length)).toBe(0);
  await expect(page.locator('#plume')).toHaveCSS('opacity', '0');
  await context.close();
});

for (const scheme of ['light', 'dark'] as const) test(`accessible in ${scheme} colours`, async ({ page }) => {
  await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(page.locator('#pick button')).toHaveCount(3);
  expect((await new AxeBuilder({ page }).analyze()).violations.map(v => v.id + ' ' + v.nodes[0].target)).toEqual([]);
  await page.locator('#pick button').first().click();
  for (const name of ['Talk', 'Patterns', 'Log', 'Settings']) {
    await page.locator('nav').getByRole('button', { name }).click();
    expect((await new AxeBuilder({ page }).analyze()).violations.map(v => v.id + ' ' + v.nodes[0].target), name).toEqual([]);
  }
});

test('nothing is loaded from other sites', async ({ page }) => {
  const other: string[] = [];
  page.on('request', r => { if (!/^(data:|blob:|http:\/\/localhost)/.test(r.url())) other.push(r.url()); });
  await openAs(page);
  expect(other).toEqual([]);
});

test('the privacy text has no unfinished placeholders', async ({ page }) => {
  await openAs(page);
  await page.getByRole('button', { name: 'Settings' }).click();
  for (let i = 0; i < 5; i++) {
    await page.getByRole('button', { name: 'What do you keep?' }).click();
    await expect(page.locator('#say')).not.toContainText(/[A-Z]+_[A-Z]+/);
  }
  await expect(page.locator('#say')).toContainText('isn’t saved with your log.');
});

test('an unknown address gives Pip\'s own 404 page with a way back', async ({ page }) => {
  const res = await page.goto('/no/such/page');
  expect(res!.status()).toBe(404);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Page not found');
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await page.getByRole('link', { name: 'Back to Pip' }).click();
  await expect(page.locator('#pick button')).toHaveCount(3);
});

test('icons exist and Settings links to the other apps', async ({ page, request }) => {
  await openAs(page);
  for (const rel of ['icon', 'apple-touch-icon']) {
    const res = await request.get((await page.locator(`link[rel="${rel}"]`).getAttribute('href'))!);
    expect(res.headers()['content-type'], rel).toBe('image/png');
  }
  await page.getByRole('button', { name: 'Settings' }).click();
  await expect(page.getByRole('link', { name: 'More apps' })).toHaveAttribute('href', 'https://apps.julietous.workers.dev/');
});
