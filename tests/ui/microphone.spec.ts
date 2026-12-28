import { test, expect } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { openAs } from '../support';

// The microphone plays a steady 2 kHz tone from a file. Chromium's built-in beep is so short that a slow
// computer (GitHub's test machine) can miss it between two measurements.
const dir = resolve('test-results'), wav = join(dir, `tone-${process.pid}.wav`);
const rate = 48000, n = rate * 2, b = Buffer.alloc(44 + n * 2);
b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16);
b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(rate, 24); b.writeUInt32LE(rate * 2, 28);
b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40);
for (let i = 0; i < n; i++) b.writeInt16LE(Math.round(Math.sin(i / rate * 2000 * 2 * Math.PI) * 12000), 44 + i * 2);
mkdirSync(dir, { recursive: true }); writeFileSync(wav, b);

test.use({ permissions: ['microphone'], launchOptions: { args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', `--use-file-for-fake-audio-capture=${wav}`] } });
test('listens, hears a sound, and asks what it was', async ({ page }) => {
  await openAs(page, 'gcc');
  await page.getByRole('button', { name: 'Listen with me' }).click();
  await expect(page.locator('#pip')).toHaveClass(/listen/);
  // at the app's own sensitivity: the meter moves and Pip pricks up
  await expect(page.locator('#pip')).toHaveClass(/heard/, { timeout: 10_000 });
  expect(await page.locator('#lvl').evaluate(m => (m as HTMLMeterElement).value)).toBeGreaterThan(45);
  await page.waitForTimeout(1500);   // a sound counts from 0.4 seconds
  await page.getByRole('button', { name: 'Stop listening' }).click();
  await expect(page.locator('#say')).toContainText('I heard that! I can’t tell what it was yet');
  await page.locator('#ans').getByRole('button', { name: 'Growl' }).click();
  await expect(page.locator('#say')).toContainText('Growl! What happened just before?');
});
