import { expect, type Page } from '@playwright/test';

export const BIRDS = { gcc: 'Green cheek conure', tiel: 'Cockatiel', budgie: 'Budgie' } as const;
export type Bird = keyof typeof BIRDS;

/** Opens the page as a returning visitor with this bird, so the chooser stays away. */
export async function openAs(page: Page, bird: Bird = 'gcc') {
  await page.addInitScript(b => { if (!localStorage.getItem('bird-type')) localStorage.setItem('bird-type', b); }, bird);
  await page.goto('/');
  await expect(page.locator('#st')).not.toHaveText(/Loading/);
}

/** Nothing scrolls, and nothing the visitor needs is cut off or covered: the promise of this page. */
export async function expectNoScroll(page: Page, where: string) {
  const problems = await page.evaluate(() => {
    const out: string[] = [], W = innerWidth, H = innerHeight, d = document.documentElement;
    if (d.scrollHeight > H + 1 || d.scrollWidth > W + 1) out.push(`page ${d.scrollWidth}x${d.scrollHeight} in ${W}x${H}`);
    for (const id of ['panel', 'v-talk', 'v-stats', 'v-log', 'v-more']) {
      const e = document.getElementById(id)!;
      if (e.clientHeight && e.scrollHeight > e.clientHeight + 1) out.push(`#${id} is ${e.scrollHeight} high in ${e.clientHeight}`);
    }
    for (const e of document.querySelectorAll<HTMLElement>('button,input,label,#say,#why,#hours')) {
      if (!e.checkVisibility() || e.id === 'pip') continue;
      const r = e.getBoundingClientRect(), name = e.id || e.innerText.slice(0, 24);
      if (r.top < -1 || r.left < -1 || r.bottom > H + 1 || r.right > W + 1) out.push(`${name} off screen (${[r.left, r.top, r.right, r.bottom].map(Math.round)})`);
      if (e.tagName === 'BUTTON' && !e.closest('#list,#pick') && e.scrollWidth > e.clientWidth + 1) out.push(`${name} text cut off`);
      const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
      if (hit && !e.contains(hit) && !hit.contains(e)) out.push(`${name} covered by ${hit.id || hit.tagName}`);
    }
    const perch = [...document.querySelectorAll('#pick .art')].map(a => Math.round(a.getBoundingClientRect().bottom));
    if (new Set(perch).size > 1) out.push(`birds not level on the perch (${perch})`);
    const say = document.getElementById('say')!.getBoundingClientRect(), bubble = document.getElementById('bubble')!.getBoundingClientRect();
    if (say.bottom > bubble.bottom + 1) out.push('text runs out of the bubble');
    const pip = document.getElementById('bird')!;
    if (pip.checkVisibility() && pip.getBoundingClientRect().height < 78) out.push(`Pip is only ${Math.round(pip.getBoundingClientRect().height)}px high`);
    if (pip.checkVisibility()) {
      const b = pip.getBoundingClientRect(), stage = document.getElementById('stage')!.getBoundingClientRect();
      if (Math.abs(b.x + b.width / 2 - stage.x - stage.width / 2) > stage.width * .06) out.push('Pip is not in the middle');
    }
    return out;
  });
  expect(problems, where).toEqual([]);
}
