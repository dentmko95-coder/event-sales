// 販売記録アプリ:電波がなくてもアプリの画面を開けるようにする
//  ・アプリの画面(このフォルダの index.html)だけを保存する
//  ・電波があるときは最新版を取りに行き、4秒で取れなければ保存済みの画面を出す
//  ・天気の取得やデータ共有の通信には手を出さない
const CACHE = 'event-sales-page-v1';
const PAGE = './';

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE)
      .then((c) => fetch(PAGE, { cache: 'no-store' }).then((res) => { if (!res.ok) throw new Error('HTTP ' + res.status); return c.put(PAGE, res); }))
      .then(() => self.skipWaiting())
  );
});
self.addEventListener('activate', (e) => { e.waitUntil(self.clients.claim()); });

self.addEventListener('fetch', (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;
  const scope = new URL(PAGE, self.location.href).pathname;
  if (url.pathname !== scope && url.pathname !== scope + 'index.html') return;
  e.respondWith(pageFirstFromNetwork());
});

async function pageFirstFromNetwork() {
  const cache = await caches.open(CACHE);
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 4000);
  try {
    const res = await fetch(PAGE, { cache: 'no-store', signal: ctrl.signal });
    clearTimeout(timer);
    if (res.ok) { await cache.put(PAGE, res.clone()); return res; }
  } catch (err) { clearTimeout(timer); }
  const saved = await cache.match(PAGE);
  return saved || new Response('電波がなく、保存済みの画面もありません。電波のある場所で一度開いてください。', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
