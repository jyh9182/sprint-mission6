# 레슨커넥트AI — 음악 레슨 예약 데모

음악 취향과 일정에 맞는 강사를 찾는 서비스 **레슨커넥트AI**의 **로컬 데모 예약(CRUD)** 프로토타입 앱입니다. 첫 화면(`/`)은 앱 홈입니다.
Next.js 정적 export로 만들었고, 예약 데이터는 브라우저 LocalStorage에만 저장합니다.

> **데모 범위**: 실제 AI 추천, 강사·공간 실시간 가용성, 결제·환불, 로그인, 서버 예약, 문자 발송은 구현하지 않았습니다.
> 강사 10명·가격·공간은 가상 데이터입니다(프로필은 AI로 만든 가상 인물 실사 사진). 화면에는 실제 서비스처럼 표시하고 데모 안내는 홈 하단 한 줄만 둡니다. 예약은 사용 중인 브라우저에만 남습니다.

## 화면과 경로

스마트폰 세로(390 기준)와 태블릿 가로(1180×820 기준, 1024px 이상)에 맞춘 반응형입니다. 태블릿 가로에서는 하단 내비가 왼쪽 사이드바가 되고 홈·예약 목록 카드가 2열로 놓입니다.

| 경로 | 내용 |
|---|---|
| `/` | 앱 홈(첫 화면). Figma 01_Home_Reference 순서: 히어로(`강사 찾기` → 강사 찾기 1단계) → 서비스 특징 4개 → **추천 강사**(스마트폰 3명·태블릿 가로 5명, 카드에서 강사 상세, `전체보기`) → **다가오는 레슨**(저장된 예약 중 다음 예정 1건) |
| `/find/instrument` → `/find/taste` → `/find/goal` → `/find/preferences` → `/find/matching` | 강사 찾기 1~5단계(홈 `강사 찾기`, 하단 내비 `찾기`). 악기 → 음악 취향(최대 3개) → 목표·실력 → 지역·요일·예산 → 찾는 중. 선택 전에는 `다음`이 비활성이고 선택값은 탭을 닫기 전까지 유지됩니다 |
| `/find/results` | 추천 강사. 선택한 조건과 실제로 겹치는 항목(악기·취향·지역·예산·목표·실력)으로 순서와 추천 이유를 보여줍니다. 매칭률·별점은 쓰지 않습니다 |
| `/instructors/detail?offer=…&from=…` | 강사 상세. 소개·레슨 스타일·레슨 정보·공간, 강사 찾기를 마쳤으면 `회원님과 잘 맞는 이유`. `이 강사와 레슨하기` → 예약 흐름 |
| `/book/schedule` → `/book/space` → `/book/confirm` → `/book/complete?id=…` | 강사 상세에서 이어지는 예약 1~3단계와 완료(Figma 09~12). 달력에서 날짜·시작 시간 → 레슨실 → 예약 내용 확인(확인 체크 후 `예약하기`) → 완료. 지난 시간과 이 브라우저에 이미 예약한 시간은 고를 수 없습니다 |
| `/instructors` | 전체 강사(홈 `전체보기`). 가상 강사 10명 카드, 카드에서 바로 사전 선택 예약(뒤로가기는 강사 목록) |
| `/bookings` | 예약 목록. 검색(강사·악기·공간), 상태 필터, 정렬, 5개 단위 페이지. 조건은 URL 쿼리 `q`·`status`·`sort`·`page` |
| `/bookings/new` | 예약 생성. `?offerId=offer-kim-guitar-60&from=home`으로 들어오면 상품만 사전 선택하고 뒤로가기는 홈으로 갑니다 |
| `/bookings/detail?id={UUID}` | 예약 상세. 예정 예약은 수정·취소, 종료·취소된 예약은 기록 삭제 |
| `/bookings/edit?id={UUID}` | 예약 수정. 변경이 없으면 저장 버튼이 비활성이고, 저장하지 않고 나가면 확인 창이 뜹니다 |

정적 export에서는 빌드할 때 예약 ID를 알 수 없습니다. 그래서 `/bookings/[id]` 대신 `?id=` 쿼리를 받는 정적 페이지 하나를 씁니다.
하단 내비게이션의 `마이`는 아직 화면이 없어 "준비 중"으로 표시하며, 눌러도 이동하지 않습니다.

## 실행 방법

필요 환경: Node.js 24(개발 시 v24.15.0 사용), npm

```bash
npm ci
npm run dev            # 터미널에 표시되는 http://localhost:3000
npm run typecheck      # TypeScript 검사
npm run build          # 정적 export → out/
```

브라우저 테스트(Playwright, Chromium):

```bash
PLAYWRIGHT_BROWSERS_PATH=.cache/ms-playwright npx playwright install chromium --only-shell
npm run dev -- --port 3100                         # 별도 터미널
PLAYWRIGHT_BROWSERS_PATH=.cache/ms-playwright npm test
```

기본 검사 주소는 `http://localhost:3100`이며, 다른 주소는 `LANDING_TEST_URL`로 지정합니다.
`/ui-check`(공통 UI 확인 화면)는 개발 서버에서만 제공하므로, 정적 빌드를 대상으로 실행하면 관련 테스트 7건이 skip 처리됩니다.

## 환경 변수

**필요 없음.** 일반 실행·빌드·배포에 비밀 값이나 API 키를 쓰지 않습니다.

| 변수 | 용도 | 필수 |
|---|---|---|
| `LANDING_TEST_URL` | Playwright 검사 대상 주소 | 아니요(기본 `http://localhost:3100`) |
| `LESSONCONNECT_FIGMA_PREVIEW_HOST` | Figma Make 미리보기 호스트를 개발 서버 `allowedDevOrigins`에 추가. `.figma/make/dev`가 설정 | 아니요(Figma 미리보기 전용) |

## 데이터 구조

저장소 접근은 `lib/bookings/repository.ts`에서만 합니다. 화면은 `useBookings()`·`useBookingDetail()` 훅으로 읽습니다.

- 활성 키: `lessonconnect:bookings:v2`
- 이전 키 `lessonconnect:bookings:v1`: 읽기 전용 마이그레이션 원본입니다. v2가 없을 때 검증한 뒤 v2로 복사하고, v1 원본은 지우지 않습니다.

```ts
// BookingStoreV2 (LocalStorage 값 하나)
{
  schemaVersion: 2,
  revision: number,          // 성공한 변경마다 +1. 다른 탭에서 바뀐 값을 덮어쓰지 않도록 비교(CONFLICT)
  initializedAt: string,     // ISO UTC
  seedVersion: 1,
  bookings: LessonBooking[],
}

// LessonBooking
{
  id: string,                // crypto.randomUUID()
  offerId, instructorId, spaceId, catalogVersion: string,
  snapshot: {                // 예약 시점의 표시 정보(카탈로그가 바뀌어도 기록 유지)
    instructorName, instrumentId, instrumentLabel, genres[], studioName, roomName,
    equipmentLabels[], examplePriceKRW, currency: 'KRW', durationMinutes: 60,
  },
  date: 'YYYY-MM-DD', startTime: 'HH:mm', timeZone: 'Asia/Seoul',
  memo: string,
  status: 'scheduled' | 'cancelled',   // 진행 중·종료는 현재 시각에서 계산
  source: 'user' | 'seed',
  createdAt, updatedAt: string, cancelledAt: string | null,
  referenceImage: null | {             // 선택 사항, 예약당 1장
    fileName, originalMimeType, originalSizeBytes,
    mimeType: 'image/webp', sizeBytes, width, height,
    dataUrl: 'data:image/webp;base64,...',
  },
}
```

- 카탈로그(`lib/bookings/catalog.ts`)는 읽기 전용 가상 데이터입니다. 강사 10명(기타·보컬·드럼·피아노·베이스·바이올린·재즈 피아노·우쿨렐레·일렉 기타·미디 작곡)이 각각 60분 레슨 상품 하나를 갖고, 동탄·강남·홍대·판교 스튜디오의 방 9곳 중 허용된 곳에서 예약합니다. 기존 v1 ID는 그대로 유지해 저장된 예약과 호환됩니다.
- 키가 없을 때만 예시 예약 1건(7일 뒤 19:00)을 넣습니다. 사용자가 모두 삭제해 `[]`가 되면 다시 넣지 않습니다.
- 모든 레슨 시각은 기기 시간대와 상관없이 Asia/Seoul 기준으로 해석합니다.
- 참고 이미지: JPEG/PNG/WebP 원본(파일 서명 확인)만 받고, 원본은 2 MiB 이하여야 합니다. 브라우저에서 긴 변 최대 1280px의 WebP로 변환하며, 변환 결과는 500 KiB 이하여야 합니다.

## LocalStorage 제약

- **브라우저 프로필과 origin(프로토콜·호스트·포트)별로 저장됩니다.** 다른 기기, 다른 브라우저, 다른 배포 주소(예: preview URL과 production URL)와는 공유되지 않습니다.
- 브라우저 데이터를 지우거나 비공개 창을 닫으면 사라질 수 있습니다. 서버 백업은 없습니다.
- 브라우저 저장 용량(보통 origin당 약 5 MiB)이 이미지 Data URL까지 포함한 전체 한도입니다. 한도를 넘으면 저장을 거절하고, 기존 데이터와 작성 중인 내용은 그대로 둡니다.
- 로그인과 사용자별 보호가 없어 같은 브라우저를 쓰는 사람은 모두 같은 예약을 봅니다.
- 손상된 JSON이나 지원하지 않는 스키마 버전이 저장돼 있으면 자동으로 지우거나 다시 시드하지 않고 오류 화면을 보여줍니다.
- 목록 검색 조건은 URL에, 목록 스크롤 위치는 sessionStorage에 둡니다.

원래 과제의 Supabase DB·Storage·Auth·RLS와 Server Actions는 LocalStorage, Data URL, 클라이언트 저장소 함수로 대체했습니다. 서버 데이터 처리 요건을 충족한 구현이 아닙니다.

## QA 결과

**2026-12-15 예약 흐름(Figma 09~12) 추가(Claude 실행)**: `npm run typecheck`·`npm run build` 통과(`/book/schedule`·`/book/space`·`/book/confirm`·`/book/complete` 포함 19개 정적 생성). Playwright(개발 서버 `localhost:3000`, Chromium) 전체 실행 **171 통과·1 실패**(`find-flow` 1180×820). 실패한 파일을 3회 반복하면 24/24 통과해 재현되지 않았습니다. 신규 `tests/book-flow.spec.ts` 8건 통과. 정적 빌드 `out/` 서빙 테스트는 실행하지 않았습니다.

**2026-12-14 랜딩 제거 후(Claude 실행)**: 서비스 소개 랜딩과 `/home` 경로를 없애고 앱 홈을 `/`로 옮겼습니다. `npm run typecheck`·`npm run build` 통과(`/`, `/bookings`, `/bookings/new`, `/bookings/detail`, `/bookings/edit`, `/_not-found` 정적 생성). 랜딩 전용 CSS·이미지·`lucide-react` 의존성도 정리했습니다. Playwright(개발 서버 `localhost:3000`, Chromium) **152/152 통과**. 정적 빌드 `out/` 서빙 테스트는 다시 실행하지 않았습니다.

아래는 2026-11-13 기록입니다(랜딩·`/home`이 있던 시점).

| 검사 | 결과 |
|---|---|
| `npm run typecheck` | 통과 |
| `npm run build` | 통과. `/`, `/home`, `/bookings`, `/bookings/new`, `/bookings/detail`, `/bookings/edit`, `/_not-found` 정적 생성 |
| Playwright, 개발 서버(`localhost:3100`) | **160/160 통과**(기존 142 + 10단계 통합 14 + 랜딩 입구 4) |
| Playwright, 정적 빌드 `out/` 로컬 서빙(`.html` 확장자 없는 주소를 해당 파일로 연결) | **149 통과, 7 skip**(개발 전용 `/ui-check`). 랜딩 입구 추가 전 기준이며, 추가 후에는 정적 서빙 테스트를 다시 실행하지 않음 |
| lint | **실행하지 않음.** 프로젝트에 lint 스크립트와 ESLint 설정이 없습니다 |

자동 검사로 확인한 범위:
- 목록·상세·생성·수정·취소·삭제 흐름, 검색·필터·정렬·페이지, 목록 조건을 유지한 복귀
- 이미지 선택·교체·제거·되돌리기, 형식·용량·디코딩 오류, 저장 공간 초과(생성·수정), v1→v2 마이그레이션
- 새로고침, 직접 URL 접속(`/home`, 상세·수정 `?id=`), 0건, 없는 ID, 손상된 저장소, 다른 탭 변경
- 홈 다가오는 레슨: 다음 예정 1건 선택(취소·진행 중·종료 제외), 0건, 오류와 다시 시도
- 강사 진입: 상품만 사전 선택, 잘못된 `offerId`는 다른 상품으로 바꾸지 않고 오류 안내, 진입 경로별 뒤로가기
- 가로 넘침(랜딩은 320/390/768/1440, 앱 화면은 320/390), 이미지 대체 텍스트, Dialog 포커스 가두기·Escape·포커스 복귀, 키보드 Tab/Enter, 콘솔 오류 없음

**실행하지 않은 검증**(통과로 보지 않음):
- 실제 모바일 Safari/Chrome 실기기(회전, 모바일 키보드, WebP 인코딩, EXIF 방향)
- 스크린 리더 실제 낭독 순서
- Vercel 등 실제 배포 URL에서의 확인(배포하지 않음)
- 여러 브라우저 엔진(Firefox·WebKit). 자동 검사는 Chromium만 사용합니다

## 알려진 제한

- Figma 앱 홈의 AI 매칭률, 별점·후기 수, 강사 검증 배지, 추천 순위는 근거 데이터가 없어 구현하지 않았습니다. 홈에는 예약할 수 있는 가상 강사 10명을 카탈로그 순서대로 표시합니다.
- Figma의 음악 취향 1~5/5 단계, AI 추천 결과, 강사 상세 화면은 아직 실제 라우트가 없습니다.
- 강사 진입 생성의 뒤로가기는 Figma(강사 상세)와 달리 앱 홈(`/`)으로 갑니다. 강사 상세 화면이 없기 때문입니다.
- 같은 시간대 중복 검사는 이 브라우저에 저장된 예약끼리만 합니다. 실제 강사·공간 일정과 비교하지 않습니다.
- 승인된 Figma의 서비스 소개 랜딩(Desktop·Mobile) 시안은 사용자 요청으로 구현에서 제거했습니다(2026-12-14).

## 배포

`next.config.ts`가 `output: 'export'`라서 `npm run build` 결과인 `out/`을 그대로 정적 호스팅에 올리면 됩니다. 서버 런타임과 환경 변수는 필요 없습니다.

- **Figma Make**: `.figma/make/deploy`(production), `.figma/make/deploy-preview`가 build 후 `figma make deploy --build-dir out`을 실행합니다. 사용자 승인 전에는 실행하지 않습니다.
- **Vercel**: 저장소에 `vercel.json`과 `.vercel` 연결 정보가 없습니다. 연결한다면 Framework Preset은 Next.js, Build Command는 `npm run build`, Install Command는 `npm ci`, Node.js 24, 환경 변수는 없음으로 설정하면 됩니다. 배포 후 직접 URL 새로고침(`/`, `/bookings/detail?id=…`)과 이미지를 포함한 CRUD를 배포 주소에서 다시 확인해야 합니다. preview와 production은 origin이 달라 예약 데이터가 따로 저장됩니다.
- GitHub 원격 `origin`은 `https://github.com/jyh9182/sprint-mission6.git`이며 기본 브랜치는 `main`입니다. 이전 저장소(`sprint-mission5`)는 `mission5` 원격으로 연결만 남아 있고, 9단계까지만 들어 있습니다.

## 프로젝트 구조

```
app/                 라우트(page.tsx), 전역 스타일·디자인 토큰(globals.css)
components/ui/       공통 UI(Button, Field, InlineAlert, ConfirmDialog, PageHeader, StatusBadge)
components/app/      앱 홈, 하단 내비게이션
components/bookings/ 예약 목록·상세·생성·수정 화면, 공통 BookingForm, 이미지 필드
lib/bookings/        타입, 카탈로그, 저장소, 검증, 경로, 목록 탐색, 시간(서울) 계산
tests/               Playwright 테스트
design/              디자인 시안·명세·진행 기록(Codex 담당, 읽기 전용)
```
