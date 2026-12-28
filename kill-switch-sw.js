/* 김기범의 간호노트 — 킬 스위치 (비상용)
 *
 * 사용법: 이 파일 내용을 그대로 복사해 호스팅의 sw.js 를 덮어쓰고 재배포한다.
 *  → 사이트를 방문한 브라우저에서 캐시가 전부 삭제되고, 서비스워커가 스스로 등록 해제된다.
 *  → 이후에는 순수한 네트워크 요청만 일어나며, 필요하면 sw.js 를 지우거나 프로젝트를 삭제하면 끝.
 */
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys()
      .then(function (keys) { return Promise.all(keys.map(function (k) { return caches.delete(k); })); })
      .then(function () { return self.registration.unregister(); })
      .then(function () { return self.clients.matchAll({ type: 'window' }); })
      .then(function (clients) {
        clients.forEach(function (c) { try { c.navigate(c.url); } catch (e) {} });
      })
  );
});
self.addEventListener('fetch', function () { /* 아무것도 가로채지 않는다 */ });
