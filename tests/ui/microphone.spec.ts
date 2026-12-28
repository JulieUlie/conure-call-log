import { test, expect } from '@playwright/test';
import { openAs } from '../support';

// Chromium's built-in fake microphone beeps once a second
test.use({ permissions: ['microphone'], launchOptions: { args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] } });
test('listens, hears a sound, and asks what it was', async ({ page }) => {
  await openAs(page, 'gcc');
  await page.evaluate(() => { const s = document.getElementById('sens') as HTMLInputElement; s.value = '10'; });
  await page.getByRole('button', { name: 'Listen with me' }).click();
  await expect(page.locator('#pip')).toHaveClass(/listen/);
  // the beeps are short: watch the loudness itself, not a moment in time
  const peak = await page.evaluate(async () => { let m = 0; const end = Date.now() + 3500; while (Date.now() < end) { await new Promise(r => setTimeout(r, 40)); m = Math.max(m, (document.getElementById('lvl') as HTMLMeterElement).value); } return m; });
  expect(peak).toBeGreaterThan(10);
  await page.getByRole('button', { name: 'Stop listening' }).click();
  await expect(page.locator('#say')).toContainText('I heard that! I can’t tell what it was yet');
  await page.locator('#ans').getByRole('button', { name: 'Growl' }).click();
  await expect(page.locator('#say')).toContainText('Growl! What happened just before?');
});
