/* israel kim's 뮤즈 공장 서비스 워커 — 앱 셸 캐시(네트워크 우선, 오프라인 대체) */
const CACHE = 'muse-office-v23-20';
/* v23-20: 익명 로그인(2026-12-20) — 실시간 연결 전에 firebase.auth().signInAnonymously(). v23-18: 뮤 = muse1, 뮤엣 = muse8 에이전트 ID 통일(옛 muse 제거). v23-17: 뮤·뮤엣 타이틀 통일. v23-16: 뮤식 → 뮤직 자리 이름 정정. v23-15: 네트워크가 응답을 붙잡고 있을 때 무한 대기하지 않고 3.5초 뒤 캐시로 넘어간다 */
const NET_TIMEOUT = 3500;
const ASSETS = [
  './',
  './index.html',
  './styles.css',
  './app.js',
  './manifest.json',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-180.png',
  './icons/icon-32.png',
  './icons/avatar-256.png'
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // Firestore·폰트 등 외부 요청은 그대로 네트워크로
  if (url.origin !== self.location.origin) return;

  // AbortController가 없는 옛 브라우저에서는 타임아웃 없이 그대로 네트워크를 쓴다
  const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = ctrl ? setTimeout(() => ctrl.abort(), NET_TIMEOUT) : null;

  e.respondWith(
    fetch(req, ctrl ? { signal: ctrl.signal } : undefined)
      .then((res) => {
        if (timer) clearTimeout(timer);
        if (res && res.status === 200) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
        }
        return res;
      })
      .catch(() => {
        if (timer) clearTimeout(timer);
        return caches.match(req, { ignoreSearch: true }).then((hit) => hit || caches.match('./index.html'));
      })
  );
});
