import { test, expect } from '@playwright/test';

// Two people with their own cookies: ownership, the training password, validation, sharing and deletion.
async function person(base: string) {
  const first = await fetch(base + '/api/me');
  let cookie = first.headers.get('set-cookie')!.split(';')[0];
  return async (method: string, path: string, body?: unknown, origin = base) => {
    const r = await fetch(base + '/api/' + path, { method, headers: { cookie, origin }, body: body && JSON.stringify(body) as string });
    const c = r.headers.get('set-cookie'); if (c?.startsWith('adm=')) cookie += '; ' + c.split(';')[0];
    return r;
  };
}
const f = Array.from({ length: 24 }, (_, i) => i);
const sound = () => ({ t: Date.now(), b: 'gcc', s: 'scream', c: 'left', did: 'wait', ok: true, f, name: 'x' });

test('no session, no log', async ({ baseURL }) => expect((await fetch(baseURL + '/api/log')).status).toBe(401));

test('only someone with the password can add training sounds', async ({ baseURL }) => {
  const a = await person(baseURL!), b = await person(baseURL!);
  expect((await a('PUT', 'log/abcdef1', sound())).status).toBe(403);
  expect((await a('POST', 'unlock', { password: 'wrong' })).status).toBe(403);
  expect((await a('PUT', 'log/abcdef1', sound())).status).toBe(403);
  expect((await a('POST', 'unlock', { password: 'local-test-only' })).status).toBe(200);
  expect((await a('PUT', 'log/abcdef1', sound())).status).toBe(200);
  expect((await b('PUT', 'log/abcdef9', sound())).status).toBe(403);
});

test('own log stays private, shared sounds carry no time or id, deleting works', async ({ baseURL }) => {
  const a = await person(baseURL!), b = await person(baseURL!);
  await a('POST', 'unlock', { password: 'local-test-only' });
  await a('PUT', 'log/abcdef1', sound());
  await a('PUT', 'log/abcdef2', { ...sound(), s: '' });
  const mine = await (await a('GET', 'log')).json();
  expect(mine).toHaveLength(2);
  expect(mine[0]).not.toHaveProperty('name');
  expect(await (await b('GET', 'log')).json()).toEqual([]);
  const pool = (await (await b('GET', 'pool?bird=gcc')).json()).flat();
  expect(pool.length).toBeGreaterThan(0);
  for (const x of pool) { expect(x.s).toBeTruthy(); expect(x).not.toHaveProperty('t'); expect(x).not.toHaveProperty('id'); }
  await b('DELETE', 'log/abcdef1');
  expect(await (await a('GET', 'log')).json()).toHaveLength(2);
  await a('DELETE', 'log');
  expect(await (await a('GET', 'log')).json()).toEqual([]);
});

test('bad input and other sites are refused', async ({ baseURL }) => {
  const a = await person(baseURL!);
  await a('POST', 'unlock', { password: 'local-test-only' });
  expect((await a('PUT', 'log/abcdef3', { ...sound(), b: '<b>' })).status).toBe(400);
  expect((await a('PUT', 'log/abcdef3', sound(), 'https://evil.example')).status).toBe(403);
  expect((await a('GET', 'pool?bird=nope')).status).toBe(400);
});

test('every bird has its own sounds and its own training data', async ({ baseURL }) => {
  const a = await person(baseURL!), b = await person(baseURL!);
  await a('POST', 'unlock', { password: 'local-test-only' });
  const own = { gcc: 'growl', tiel: 'hiss', budgie: 'warble' };
  for (const [bird, s] of Object.entries(own)) expect((await a('PUT', 'log/sound' + bird, { ...sound(), b: bird, s })).status).toBe(200);
  // a sound of another bird is stored without a label, so it never teaches anything
  await a('PUT', 'log/wrongsound', { ...sound(), b: 'budgie', s: 'hiss' });
  const log = await (await a('GET', 'log')).json();
  expect(log.find((e: { id: string }) => e.id === 'wrongsound').s).toBe('');
  for (const [bird, s] of Object.entries(own)) {
    const pool = (await (await b('GET', 'pool?bird=' + bird)).json()).flat();
    expect(pool.map((x: { s: string }) => x.s)).toContain(s);
    expect(pool.every((x: { b: string }) => x.b === bird)).toBe(true);
  }
  for (const gone of ['macaw', 'love']) expect((await a('GET', 'pool?bird=' + gone)).status).toBe(400);
});
