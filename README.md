# 김기범의 간호노트 — 외부 배포용 웹·PWA 패키지

`김기범의 간호노트 v1.0.0`(피클 미니앱 `mini-apps/nursing-prep` 최신 배포본)을 피클 밖의 **독립 웹사이트 + 홈 화면에 추가하는 앱(PWA)**으로 어디서든 실행·배포할 수 있게 묶은 패키지다.

- 국시 8과목 **381문항** · 통합 사례 **28건(113문항)** · 의학용어 **364** · 핵심 술기 **40** · 약물 **190** · NANDA **277진단** · 임상검사 **91항목** · 암기카드 **112** · 약물계산 **72** · 교수님 단답 **166문항** · 학습 게임 **10종**(교수님 피하기·임상검사·NANDA·약물계산·오답 서바이벌 + 심전도 응급 판독·약물 짝 메모리·응급실 KTAS 분류·해부학 라벨링·간호 계산 릴레이) · 간호사 가챠 **61종**(5등급 · 천장 10/30/80 · 도감 완성도 · 세트 보너스) · 진화 **15단계**(Lv.1~15) · 일일·주간 퀘스트 · 뱃지 21종 · 국시 모의고사(50문항·60분) · 학습 통계 · 통합 검색 · D-day · 오늘의 한 문제 · 오늘의 보스전 · 오답 도감 · 실습 도구(핵심술기 20 · 타이머 등)
- 모바일(390px) 그대로 + PC 데스크톱(1024~1440px+) 레이아웃·호버·키보드 단축키 최적화
- 버전 표기: `김기범의 간호노트 v1.0.0` — `<title>` · 홈 히어로 배지 · 푸터 · `manifest.json` · PWA 안내 전반에 `v1.0.0`
- PWA: `manifest.json` + 픽셀 아트 아이콘(`icon-192.png` · `icon-512.png` · `icon-maskable-512.png` · `apple-touch-icon.png`) + 오프라인 캐시 `sw.js`
- 학습 기록(EXP · 진화 · 가챠 · 보스전 · 오답 도감 · 의학용어 즐겨찾기 등)은 모두 브라우저 `localStorage`에 기기별로 저장된다. 서버·계정·로그인은 필요 없다.

---

## 1. 패키지 구성

| 파일 | 설명 |
|---|---|
| `index.html` | 앱 본체. `<head>`에 웹폰트 CDN(Galmuri11 · Press Start 2P · DSEG7 Classic · Pretendard), PWA 메타, 데스크톱 CSS·키보드 스크립트 포함 |
| `app.js` | 원본 미니앱 로직 그대로 |
| `data-*.js` (17개) | 문제·사례·NANDA·검사·약물·의학용어·술기 등 데이터 + `data-expand.js`(2026-12-28 초대형 확장: 추가 문항·암기카드·약물계산·술기·의학용어·게임 5종 데이터) |
| `manifest.json` | PWA 앱 정보(이름 `김기범의 간호노트 v1.0.0`·아이콘·바로가기 3개) |
| `sw.js` | 서비스워커 — **Network-First(네트워크 우선)** 캐시 |
| `kill-switch-sw.js` | 비상용 킬 스위치 — `sw.js` 자리에 덮어쓰면 방문자 캐시·서비스워커가 스스로 제거된다 |
| `icon-192.png` · `icon-512.png` · `icon-maskable-512.png` · `apple-touch-icon.png` · `favicon-32.png` | 픽셀 아트 앱 아이콘(원본 도트 간호사 스프라이트) |
| `_headers` / `vercel.json` | `sw.js`·`index.html`이 CDN/브라우저에 오래 캐시되지 않게 하는 헤더 설정(Cloudflare Pages·Netlify / Vercel) |
| `robots.txt` | 검색엔진 색인 차단(공개하고 싶으면 지우면 된다) |
| `.nojekyll` | GitHub Pages에서 Jekyll 가공 없이 올린 파일을 그대로 서빙하게 하는 빈 파일 |

함께 만든 파일

- `../nursing-note-standalone.html` — **단일 HTML 파일**(모든 JS·CSS·폰트·아이콘 내장, 4.1MB). 서버 없이 더블클릭으로 바로 열린다. 오프라인에서도 도트 폰트까지 그대로 나온다.
- `../nursing-note-web.zip` — 위 폴더를 그대로 압축한 파일(배포용 업로드에 사용).
- `../nursing-note-build/build_standalone.py` — `nursing-note-web/` 파일을 고친 뒤 단일 HTML을 다시 만드는 스크립트.

---

## 2. 1분 무료 배포 가이드 (초보자용)

> 결론: **Cloudflare Pages에 폴더째 드래그&드롭**이 가장 빠르고 무료다. (계정 소유·수정·중지·접근 잠금까지 한 곳에서 통제된다.)

### 방법 A — Cloudflare Pages (추천, 1분)

1. <https://dash.cloudflare.com> 에 로그인(없으면 무료 가입). **반드시 본인 계정으로** 한다.
2. 왼쪽 메뉴 **Workers & Pages** → **Create(만들기)** → **Pages** 탭 → **Upload assets(직접 업로드 / Drag and drop)** 선택.
3. 프로젝트 이름을 `nursing-note` 등으로 적는다 → 주소가 `https://nursing-note.pages.dev`로 만들어진다.
4. `nursing-note-web.zip`을 풀고, 그 안의 `nursing-note-web` 폴더(=`index.html`이 들어 있는 폴더)를 통째로 업로드 창에 끌어다 놓는다.
5. **Deploy site(배포)** 클릭 → 10~30초 뒤 `https://<프로젝트이름>.pages.dev` 접속 완료.

### 방법 B — Netlify Drop (1분)

1. <https://app.netlify.com> 에 **먼저 로그인**(로그인해야 사이트가 본인 계정 소유로 남는다).
2. <https://app.netlify.com/drop> 에 `nursing-note-web` 폴더를 끌어다 놓는다 → `https://<랜덤이름>.netlify.app` 생성.
3. Site configuration → Change site name 으로 주소를 바꿀 수 있다.

### 방법 C — Vercel (GitHub 연동)

1. <https://vercel.com> 로그인 → **Add New → Project** → GitHub 저장소(아래 방법 D의 저장소) 선택 → Framework Preset `Other` → Deploy.
2. 또는 CLI: `npx vercel --prod` 를 `nursing-note-web` 폴더에서 실행.

### 방법 D — GitHub Pages

1. GitHub에 새 저장소(Public)를 만든다.
2. `nursing-note-web` 폴더 **안의 파일들**(index.html 등)을 저장소 루트에 업로드한다.
3. 저장소 **Settings → Pages → Build and deployment → Source: Deploy from a branch → Branch: `main` / `/ (root)` → Save**.
4. 1~2분 뒤 `https://<아이디>.github.io/<저장소이름>/` 에서 열린다.

> GitHub Pages는 10분 정도 캐시가 끼지만, 서비스워커가 항상 네트워크에서 최신 파일을 먼저 받아오므로(Network-First) 수정·재배포 결과가 다음 방문에 그대로 반영된다.

---

## 3. 스마트폰·PC에 앱처럼 설치 (PWA)

앱 정보와 홈 화면 설치 안내에는 버전 표기 `v1.0.0`이 포함된다.

| 기기 | 방법 |
|---|---|
| iPhone / iPad (Safari) | 사이트를 연 뒤 **공유(⬆️) → 홈 화면에 추가**. 홈 화면 아이콘(도트 간호사)으로 전체 화면 실행 |
| Android (Chrome) | 주소창 오른쪽 **메뉴(⋮) → 앱 설치**(또는 홈 화면에 추가) |
| PC Chrome / Edge | 주소창 오른쪽 **설치 아이콘(⊕/모니터) 클릭 → 설치** |

- 한 번 열면 필요한 파일이 브라우저에 캐시되어 **지하철·비행기 등 오프라인에서도 실행**된다(오프라인 폴백은 최대 24시간 유효).
- 학습 기록은 설치한 기기의 브라우저 `localStorage`에 남는다. 기기마다 따로 쌓이며, 브라우저 사이트 데이터 삭제 시 함께 지워진다.

---

## 4. 서버 없이 로컬에서 열기

- **단일 파일**: `nursing-note-standalone.html`을 더블클릭(또는 폰으로 파일 전송 후 브라우저로 열기). 인터넷 없이도 도트 폰트까지 완전히 동작한다.
- **폴더 그대로 로컬 서버로**:

```bash
cd nursing-note-web
python3 -m http.server 8000
# 브라우저에서 http://localhost:8000 접속
```

---

## 5. [소유권 · 완전 통제 · 즉시 중지 · 접근 잠금 가이드]

### 5-1. 단독 소유권 — 누군가가 뺏을 수 없다

- 이 패키지는 **기범님 본인 계정**(Cloudflare / Netlify / Vercel / GitHub)에만 올린다. 사이트·저장소·프로젝트의 삭제·수정·이전 권한은 그 계정의 소유자에게만 있다. 다른 사람은 URL을 알아도 **코드를 바꾸지 못하고, 사이트를 멈추거나 다른 곳으로 옮길 수 없다**(정적 사이트에는 서버 관리자 계정 같은 것이 없다).
- **계정 2단계 인증(2FA)을 켜 둔다** — Cloudflare·GitHub: Settings → Security → Two-factor authentication / Netlify·Vercel: Account → Security. 이메일·비밀번호를 공유하지 않는다.
- **초대(협업자) 기능을 추가하지 않는다.** Git 연동(GitHub Pages·Vercel·Cloudflare Git)을 쓸 경우 저장소 Collaborator도 본인만 둔다.
- 도메인 주소(`<이름>.pages.dev` 등)는 프로젝트 이름으로 정해진다. 같은 이름을 다른 사람이 먼저 선점하지 못하게 **원하는 이름으로 본인이 먼저 만든다**. 이름을 바꾸면 이전 주소는 더 이상 이 사이트를 가리키지 않는다.
- 백업: 이 폴더(`nursing-note-web/`)와 `nursing-note-standalone.html`을 본인 클라우드/PC에 보관하면 언제든 새 호스팅에 다시 올려 복원할 수 있다.

### 5-2. 즉시 수정 방법 (30초 내 반영)

- **파일 직접 수정 → 재업로드(드래그&드롭)**
  - Cloudflare Pages: 프로젝트 → **Create new deployment** → 수정한 폴더를 다시 끌어다 놓기.
  - Netlify: 사이트 → **Deploys → Drag and drop your site output folder here** 에 수정 폴더를 다시 끌어다 놓기(새 배포가 잠시 뒤 자동 교체).
  - GitHub Pages / Vercel(Git 연동): 수정한 파일을 GitHub 저장소에 커밋(push) → 자동 재배포.
- **어떤 파일을 고치나**: 문제·사례·용어·술기·약물·NANDA 문항은 `data-*.js`(평범한 JS 배열), 문구·화면은 `index.html`/`app.js`. 저장 후 새로고침하면 바로 반영된다.
- **캐시 때문에 옛 화면이 보이면**: `sw.js`의 `CACHE_VERSION`을 `v1` → `v2`로 바꿔 함께 올리면 이전 캐시까지 즉시 교체된다. (서비스워커가 Network-First라 보통은 버전을 안 바꿔도 다음 방문에 최신 파일이 뜬다.)
- **단일 HTML도 갱신**: `nursing-note-standalone.html`은 내장 파일이므로, 수정한 폴더로 다시 빌드해야 한다: `python3 exports/nursing-note-build/build_standalone.py` (인터넷 필요, 폰트를 CDN에서 내려받아 내장). 배포용 폴더(`nursing-note-web/`)는 이 스크립트와 무관하게 그대로 올리면 된다.

### 5-3. 서버(사이트) 즉시 중지 · 삭제

사이트를 내리면 방문자는 **옛 페이지가 아니라 호스팅의 404/오류 화면**을 보게 된다(서비스워커가 404·5xx 응답에서는 캐시를 내주지 않는다). 진짜 오프라인 상태에서만 최대 24시간 캐시가 보이고, 그 뒤에는 사라진다.

| 플랫폼 | 즉시 중지·삭제 절차 |
|---|---|
| **Cloudflare Pages** | 대시보드 → **Workers & Pages → 프로젝트 선택 → Settings → General → Delete project** (또는 상단 ⋯ → Delete). 삭제 즉시 `*.pages.dev` 접속이 끊긴다. 잠시만 닫고 싶으면 대신 같은 폴더에 안내용 `index.html`(한 줄 "점검 중")을 올려 덮으면 된다. |
| **Netlify** | 사이트 선택 → **Site configuration → General → Danger zone → Delete site**. (일시 중지는 유료 기능이라, 무료로는 삭제하거나 안내 페이지로 덮는다.) |
| **Vercel** | 프로젝트 → **Settings → General → Delete Project**. Git 저장소의 자동 배포를 멈추려면 프로젝트 → Settings → Git → Disconnect. |
| **GitHub Pages** | 저장소 → **Settings → Pages → Source를 None으로 변경**(게시 즉시 중단). 또는 저장소를 Private로 전환(Free 플랜에서는 Pages도 함께 내려간다) / 저장소 삭제. |

**캐시까지 방문자 브라우저에서 완전히 지우기(킬 스위치)** — 사이트를 내리기 전에 한 번 배포해 두면 좋다:

1. `kill-switch-sw.js` 내용을 복사해 `sw.js`에 덮어쓰고 재배포한다.
2. 그 사이트를 다시 방문한 브라우저는 **모든 캐시를 삭제하고 서비스워커를 스스로 해제**한다(등록 해제 후 자동 새로고침).
3. 그다음 사이트를 삭제하거나 `sw.js`·파일을 지우면 끝. (사이트를 이미 삭제했다면 위 표대로 404가 가므로, 캐시는 오프라인 24시간 뒤 자동 만료된다.)

### 5-4. 원치 않는 사람 접속 차단 (진짜 접근 잠금)

- **정적 사이트의 JS 비밀번호는 잠금이 아니다.** 페이지 소스 보기·개발자도구로 우회되며 파일도 그대로 내려받힌다. 링크를 아는 사람을 막으려면 **서버(엣지)에서 입구를 막아야 한다.**
- 해법: **Cloudflare Zero Trust Access** — 무료 플랜에서 **허용한 이메일(최대 50명)만** 사이트에 들어올 수 있다. 허용 목록에 없는 사람은 사이트 자체를 열지 못하고, 입력한 이메일로 온 6자리 일회용 코드(OTP)를 넣어야 열린다. (Cloudflare 계정만 있으면 되고, 신규 Zero Trust 조직은 무료 플랜 활성화 시 결제수단 등록을 요구할 수 있다. 2026년 기준 무료 50명.)
- **준비**: 사이트는 위 방법 A(Cloudflare Pages)로 올린다. `nursing-note.pages.dev` 주소가 대상이다.
- **설정 순서**
  1. <https://one.dash.cloudflare.com> (Zero Trust) → 처음이면 팀 이름 정하고 **Free 플랜** 선택.
  2. **Settings → Authentication → Login methods → Add new** → **One-time PIN** 추가(새 조직은 기본 제공이 아닐 수 있다).
  3. **Access → Applications → Add an application → Self-hosted**.
     - Application name: `간호노트`
     - Session Duration: 원하는 만큼(예: `24 hours`, 짧을수록 자주 인증).
     - **Public hostnames** 에 2줄을 넣는다:
       - Subdomain `nursing-note` (또는 비워 두면 본 주소), Domain `nursing-note.pages.dev` → **본 사이트 주소**
       - Subdomain `*`, Domain `nursing-note.pages.dev` → **미리보기 배포 주소들까지 막기**
  4. **Policies → Add a policy**: Action **Allow**, Include → Selector **Emails** → `기범님 이메일`(허용할 사람 이메일을 한 줄에 하나씩). Save.
  5. 시크릿(비공개) 창에서 `https://nursing-note.pages.dev` 접속 → Cloudflare 로그인 화면으로 넘어가고, 허용 이메일로 받은 6자리 코드를 넣어야 열리면 성공.
- **사람을 빼거나 추가할 때**: 같은 정책의 Emails 목록에서 이메일을 지우거나 추가 → Save. 지운 사람은 세션이 끝나는 즉시(또는 Access → Sessions에서 강제 해제) 못 들어온다. 추가할 사람에게는 그 이메일과 사이트 주소만 보내면 된다(코드가 스팸함에 갈 수 있음을 알려 준다).
- **알아둘 점**: 이 잠금은 "서버 입구"를 막는 것이다. 이미 화면을 본 사람이 캡처·저장한 내용까지 회수하지는 못한다. Pages 프로젝트 설정의 *Enable access policy*는 **미리보기 배포만** 막고 본 주소(`*.pages.dev`)는 막지 않으므로, 위 3번처럼 **Zero Trust Access 애플리케이션에 본 주소 호스트네임을 직접 추가**해야 한다.
- GitHub Pages(Free)는 사이트를 비공개로 만들 수 없고, Netlify·Vercel의 비밀번호 보호는 유료다. 무료로 진짜 잠금이 필요하면 Cloudflare Pages + Zero Trust Access를 쓴다.

---

## 6. 서비스워커·캐시 정책 (Network-First)

- **항상 네트워크 먼저**: `sw.js`는 모든 요청을 호스팅에 **`cache: 'no-store'`**로 먼저 요청한다. 성공하면 응답을 그대로 주고 캐시 사본만 갱신한다 → **파일을 수정·재배포하면 다음 방문에 바로 최신 내용**이 보인다.
- **서버가 404/410**(삭제된 파일·삭제한 사이트): 옛 캐시를 돌려주지 않고 그 404 응답을 그대로 보여주며 해당 캐시를 지운다.
- **서버가 5xx**(중지·점검·일시 장애): 옛 캐시 대신 서버 응답을 그대로 보여준다.
- **진짜 오프라인**(네트워크 연결 실패)일 때만 캐시로 폴백하고, **캐시는 24시간까지만** 유효하다(그보다 오래된 캐시는 버린다).
- **폰트 CDN 캐시**는 별도 캐시(`nursing-note-fonts-v1`)에만 저장해 오프라인 때 글꼴이 유지되게 했다.
- **버전 교체**: `sw.js`의 `CACHE_VERSION` 문자열을 바꿔 배포하면 이전 `nursing-note-*` 캐시를 activate 단계에서 삭제한다.
- **킬 스위치**: `kill-switch-sw.js`를 참고(5-3절).

---

## 7. 피클 전용 링크 정리

- 원본 미니앱에 있던 **피클 앱 전용 AI 요청 링크 2개**(과목·챕터 문제 추가 요청 / 사례 추가 제작 요청)는 외부 웹에서는 동작하지 않으므로 **버튼으로 바꾸고 안내 시트**를 띄운다. ("AI 문제 추가 출제는 피클 앱 안에서만 동작한다" 안내)
- 피클 앱 딥링크(피클 스킴 · 프롬프트 스킴)는 패키지 전체에 남아 있지 않다. 외부 배포 파일(index.html · app.js · data-*.js · sw.js · manifest.json) 어디에도 해당 스킴 링크는 0건이다.

---

## 8. PC 데스크톱·키보드 편의 기능

- **1024px 이상**: 최대 폭 1120px(1440px+ 1240px) 2단 히어로, 탭 9개 한 줄 그리드, 과목 4열 · 사례/챕터/NANDA/술기/용어/약물/임상검사/오답 2열, 게임 3열, 시트는 가운데 모달.
- **마우스 호버/포커스**: 카드·보기·버튼의 픽셀 하드섀도 리프트, 키보드 포커스는 노란 3px 링.
- **키보드**: 문제 보기에서 **`1`~`5`**(또는 `A`~`E`) 보기 선택 · **`↑`/`↓`** 이동 · **`Enter`** 다음 문제/결과, 교수님 피하기·약물계산 입력칸은 **`Enter`** 제출(정답이면 자동 다음 문제). PC(마우스 포인터)에서만 문제 아래에 단축키 힌트가 표시된다.
- **딥링크/바로가기**: `?tab=quiz`, `?tab=games`, `?tab=medterms` (+ PWA 아이콘 길게 눌러 바로가기 3종).

---

## 9. 검증 결과 (Playwright Headless Chromium)

- 환경: 로컬 `python3 -m http.server`로 `nursing-note-web/` 서빙 · **모바일 390×844 / PC 1280×800** · `file://` 단일 HTML도 동일 뷰포트
- 확인 항목(호스팅·단일 HTML 각각): 탭 9개, 국시 349 · 사례 26(104문항) · 교수님 피하기 121 · 의학용어 359 · 핵심 술기 37 · 약물 190 · NANDA 277 · 임상검사 91 · 약물계산 61, 보스전 출제, 간호사 가챠 뽑기, 오답 도감 자동 수집, `localStorage` 저장→새로고침 유지(풀이 기록·즐겨찾기·가챠·오답), `manifest.json`·아이콘 200, 서비스워커 등록·Network-First(수정 즉시 반영·삭제 파일 404 응답), 가로 넘침 0, 콘솔 오류 0 · 페이지 예외 0 · 네트워크 404/5xx 0건.
- 검증용 임시 HTTP 서버는 테스트 종료 직후 프로세스를 종료했다.

---

## 10. 폰트·저작 고지

- Galmuri11(OFL) · Press Start 2P(OFL) · DSEG7(OFL) · Pretendard(OFL) — 각 CDN 원본 배포 링크를 그대로 참조하며, 단일 HTML에는 OFL 라이선스 폰트 파일을 내장했다.
- 문제·해설·사례·용어 데이터는 기범님 학습용으로 제작된 콘텐츠다. 참고치는 기관·교재마다 다를 수 있으니 최종 확인은 교재·기관 기준으로 한다.

---

## 11. 2026-12-28 초대형 확장 배포 기록

- `sw.js` `CACHE_VERSION` **v2 → v3** (구 캐시 자동 삭제) · `CORE_ASSETS`에 `./data-expand.js` 추가
- 가챠 13종 → **61종**(일반 60% / 희귀 25% / 에픽 11% / 전설 3.5% / 신화 0.5%, 1회·5연차·10연차, 천장 10/30/80, 중복 환급·파편, 도감 완성도·실루엣, 세트 보너스, 시즌 배너) — 기존 13종 ID·장착 슬롯·저장값 그대로 호환
- 학습 게임 5종 → **10종** + 8비트 BGM 루프(게임 탭 · 기본 OFF)
- 간호사 진화 5단계 → **15단계**(Lv.1~15) · 기존 `np_nurse_tier` 값은 강등 없이 유지
- 콘텐츠: 국시 381 · 사례 113 · 의학용어 364 · 술기 40 · 약물 190(해독제 필터) · 암기카드 112 · 약물계산 72 · 단답 166
- 부가: 일일·주간 퀘스트, 뱃지 21종, 모의고사(50문항·60분·저장/이어하기), 학습 통계(과목별·주간·28일 히트맵·약한 과목 복습), 통합 검색(카테고리·최근 검색), 오늘의 한 문제, 국시 D-day, 설정(글자 크기·라이트 모드·BGM/효과음·목표·닉네임·백업/복원/초기화), 첫 실행 온보딩 3장, 도움말·버전 기록
- 접근성: 44px 터치 타깃 · 포커스 링 · `prefers-reduced-motion` 정적 연출 · 아이콘 버튼 aria-label
