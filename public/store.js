// Gives the page the same small store interface it had as a Claude artifact, backed by /api.
{
  const call = async (method, path, body) => {
    const r = await fetch('/api/' + path, { method, body: body && JSON.stringify(body) });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return r.json();
  };
  let me; const id = () => (me ??= call('GET', 'me').then(r => r.id));
  const log = new Map(), heard = [];
  const snap = docs => ({ docs, metadata: { fromCache: false } });
  const own = () => snap([...log].map(([k, v]) => ({ id: k, data: () => v })));
  const fire = () => heard.forEach(f => f(own()));
  const ownLog = {
    doc: k => ({
      set: async v => { await call('PUT', 'log/' + k, v); log.set(k, v); fire(); },
      delete: async () => { await call('DELETE', 'log/' + k); log.delete(k); fire(); }
    }),
    orderBy: () => ownLog, limit: () => ownLog,
    onSnapshot(next, error) {
      heard.push(next);
      id().then(() => call('GET', 'log')).then(list => { list.forEach(e => log.has(e.id) || log.set(e.id, e)); fire(); }).catch(error);
    }
  };
  let poolNext, bird = 'gcc';
  const loadPool = async () => {
    const wanted = bird; await id();
    const people = await call('GET', 'pool?bird=' + wanted);
    // a slow answer for the previous bird must not replace the current one
    if (wanted === bird) poolNext?.(snap(people.map((items, i) => ({ id: 'p' + i, data: () => ({ items }) }))));
  };
  const pool = { onSnapshot(next) { poolNext = next; loadPool().catch(() => {}); } };
  window.store = {
    setBird: b => { if (b !== bird) { bird = b; if (poolNext) loadPool().catch(() => {}); } },
    unlocked: () => id().then(() => call('GET', 'unlock')).then(r => r.unlocked),
    unlock: password => id().then(() => call('POST', 'unlock', { password })),
    deleteAll: async () => { await call('DELETE', 'log'); log.clear(); },
    use: async name => name === 'user' ? { id, can: async () => true } : { collection: p => (p === 'pool' ? pool : ownLog) }
  };
}
