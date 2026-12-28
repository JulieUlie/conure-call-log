import { test, expect, type Page } from '@playwright/test';
import { openAs, type Bird } from '../support';

const LISTS: Record<Bird, string[]> = {
  gcc: ['Scream', 'Contact call', 'Alarm call', 'Growl', 'Happy chatter', 'Beak grinding'],
  tiel: ['Scream', 'Flock call', 'Night fright', 'Hiss', 'Whistling', 'Beak grinding'],
  budgie: ['Squawking', 'Contact chirp', 'Alarm call', 'Scolding', 'Warbling', 'Beak grinding'],
};
const answer = (page: Page, name: string) => page.locator('#ans').getByRole('button', { name, exact: true }).click();
const say = (page: Page) => page.locator('#say');

for (const bird of Object.keys(LISTS) as Bird[]) {
  test(`${bird}: its own six sounds, each with advice @every-browser`, async ({ page }) => {
    await openAs(page, bird);
    await expect(page.locator('#ans button')).toHaveText(LISTS[bird]);
    const [loud, call, fear, space, happy, sleepy] = LISTS[bird];
    const advice: [string, RegExp][] = [[loud, /whistle or say a set phrase as you leave/], [call, /same soft whistle/], [fear, bird === 'tiel' ? /soft light/ : /like fear/], [space, /give me space/], [happy, /sound to reward/]];
    for (const [sound, text] of advice) {
      await page.locator('nav').getByRole('button', { name: 'Talk' }).click();
      await answer(page, sound);
      await answer(page, 'Someone left the room');
      await expect(say(page)).toContainText(text);
    }
    await page.locator('nav').getByRole('button', { name: 'Talk' }).click();
    await answer(page, sleepy);
    await expect(say(page)).toContainText('getting sleepy');
    await page.locator('nav').getByRole('button', { name: 'Log' }).click();
    await expect(say(page)).toContainText('I remember 6 sounds');
    await page.locator('nav').getByRole('button', { name: 'Patterns' }).click();
    await expect(page.locator('#why')).toContainText(bird === 'budgie' ? 'What came before squawks' : 'What came before screams');
    await expect(say(page)).toContainText('I’ve noted 2 loud sounds'); // the loud one and the frightened one
  });
}

test('log, note what worked, reload, delete', async ({ page }) => {
  await openAs(page, 'budgie');
  await answer(page, 'Squawking'); await answer(page, 'Food or treats'); await answer(page, 'Waited, rewarded quiet'); await answer(page, 'Yes, quiet');
  await page.reload();
  await page.locator('nav').getByRole('button', { name: 'Log' }).click();
  await expect(page.locator('#list button')).toHaveText(/^Squawking · .* · calmed$/);
  await page.locator('#list button').click();
  await page.getByRole('button', { name: 'Delete' }).click();
  await page.getByRole('button', { name: 'Tap again to delete' }).click();
  await page.locator('nav').getByRole('button', { name: 'Log' }).click();
  await expect(say(page)).toContainText('notebook is empty');
});

test('each bird keeps its own log', async ({ page }) => {
  await openAs(page, 'gcc');
  await answer(page, 'Growl'); await answer(page, 'Nothing obvious');
  await page.getByRole('button', { name: 'Settings' }).click();
  await page.getByRole('button', { name: 'Change bird' }).click();
  await page.locator('#pick').getByRole('button', { name: 'Cockatiel' }).click();
  await page.locator('nav').getByRole('button', { name: 'Log' }).click();
  await expect(say(page)).toContainText('notebook is empty');
});

test('recognises a new sound from labelled ones', async ({ page }) => {
  // eight hisses and eight whistles with clearly different fingerprints, then one unlabelled hiss
  await page.addInitScript(() => {
    const day = 864e5, print = (hiss: boolean, n: number) => Array.from({ length: 24 }, (_, i) => (hiss ? i : 24 - i) + n % 3);
    const log = Array.from({ length: 16 }, (_, n) => ({ id: 'seed' + (100 + n), t: Date.now() - (n + 1) * day, b: 'tiel', s: n % 2 ? 'hiss' : 'whistle', c: 'nothing', f: print(!!(n % 2), n), src: 'mic' }));
    localStorage.setItem('conure-log', JSON.stringify([{ id: 'unknown1', t: Date.now(), b: 'tiel', s: '', c: '', f: print(true, 1), src: 'mic' }, ...log]));
  });
  await openAs(page, 'tiel');
  await page.locator('nav').getByRole('button', { name: 'Log' }).click();
  await expect(page.locator('#list button').first()).toHaveText(/^Hiss\? ·/);
  await page.locator('#list button').first().click();
  await expect(say(page)).toContainText('I think it was a hiss. Is that right?');
  await page.locator('nav').getByRole('button', { name: 'Patterns' }).click();
  await expect(say(page)).toContainText('I recognise 100% of 16');
});

test('the password sends waiting sounds to the shared training, a wrong one does not', async ({ page, browser, baseURL }) => {
  await openAs(page, 'tiel');
  await answer(page, 'Night fright'); await answer(page, 'Dawn or dusk');
  await page.getByRole('button', { name: 'Settings' }).click();
  const pw = page.getByLabel(/admin password/);
  await pw.fill('nope'); await page.getByRole('button', { name: 'Unlock' }).click();
  await expect(page.locator('#gateS')).toHaveText('That password is not right.');
  await pw.fill('local-test-only'); await page.getByRole('button', { name: 'Unlock' }).click();
  await expect(page.locator('#gate')).toBeHidden();
  await expect.poll(async () => (await (await page.request.get('/api/log')).json()).map((e: { s: string }) => e.s)).toEqual(['fright']);
  const other = await browser.newContext({ baseURL });
  await other.request.get('/api/me');
  const pool = (await (await other.request.get('/api/pool?bird=tiel')).json()).flat();
  expect(pool.map((x: { s: string }) => x.s)).toContain('fright');
  await other.close();
  // delete everything, also on the server
  await page.getByRole('button', { name: 'Delete all my data' }).click();
  await page.getByRole('button', { name: 'Tap again to delete everything' }).click();
  await expect(say(page)).toContainText('All gone');
  expect(await (await page.request.get('/api/log')).json()).toEqual([]);
});

test('a blocked microphone is explained', async ({ page }) => {
  await page.addInitScript(() => { navigator.mediaDevices.getUserMedia = async () => { throw new DOMException('no', 'NotAllowedError'); }; });
  await openAs(page);
  await page.getByRole('button', { name: 'Listen with me' }).click();
  await expect(say(page)).toContainText('the microphone is blocked');
});
