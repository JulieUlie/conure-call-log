// API for the parrot call log. Static files in /public are served by the assets binding.
// Every bird has its own sounds, and with them its own training data. Keep in step with SOUNDS in public/index.html.
const SOUNDS = {
  gcc: ['scream','contact','alarm','growl','chatter','grind'],
  tiel: ['scream','flock','fright','hiss','whistle','grind'],
  budgie: ['squawk','chirp','alarm','scold','warble','grind']
};
const BIRDS = Object.keys(SOUNDS);
const CONTEXTS = ['left','apart','food','scare','dusk','nothing'];
const ACTIONS = ['whistle','wait','together','toy','cause'];
const MAX_EVENTS = 5000, YEAR = 31536000;

const json = (data, status = 200, headers = {}) =>
  new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', ...headers } });
const pick = (v, list) => (list.includes(v) ? v : '');
const num = (v, lo, hi) => (Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : null);

async function hash(text) {
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(d)].map(b => b.toString(16).padStart(2, '0')).join('');
}

// Unlocking stores HMAC(password, session) in a cookie, so changing the password locks everyone out again.
async function pass(env, token) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', enc.encode(env.SUBMIT_PASSWORD), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return [...new Uint8Array(await crypto.subtle.sign('HMAC', key, enc.encode(token)))].map(b => b.toString(16).padStart(2, '0')).join('');
}
const FAILS_PER_HOUR = 50; // for the whole site, which makes guessing a short password slow

// Rebuilds the event from known fields, so nothing else a client sends is stored.
export function cleanEvent(id, x) {
  if (!/^[a-z0-9]{6,24}$/.test(id) || !x || typeof x !== 'object') return null;
  const t = Number.isFinite(x.t) && x.t > 1.6e12 && x.t < Date.now() + 864e5 ? Math.round(x.t) : null;
  if (!t || !BIRDS.includes(x.b)) return null;
  const f = Array.isArray(x.f) && x.f.length === 24 && x.f.every(Number.isFinite) ? x.f.map(v => Math.round(num(v, -200, 200))) : [];
  return { id, t, b: x.b, s: pick(x.s, SOUNDS[x.b]), c: pick(x.c, CONTEXTS), did: pick(x.did, ACTIONS),
    ok: typeof x.ok === 'boolean' ? x.ok : null, d: num(x.d, 0, 86400), pk: num(x.pk, 0, 100), src: x.src === 'mic' ? 'mic' : 'tap', f };
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url), path = url.pathname, method = req.method;
    if (!path.startsWith('/api/')) return env.ASSETS.fetch(req);
    try {
      if (method !== 'GET' && req.headers.get('origin') !== url.origin) return json({ error: 'bad origin' }, 403);
      if (env.LIMITER) {
        const { success } = await env.LIMITER.limit({ key: req.headers.get('cf-connecting-ip') || 'local' });
        if (!success) return json({ error: 'too many requests' }, 429);
      }
      // The secret lives only in the cookie. The database holds its hash.
      const token = /(?:^|;\s*)sid=([a-f0-9]{64})(?:;|$)/.exec(req.headers.get('cookie') || '')?.[1];
      if (path === '/api/me' && method === 'GET') {
        const sid = token || [...crypto.getRandomValues(new Uint8Array(32))].map(b => b.toString(16).padStart(2, '0')).join('');
        const secure = url.protocol === 'https:' ? '; Secure' : '';
        return json({ id: (await hash(sid)).slice(0, 16) }, 200, { 'set-cookie': `sid=${sid}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${YEAR}${secure}` });
      }
      if (!token) return json({ error: 'no session' }, 401);
      const uid = await hash(token);

      const secure = url.protocol === 'https:' ? '; Secure' : '';
      const given = /(?:^|;\s*)adm=([a-f0-9]{64})(?:;|$)/.exec(req.headers.get('cookie') || '')?.[1];
      // With no password configured, nobody can submit.
      const unlocked = !!(env.SUBMIT_PASSWORD && given && await hash(given) === await hash(await pass(env, token)));
      if (path === '/api/unlock' && method === 'GET') return json({ unlocked });
      if (path === '/api/unlock' && method === 'POST') {
        if (!env.SUBMIT_PASSWORD) return json({ error: 'not configured' }, 503);
        const hour = Date.now() - 36e5;
        const { n } = await env.DB.prepare('SELECT COUNT(*) AS n FROM unlock_fails WHERE t > ?').bind(hour).first();
        if (n >= FAILS_PER_HOUR) return json({ error: 'too many attempts' }, 429);
        const text = await req.text();
        let guess; try { guess = text.length < 500 ? JSON.parse(text).password : null; } catch { guess = null; }
        if (typeof guess !== 'string' || await hash(guess) !== await hash(env.SUBMIT_PASSWORD)) {
          await env.DB.batch([env.DB.prepare('DELETE FROM unlock_fails WHERE t <= ?').bind(hour), env.DB.prepare('INSERT INTO unlock_fails (t) VALUES (?)').bind(Date.now())]);
          return json({ error: 'wrong password' }, 403);
        }
        return json({ unlocked: true }, 200, { 'set-cookie': `adm=${await pass(env, token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${YEAR}${secure}` });
      }

      if (path === '/api/log' && method === 'GET') {
        const { results } = await env.DB.prepare('SELECT body FROM events WHERE uid = ? ORDER BY t DESC LIMIT 1000').bind(uid).all();
        return json(results.map(r => JSON.parse(r.body)));
      }
      if (path === '/api/log' && method === 'DELETE') {
        await env.DB.prepare('DELETE FROM events WHERE uid = ?').bind(uid).run();
        return json({ ok: true });
      }
      const id = /^\/api\/log\/([a-z0-9]{6,24})$/.exec(path)?.[1];
      if (id && method === 'DELETE') {
        await env.DB.prepare('DELETE FROM events WHERE uid = ? AND id = ?').bind(uid, id).run();
        return json({ ok: true });
      }
      if (id && method === 'PUT') {
        if (!unlocked) return json({ error: 'locked' }, 403);
        const text = await req.text();
        if (text.length > 4096) return json({ error: 'too large' }, 413);
        let body; try { body = JSON.parse(text); } catch { return json({ error: 'bad json' }, 400); }
        const e = cleanEvent(id, body);
        if (!e) return json({ error: 'bad event' }, 400);
        const r = await env.DB.prepare(`INSERT INTO events (uid, id, t, bird, sound, body)
          SELECT ?1, ?2, ?3, ?4, ?5, ?6 WHERE (SELECT COUNT(*) FROM events WHERE uid = ?1 AND id <> ?2) < ${MAX_EVENTS}
          ON CONFLICT (uid, id) DO UPDATE SET t = excluded.t, bird = excluded.bird, sound = excluded.sound, body = excluded.body`)
          .bind(uid, id, e.t, e.b, e.s, JSON.stringify(e)).run();
        return r.meta.changes ? json({ ok: true }) : json({ error: 'log full' }, 409);
      }
      // Other people's labelled sounds: no times, no ids, at most 200 per person so nobody dominates.
      if (path === '/api/pool' && method === 'GET') {
        const bird = url.searchParams.get('bird');
        if (!BIRDS.includes(bird)) return json({ error: 'bad bird' }, 400);
        const { results } = await env.DB.prepare(`SELECT uid, body FROM (
            SELECT uid, body, t, ROW_NUMBER() OVER (PARTITION BY uid ORDER BY t DESC) AS n
            FROM events WHERE bird = ?1 AND sound <> '' AND uid <> ?2)
          WHERE n <= 200 ORDER BY t DESC LIMIT 1500`).bind(bird, uid).all();
        const people = new Map();
        for (const r of results) {
          const { b, s, c, did, ok, f } = JSON.parse(r.body);
          if (!people.has(r.uid)) people.set(r.uid, []);
          people.get(r.uid).push({ b, s, c, did, ok, f });
        }
        return json([...people.values()]);
      }
      return json({ error: 'not found' }, 404);
    } catch (err) {
      console.error(err);
      return json({ error: 'server error' }, 500);
    }
  }
};
