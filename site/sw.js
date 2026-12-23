// الشبكة أولًا دائمًا، فلا يرى الزائر نسخة قديمة. المخزن يُستخدم عند انقطاع الإنترنت فقط.
// المكتبات في vendor لا تتغير، فتُقرأ من المخزن مباشرة.
const BOX = 'khatwa-2';
const keep = (e, key, res) => { if (res.ok && res.type === 'basic') { const copy = res.clone(); e.waitUntil(caches.open(BOX).then(c => c.put(key, copy)).catch(() => {})); } return res; };
const get = async r => { for (const wait of [250, 1000, 0]) try { return await fetch(r); } catch (x) { if (!wait || !navigator.onLine) throw x; await new Promise(f => setTimeout(f, wait)); } };
/** المخزن قد يتعثر عندما يكون القرص مشغولًا. عندها نكمل من الشبكة. */
const find = key => caches.match(key).catch(() => undefined);
const bare = u => { const x = new URL(u); x.search = ''; x.hash = ''; return x.href; };
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil((async () => { for (const k of await caches.keys()) if (k.startsWith('khatwa-') && k !== BOX) await caches.delete(k); await clients.claim(); })()));
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url); if (r.method !== 'GET' || u.origin !== location.origin || r.headers.has('range')) return;
  const key = bare(r.url);
  e.respondWith((async () => {
    if (u.pathname.includes('/vendor/')) { return await find(key) || keep(e, key, await get(r)); }
    try { return keep(e, key, await get(r)); } catch (x) { const hit = await find(key); if (hit) return hit; throw x; }
  })());
});
self.addEventListener('message', async e => {
  if (e.data !== 'save-all') return; const port = e.ports[0];
  try { const list = await (await fetch('files.json')).json(), c = await caches.open(BOX); for (let i = 0; i < list.length; i += 8) await c.addAll(list.slice(i, i + 8).map(f => new URL(f, registration.scope).href)); port.postMessage({ ok: true, n: list.length }); } catch { port.postMessage({ ok: false }); }
});
