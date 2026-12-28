/* 김기범의 간호노트 — Service Worker (Network-First)
 *
 *  전략: 항상 네트워크에서 최신 파일을 먼저 가져온다 (Network-First).
 *  - 온라인: 호스팅에 올라간 최신 파일을 그대로 보여주고, 받은 사본으로 캐시를 갱신한다.
 *            → 배포자가 파일을 수정·재배포하면 다음 방문(새로고침)에 바로 반영된다.
 *  - 서버가 404·410 을 답하면(사이트·파일 삭제): 옛 캐시를 보여주지 않고 그 응답을 그대로 돌려준다. 해당 캐시도 지운다.
 *  - 서버가 5xx 를 답하면(사이트 중지·점검): 옛 캐시 대신 서버 응답을 그대로 보여준다.
 *  - 진짜 오프라인(네트워크 오류)일 때만 최근 캐시를 사용한다. 단, 캐시는 최대 24시간까지만 유효(지난 캐시는 버림).
 *  - CACHE_VERSION 을 바꿔 재배포하면 activate 에서 이전 캐시·옛 버전을 즉시 삭제한다.
 *  - 완전 킬 스위치: 이 파일 내용을 kill-switch-sw.js 로 덮어써 재배포하면
 *    방문자의 브라우저에서 캐시가 전부 삭제되고 서비스워커가 스스로 해제된다.
 */
var CACHE_VERSION = 'v5';
var CACHE_NAME = 'nursing-note-' + CACHE_VERSION;
var FONT_CACHE = 'nursing-note-fonts-v1';
var OFFLINE_MAX_AGE_MS = 24 * 60 * 60 * 1000; /* 오프라인 폴백 캐시 최대 24시간 */

var CORE_ASSETS = [
  './', './index.html', './manifest.json',
  './app.js', './data-hidden.js', './data-expand.js',
  './data-quiz-a.js', './data-quiz-b.js', './data-quiz-c.js',
  './data-cases.js', './data-nanda-1.js', './data-nanda-2.js', './data-nanda-3.js', './data-nanda-4.js',
  './data-labs.js', './data-tools.js', './data-drug.js', './data-prof.js',
  './data-medterms.js', './data-skills.js', './data-pharm.js',
  './icon-192.png', './icon-512.png', './icon-maskable-512.png', './apple-touch-icon.png', './favicon-32.png'
];
var FONT_HOSTS = ['fonts.googleapis.com', 'fonts.gstatic.com', 'cdn.jsdelivr.net'];

self.addEventListener('install', function (event) {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then(function (cache) {
      return Promise.all(CORE_ASSETS.map(function (url) {
        return cache.add(new Request(url, { cache: 'reload' })).catch(function () { return null; });
      }));
    })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== CACHE_NAME && k !== FONT_CACHE; })
        .map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('message', function (event) {
  if (event.data === 'SKIP_WAITING') self.skipWaiting();
  if (event.data === 'CLEAR_CACHES') {
    event.waitUntil(caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (k) { return caches.delete(k); }));
    }));
  }
});

self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin === self.location.origin) {
    event.respondWith(networkFirst(req));
    return;
  }
  if (FONT_HOSTS.indexOf(url.hostname) !== -1) {
    event.respondWith(cacheFirstFont(req));
  }
});

function isFreshEnough(res) {
  var dateHeader = res.headers.get('date');
  if (!dateHeader) return false;
  var age = Date.now() - new Date(dateHeader).getTime();
  return age <= OFFLINE_MAX_AGE_MS;
}

function networkFirst(req) {
  return caches.open(CACHE_NAME).then(function (cache) {
    return fetch(req, { cache: 'no-store' }).then(function (fresh) {
      if (fresh && fresh.ok) {
        cache.put(req, fresh.clone()).catch(function () {});
        return fresh;
      }
      /* 서버는 살아 있지만 404/410(삭제) → 옛 캐시를 내주지 않는다 */
      if (fresh && (fresh.status === 404 || fresh.status === 410)) {
        cache.delete(req, { ignoreSearch: true }).catch(function () {});
      }
      /* 5xx(중지·점검)·그 밖의 오류 응답도 캐시 대신 그 응답을 그대로 */
      return fresh;
    }).catch(function (err) {
      /* 진짜 오프라인(네트워크 오류)일 때만 최근 캐시로 폴백 */
      return cache.match(req, { ignoreSearch: true }).then(function (cached) {
        if (cached && isFreshEnough(cached)) return cached;
        if (req.mode === 'navigate') {
          return cache.match('./index.html').then(function (shell) {
            if (shell && isFreshEnough(shell)) return shell;
            throw err;
          });
        }
        throw err;
      });
    });
  });
}

function cacheFirstFont(req) {
  return caches.open(FONT_CACHE).then(function (cache) {
    return cache.match(req).then(function (cached) {
      if (cached) return cached;
      return fetch(req).then(function (res) {
        if (res && (res.ok || res.type === 'opaque')) cache.put(req, res.clone()).catch(function () {});
        return res;
      });
    });
  });
}
