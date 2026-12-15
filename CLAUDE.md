# 레슨커넥트AI 프로토타입(MVP) — Claude Code 작업 지침

먼저 `AGENTS.md`를 읽고 프로젝트 목적과 공통 규칙을 확인한다. (`AGENTS.md`의 "내 역할 (Codex)" 항목은 Codex용이다.) `AGENTS.md`에 남은 랜딩페이지 관련 내용이 이 파일과 다르면 이 파일을 따른다. 이 폴더는 이미 구현된 Next.js 프로젝트이므로 새 프로젝트를 만들거나 다른 프레임워크로 교체하지 않는다.

## 응답 언어

- 모든 설명은 한국어로 작성한다. 채팅 답변, 작업 중 진행 안내, 질문, 최종 정리, 커밋 메시지, PR 설명, `design/progress.md` 기록이 모두 해당된다.
- 코드 식별자, 명령어, 파일 경로, 오류 코드(예: `CORRUPT_DATA`), 라이브러리 이름은 원문 그대로 둔다.

## 역할 분담

**Codex = 디자인 시안 담당 / Claude = 실제 코드 구현 담당**

- Codex가 만든 시안과 스펙은 `/design` 폴더에 있다. Claude는 이를 기준으로 실제 코드를 구현·보정한다.
- `/design` 폴더의 파일은 읽기만 하고 수정하지 않는다. 시안과 다르게 구현해야 할 이유가 있으면 먼저 말하고 확인받는다.
- Codex와 같은 파일을 동시에 수정하지 않는다.
- Codex 시안은 참고 자료다. HTML을 그대로 복사하지 말고 현재 구조와 재사용 컴포넌트에 맞게 반영한다.

## 디자인 기준 자료 (우선순위 순)

1. 승인된 Figma 원본
   - 파일: https://www.figma.com/design/RyxzsASpQMGHSrEaHfWGgJ
   - 편집 가능한 Desktop: https://www.figma.com/design/RyxzsASpQMGHSrEaHfWGgJ?node-id=2-44 (서비스 소개 랜딩 시안. 랜딩은 제거되어 현재 구현 대상이 아니다)
   - 편집 가능한 Mobile: https://www.figma.com/design/RyxzsASpQMGHSrEaHfWGgJ?node-id=2-45 (같음)
   - Components & Behavior: https://www.figma.com/design/RyxzsASpQMGHSrEaHfWGgJ?node-id=2-46
   - 같은 파일의 실행 코드 레이어: https://www.figma.com/design/RyxzsASpQMGHSrEaHfWGgJ?node-id=16-154
2. `design/brief.md` — 브랜드 톤, 색상, 폰트, 지금까지의 결정사항
3. `design/specs/` — Codex가 작성한 페이지·섹션별 스펙 (문구, 간격, 인터랙션, 390/1440 차이)
4. `design/prototypes/` — Codex가 만든 정적 HTML 시안
5. `design/mockups/` — 시안 이미지. 구현 전에 직접 열어서 확인한다.
6. `design/assets.manifest.json`, `public/assets` — 사용할 사진과 정보

Codex 시안이 승인된 Figma와 충돌하면 바로 반영하지 말고 차이를 알려 확인받는다.

서비스 소개 랜딩페이지는 사용자 요청으로 제거했다(2026-12-14). 첫 화면 `/`는 앱 홈(프로토타입 MVP)이다. 사용자가 다시 요청하지 않으면 랜딩을 되살리지 않는다. 기존 모바일 앱 파일의 01~12 화면은 변경하지 않는다.

## 유지할 내용과 스타일

첫 화면 `/`는 앱 홈이다. Figma `01_Home_Reference`(23:67) 순서대로 히어로 → 서비스 특징 4개 → 추천 강사(스마트폰 3명·태블릿 가로 5명, `전체보기`) → 다가오는 레슨 → 데모 안내 한 줄이고, 내비(홈·찾기·예약·마이)가 붙는다. 강사를 홈에 한꺼번에 나열하지 않는다. 홈 `강사 찾기`와 내비 `찾기`는 같은 강사 찾기 흐름 1단계 `/find/instrument`로 간다(Figma 프로토타입 순서 05 악기 → 02 취향 → 06 목표·실력 → 07 조건 → 08 찾는 중 → 03 추천 `/find/results` → 04 강사 상세 `/instructors/detail?offer=&from=`). 선택값은 sessionStorage(`lessonconnect:find:v1`)에만 두고, 추천은 선택과 카탈로그가 실제로 겹치는 항목(`lib/find/match.ts`)으로 순서·이유를 만든다. 상세의 `이 강사와 레슨하기`는 예약 흐름(Figma 09 일정 `/book/schedule` → 10 공간 `/book/space` → 11 확인 `/book/confirm` → 12 완료 `/book/complete?id=`, 쿼리 `?offer=&from=`)으로 간다. 흐름의 선택값은 sessionStorage(`lessonconnect:book:v1`)에만 두고, 11에서 확인 체크 후 `예약하기`를 눌러야 LocalStorage 예약 저장소에 쓴다. 실시간 가용성은 없으며 지난 날짜·시각과 이 브라우저에 이미 예약한 시간만 비활성이다. 강사 목록 카드의 `이 강사와 레슨하기`와 예약 목록의 `새 레슨 예약`은 기존 `/bookings/new` 폼을 쓴다. 전체 강사는 `/instructors`(홈 `전체보기`)에서 본다. Figma의 AI 매칭률·별점·찜·알림·'검증된 강사'는 근거 데이터·기능이 없어 옮기지 않는다. 예약 화면은 `/bookings`(목록), `/bookings/new`(생성), `/bookings/detail?id=`(상세), `/bookings/edit?id=`(수정)이다. 화이트 배경, 다크 버튼, Noto Sans KR, 민트 배지, 둥근 카드를 유지한다. 전체 화면을 PNG로 대체하지 않는다.

현재 서비스는 데모다. 예약은 이 브라우저의 LocalStorage에만 저장된다. 실제 AI·예약 확정·결제·문자·개인정보 수집은 연결하지 않는다. 강사 10명은 가상 인물이고 프로필은 AI로 만든 실사 사진이다(실존 인물 아님). 원본 PNG(2:3, 파일 이름 = 강사 slug)는 저장소 밖에 두고 `node scripts/convert-instructor-photos.mjs <원본 폴더> public/assets/instructors`로 `{slug}.webp`(480×720 세로, 카드·추천·상세)와 `{slug}-avatar.webp`(192×192 얼굴 크롭, 예약 흐름 썸네일)를 만든다. 경로는 `lib/bookings/catalog.ts`의 `photo()`가 `photoSrc`·`avatarSrc`로 넣는다. 세로 사진의 위치는 `--lc-portrait-position`(위쪽 기준) 토큰 하나로 맞추고, 사진을 바꾸면 스크립트의 얼굴 중심 값(`FACES`)을 다시 확인한다. WebP를 손으로 편집하지 말고 원본을 바꿔 다시 변환한다. 사용자 결정(2026-12-14)에 따라 화면에는 '예시' 표기 없이 실제 서비스처럼 표시하고, 데모라는 안내는 홈 하단 한 줄만 둔다. 실존 인물·기관 이름, 허위 후기, AI 매칭률·별점, 경력·수상 같은 실적, 실제 예약번호, 운영 실적은 추가하지 않는다.

## 반응형 기준

스마트폰 세로(390×844 기준, 320까지)와 태블릿 가로(1180×820 기준, 1024px 이상) 두 가지를 지원한다. 화면 코드는 하나이고 `app/globals.css`의 `@media(min-width:1024px)` 블록에서만 태블릿 배치를 바꾼다. 스마트폰 배치는 Figma 앱 시안 기준이므로 태블릿 작업 때 바꾸지 않는다.

- 모든 화면(사용자 결정 2026-12-15): 왼쪽 메뉴 + 오른쪽 콘텐츠. 왼쪽 메뉴는 `app/layout.tsx`의 `SideNav`(`components/app/side-nav.tsx`, 경로로 선택 탭 결정: 홈 `/`, 찾기 `/find`·`/instructors`, 예약 `/book`·`/bookings`) 하나이며 스마트폰에서는 숨긴다. 화면 안의 하단 내비(`.lc-bottom-nav`)는 태블릿에서 숨긴다.
- 홈·강사 목록·추천·예약 목록: 카드는 2열 이상 그리드
- 찾기 단계·예약 일정·공간·확인(`.lc-find__body`): 왼쪽 질문·선택 요약(`.lc-find__intro`·`.lc-find__summary`) + 오른쪽 선택지(`.lc-find__main`). 강사 상세: 왼쪽 프로필 + 오른쪽 카드(`.lc-instructor__main`). 예약 생성·수정(`.lc-form-layout`): 왼쪽 안내 + 오른쪽 입력. 오른쪽 열 래퍼는 스마트폰에서 `display:contents`라 세로 순서가 그대로다.
- 예약 상세: 정보·메모 카드 2열. 찾는 중·완료: 가운데 정렬
- 강사 찾기 5단계(사용자 결정 2026-12-15): 화면 끝까지 억지로 늘리지 않고, 오른쪽 열을 고정 높이 `--lc-find-main-height`(480px, 1180 기준 사용 가능 높이의 약 3/4)로 두어 다섯 단계가 같은 하단선에서 끝난다. 타일·카드는 그 안을 나눠 갖는다(악기 4열·장르 5열·목표 4열, 조건은 지역·예산 전체 폭 + 요일·시간대 나란히). 찾는 중도 왼쪽 제목 + 오른쪽 진행 상황으로 같은 구성이다. 폭 1024~1179px에서는 왼쪽 열 210px·제목 26px. 이 조정 블록은 `globals.css`의 태블릿 블록 뒤에 두어야 기본 규칙에 덮이지 않는다. 찾기 사진(`public/assets/find`)은 Figma에서 잘라 온 작은 원본이라 더 키우면 흐려진다.
- 하단 버튼 영역: 오른쪽 정렬 고정 폭(주 버튼 `--lc-tablet-cta`, 이전 `--lc-tablet-cta-secondary`)
- 768~1023px(태블릿 세로)은 스마트폰 배치를 가운데에 둔다

## 프로젝트 구조

- `app/page.tsx`: 첫 화면 `/` = 앱 홈(`components/app/app-home-screen.tsx`)
- `app/bookings/`: 예약 목록·생성·상세·수정 정적 페이지
- `app/instructors/`: 강사 목록, `detail/` 강사 상세(쿼리)
- `app/find/`, `components/find/`, `lib/find/`: 강사 찾기 단계·찾는 중·추천 화면과 선택 상태·추천 계산
- `app/book/`, `components/book/`, `lib/book/`: 강사 상세에서 이어지는 예약 흐름(일정·공간·확인·완료)과 선택 상태·달력 계산
- `components/app/`, `components/bookings/`: 앱 홈·강사 카드·강사 목록·내비(하단 내비, 태블릿 왼쪽 메뉴 `side-nav.tsx`), 예약 화면 컴포넌트
- `components/ui/`: 재사용 Button(shadcn/ui 방식)·Field·Badge·Alert·Header·Confirm Dialog
- `lib/bookings/`: 예약 저장소(LocalStorage v2)·경로 상수(`routes.ts`의 `HOME_HREF = '/'`)·검증·포맷
- `scripts/convert-instructor-photos.mjs`: 강사 원본 사진 → `public/assets/instructors`의 WebP(세로·아바타) 변환
- `app/globals.css`: 디자인 토큰(`--lc-*`), 레이아웃, 접근성 스타일
- `app/layout.tsx`: 한국어 문서, 로컬 글꼴, 메타데이터, 태블릿 왼쪽 메뉴(`SideNav`)
- `next.config.ts`: 정적 export. production build 결과는 `out/`
- `.figma/make/`: Figma 실행·배포 설정. 배포 명령은 사용자 승인 전 실행하지 않는다.
- `tests/`: 앱 홈·예약 흐름 Playwright 검사(`app-integration.spec.ts` 등, 화면 너비 320/390과 태블릿 가로 1024×768/1180×820)
- `design/`: Codex 시안·스펙과 디자인 참고 자료 (읽기 전용)

## 코드 규칙

- 정적 export 구성이다. 서버 전용 기능(API 라우트, 서버 액션, 동적 렌더링 등)을 추가하지 않는다.
- 이 프로젝트의 Next.js 버전은 학습 데이터와 API·규칙이 다를 수 있다. 코드 작성 전 `node_modules/next/dist/docs/`의 관련 문서를 확인하고 deprecation 안내를 따른다.
- 색상·폰트·간격은 하드코딩하지 말고 `app/globals.css`의 디자인 토큰을 사용하거나 확장한다.
- 반복되는 버튼과 카드는 재사용한다. 버튼은 `components/ui/button.tsx`를 사용한다.
- 상태나 이벤트가 필요한 곳에만 클라이언트 컴포넌트를 사용한다.
- 접근성: 이미지 대체 텍스트, 의미 있는 버튼·링크 문구, 키보드 조작, 모달 포커스 가두기와 Escape 닫기·포커스 복귀, `prefers-reduced-motion` 대응을 유지한다.

## 실행과 검증

1. Node.js와 npm을 확인한다. 개발 환경에서는 Node 24를 사용했다.
2. `npm ci`
3. `npm run dev` → 터미널에 표시되는 `http://localhost:3000` 주소에서 확인. 개발 모드에서 임의의 IP 주소로 바꾸면 Next.js의 개발 서버 연결이 차단될 수 있다.
4. `npm run build`, `npm run typecheck`
5. 브라우저 검사: `PLAYWRIGHT_BROWSERS_PATH=.cache/ms-playwright npx playwright install chromium --only-shell` 후, 별도 터미널에서 `npm run dev -- --port 3100`을 실행하고 `PLAYWRIGHT_BROWSERS_PATH=.cache/ms-playwright npm test`. 기본 검사 주소는 `http://localhost:3100`이다. 다른 주소는 `LANDING_TEST_URL` 환경 변수로 지정한다.

하단 내비와 화면 간 이동, 입력 전 비활성/입력 후 활성, 확인 창의 Escape 닫기와 포커스 복귀, 가로 넘침, 이미지와 대체 텍스트, 콘솔 오류를 확인한다. `npm run dev`가 이미 실행 중이면 같은 폴더에서 두 번째 개발 서버가 뜨지 않으므로 `LANDING_TEST_URL`로 실행 중인 주소를 지정한다. 디자인과 실제 동작 검증을 구분해서 보고한다.

## 작업 방식

- 현재 구현을 실행하고 Figma의 Desktop/Mobile(또는 요청받은 Codex 시안)을 실제로 읽은 뒤 차이가 큰 부분부터 보정한다. 변경 범위를 작게 유지한다.
- 한 번에 한 섹션 또는 한 기능씩 작업한다.
- 작업이 끝나면 바뀐 파일, 시안과 다르게 구현한 부분, 검증 결과를 짧게 정리해서 알려준다.
- Figma MCP 연결은 사용하는 Claude Code 환경에서 별도로 인증해야 하며 이 폴더에는 토큰이나 계정 정보가 없다. 연결되지 않으면 접근했다고 주장하지 않는다.
- Figma의 코드와 이 로컬 폴더는 자동 동기화되지 않는다. 한쪽을 수정한 뒤 다른 쪽이 바뀌었다고 가정하지 않는다. 결과를 검증한 뒤 반영 경로를 명시한다.
- 재설계, 프레임워크 교체, 새로운 서비스 연동은 별도 요청이 있을 때만 진행한다.
- 승인 전 외부 게시, 배포, 실제 서비스 연결은 하지 않는다.

## Figma 미리보기 유지보수

`.figma/make/dev`는 현재 코드 레이어의 정확한 미리보기 호스트를 `LESSONCONNECT_FIGMA_PREVIEW_HOST`로 전달한다. `next.config.ts`는 이 호스트만 추가 허용한다. 일반 로컬 실행에는 이 환경 변수가 필요 없다. Figma가 미리보기 주소를 바꾸면 실제 표시되는 새 호스트를 확인한 후 갱신한다. 와일드카드 전체 허용이나 보안 검사 비활성화로 대체하지 않는다.

`.figma/make/install`은 중단된 설치 파일 때문에 발생한 ENOTEMPTY 오류를 방지하기 위해 기존 `node_modules`를 임시 폴더로 옮긴 후 `npm ci`를 실행한다. 프로젝트 소스는 삭제하지 않는다.

재사용 Button은 클라이언트 초기화가 완료된 뒤 활성화된다. Figma의 첫 로딩이 느릴 때 클릭이 사라지던 문제를 해결한 동작이므로 유지한다. 실제 사용자 기능과 상태가 준비되기 전에 버튼만 활성화하지 않는다.

## VS Code에서 이어가기

`lessonconnect-landing.code-workspace`를 VS Code의 파일 → 파일에서 작업 영역 열기로 연다. 권장 확장에 포함된 Anthropic의 공식 Claude Code를 설치하고 본인 계정으로 로그인한다. 처음에는 현재 프로젝트를 실행·검수하는 작업부터 시작한다.

공식 설치 안내: https://code.claude.com/docs/en/vs-code
