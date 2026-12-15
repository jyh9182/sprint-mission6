import { test, expect, type Page } from '@playwright/test';
import { randomUUID } from 'node:crypto';

// 10단계 통합(design/handoff.md §3, design/qa-checklist.md A·B·D·F).
// 앱 홈 `/`의 다가오는 레슨(실제 v2 데이터) · 강사 카드 → `/bookings/new?offerId=` 사전 선택 진입 ·
// 잘못된 offerId · 진입 문맥별 뒤로가기 · 생성 용량 초과 문구(선택 이미지 있음) · 390/320 레이아웃·키보드를 검사한다.
const base = process.env.LANDING_TEST_URL || 'http://localhost:3100';
const KEY = 'lessonconnect:bookings:v2';
const HOUR = 3600e3;
const DAY = 24 * HOUR;
const OFFER = 'offer-kim-guitar-60';
const url = (path: string) => new URL(path, base).toString();
const seoulDate = (ms: number) => new Date(ms + 9 * HOUR).toISOString().slice(0, 10);
const seoulHHMM = (ms: number) => new Date(ms + 9 * HOUR).toISOString().slice(11, 16);

function booking(over: Partial<{ date: string; startTime: string; status: 'scheduled' | 'cancelled'; roomName: string; createdAt: string }> = {}) {
  const created = over.createdAt ?? new Date(Date.now() - 3 * DAY).toISOString();
  const cancelled = over.status === 'cancelled';
  return {
    id: randomUUID(), offerId: OFFER, instructorId: 'instructor-kim-minjun', spaceId: 'space-dongtan-a', catalogVersion: '1',
    snapshot: { instructorName: '김민준', instrumentId: 'guitar', instrumentLabel: '기타', genres: ['rock', 'blues'], studioName: '동탄 스튜디오', roomName: over.roomName ?? 'A 레슨실', equipmentLabels: ['기타', '앰프'], examplePriceKRW: 50000, currency: 'KRW', durationMinutes: 60 },
    date: over.date ?? seoulDate(Date.now() + 7 * DAY), startTime: over.startTime ?? '19:00', timeZone: 'Asia/Seoul', memo: '',
    status: over.status ?? 'scheduled', source: 'user', createdAt: created, updatedAt: created, cancelledAt: cancelled ? created : null, referenceImage: null,
  };
}
const storeOf = (bookings: object[]) =>
  JSON.stringify({ schemaVersion: 2, revision: 4, initializedAt: new Date(Date.now() - 5 * DAY).toISOString(), seedVersion: 1, bookings });

function watchErrors(page: Page) {
  const failures: string[] = [];
  page.on('pageerror', (e) => failures.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') failures.push(m.text()); });
  return failures;
}

async function seed(page: Page, raw: string | null, width = 390, height = 844) {
  await page.setViewportSize({ width, height });
  await page.goto(base);
  await page.evaluate(([key, value]) => { localStorage.clear(); sessionStorage.clear(); if (value !== null) localStorage.setItem(key, value); }, [KEY, raw] as const);
}

async function openHome(page: Page, raw: string | null, width = 390, height = 844) {
  await seed(page, raw, width, height);
  await page.goto(url('/'));
  await page.evaluate(() => document.fonts.ready);
  await expect(page.locator('.lc-home')).not.toHaveAttribute('aria-busy', 'true');
}

const upcoming = (page: Page) => page.getByRole('region', { name: '다가오는 레슨' });
const field = (page: Page, label: string) => page.getByLabel(label, { exact: true });
const ack = (page: Page) => page.getByLabel('예약 내용과 이용 안내를 확인했어요.');
const rawStore = (page: Page) => page.evaluate((key) => localStorage.getItem(key), KEY);

async function expectNoHorizontalOverflow(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
}

test('홈: 저장소가 없으면 시드 1건을 다가오는 레슨으로 표시하고 카드는 목록으로 이동', async ({ page }) => {
  const failures = watchErrors(page);
  await openHome(page, null);
  const region = upcoming(page);
  const seedDate = seoulDate(Date.now() + 7 * DAY);
  const [, m, d] = seedDate.split('-').map(Number);
  const card = region.getByRole('link', { name: /다가오는 레슨: 김민준 선생님/ });
  await expect(card).toContainText(`${m}월 ${d}일`);
  await expect(card).toContainText('19:00–20:00');
  await expect(card).toContainText('동탄 스튜디오 · A 레슨실');
  await expect(card).toHaveAttribute('href', '/bookings');
  // Figma 고정 예시(3월 15일 등)를 쓰지 않는다
  await expect(page.getByText('3월 15일')).toHaveCount(0);
  expect(JSON.parse((await rawStore(page))!).bookings).toHaveLength(1);
  await card.click();
  await expect(page).toHaveURL(url('/bookings'));
  expect(failures).toEqual([]);
});

test('홈: 예정 중 가장 이른 1건만 표시하고 취소·진행 중·종료는 제외', async ({ page }) => {
  const now = Date.now();
  const inProgressStart = now - 20 * 60e3; // 시작 20분 경과 = 진행 중
  const bookings = [
    booking({ date: seoulDate(now + 9 * DAY), roomName: 'C 레슨실' }),
    booking({ date: seoulDate(now + 2 * DAY), status: 'cancelled', roomName: '취소된 방' }),
    booking({ date: seoulDate(now - 2 * DAY), roomName: '종료된 방' }),
    booking({ date: seoulDate(inProgressStart), startTime: seoulHHMM(inProgressStart - (inProgressStart % 60e3)), roomName: '진행 중 방' }),
    booking({ date: seoulDate(now + 4 * DAY), roomName: 'B 레슨실' }),
  ];
  await openHome(page, storeOf(bookings));
  const card = upcoming(page).getByRole('link', { name: /다가오는 레슨/ });
  await expect(card).toContainText('B 레슨실');
  await expect(card).toContainText('예정 레슨 1건 더');
  for (const room of ['취소된 방', '종료된 방', '진행 중 방', 'C 레슨실']) await expect(upcoming(page).getByText(room)).toHaveCount(0);
});

test('홈: 0건은 빈 상태와 목록 링크, 새로고침해도 재시드하지 않음', async ({ page }) => {
  await openHome(page, storeOf([]));
  await expect(upcoming(page).getByText('예정된 레슨이 없어요')).toBeVisible();
  await expect(upcoming(page).getByRole('link', { name: '예약 목록 보기' })).toHaveAttribute('href', '/bookings');
  await page.reload();
  await expect(upcoming(page).getByText('예정된 레슨이 없어요')).toBeVisible();
  expect(JSON.parse((await rawStore(page))!).bookings).toEqual([]);
});

test('홈: 손상된 저장소는 오류·다시 시도, 원본을 바꾸지 않음', async ({ page }) => {
  const failures = watchErrors(page);
  await openHome(page, '{not json');
  await expect(upcoming(page).getByRole('alert')).toContainText('예약 현황을 불러오지 못했어요');
  await expect(upcoming(page).getByText('예정된 레슨이 없어요')).toHaveCount(0);
  await upcoming(page).getByRole('button', { name: '다시 시도' }).click();
  await expect(upcoming(page).getByRole('alert')).toBeVisible();
  expect(await rawStore(page)).toBe('{not json');
  expect(failures).toEqual([]);
});

test('홈: 다른 탭에서 예약을 취소하면 다가오는 레슨이 갱신됨', async ({ page, context }) => {
  const b = booking({ date: seoulDate(Date.now() + 3 * DAY) });
  await openHome(page, storeOf([b]));
  await expect(upcoming(page).getByRole('link', { name: /다가오는 레슨/ })).toBeVisible();
  const other = await context.newPage();
  await other.goto(url('/'));
  await other.evaluate(([key, value]) => localStorage.setItem(key, value), [KEY, storeOf([{ ...b, status: 'cancelled', cancelledAt: b.updatedAt }])] as const);
  await expect(upcoming(page).getByText('예정된 레슨이 없어요')).toBeVisible();
  await other.close();
});

const pick = (page: Page, name: string) => page.getByRole('region', { name: '추천 강사' }).getByRole('link', { name: new RegExp(`^${name}`) });

test('홈 구성: 히어로 → 서비스 특징 → 추천 강사 3명(전체보기) → 다가오는 레슨, 매칭률·별점·예시 표기 없음', async ({ page }) => {
  const failures = watchErrors(page);
  await openHome(page, storeOf([booking()]));
  await expect(page.getByRole('heading', { level: 2, name: /나에게 맞는.*음악 선생님을.*찾아보세요/ })).toBeVisible();
  await expect(page.getByRole('img', { name: '햇살이 드는 방 안 의자 옆에 놓인 어쿠스틱 기타' })).toBeVisible();
  await expect(page.getByRole('list', { name: '서비스 특징' }).getByRole('listitem')).toHaveText(['다양한 악기', '맞춤 강사', '전용 레슨공간', '간편한 예약']);
  const picks = page.getByRole('region', { name: '추천 강사' }).locator('.lc-pick');
  await expect(picks.filter({ visible: true })).toHaveCount(3);
  await expect(pick(page, '김민준 선생님')).toContainText('1회 50,000원');
  await expect(page.getByText(/예시|검증된 강사/)).toHaveCount(0);
  await expect(page.getByText(/AI 매칭 9\d%|★/)).toHaveCount(0);
  const order = await page.locator('.lc-home > *').evaluateAll((els) => els.map((el) => el.className.split(' ')[0]));
  expect(order).toEqual(['lc-home-hero', 'lc-home-features', 'lc-home-section', 'lc-home-section', 'lc-list-footnote']);
  await page.getByRole('link', { name: '강사 10명 전체보기' }).click();
  await expect(page).toHaveURL(url('/instructors'));
  await expect(page.getByRole('article', { name: /선생님$/ })).toHaveCount(10);
  await page.goBack();
  await page.getByRole('link', { name: '강사 찾기' }).click();
  await expect(page).toHaveURL(url('/find/instrument'));
  expect(failures).toEqual([]);
});

test('강사 목록: 카드 → 상품 사전 선택 생성 폼, 뒤로가기는 강사 목록', async ({ page }) => {
  const failures = watchErrors(page);
  await seed(page, storeOf([]));
  await page.goto(url('/instructors'));
  const card = page.getByRole('article', { name: '이서연 선생님' });
  await expect(card.getByRole('img', { name: '이서연 선생님 프로필 사진' })).toBeVisible();
  await expect(card).toContainText('60분 · 1회 60,000원');
  await card.getByRole('link', { name: /이 강사와 레슨하기/ }).click();
  await expect(page).toHaveURL(url('/bookings/new?offerId=offer-lee-vocal-60&from=instructors'));
  await expect(field(page, '강사 · 레슨 (필수)')).toHaveValue('offer-lee-vocal-60');
  await page.getByRole('button', { name: '강사 목록으로 돌아가기' }).click();
  await expect(page).toHaveURL(url('/instructors'));
  await expect(page.getByRole('navigation', { name: '앱 메뉴' }).getByRole('link', { name: '찾기' })).toHaveAttribute('aria-current', 'page');
  expect(failures).toEqual([]);
});

test('추천 강사 카드 → 강사 상세 → 예약 일정 선택(1/3), 뒤로가기는 상세 → 홈', async ({ page }) => {
  const failures = watchErrors(page);
  await openHome(page, storeOf([]));
  await pick(page, '김민준 선생님').click();
  await expect(page).toHaveURL(url(`/instructors/detail?offer=${OFFER}&from=home`));
  await expect(page.getByRole('heading', { level: 2, name: '김민준 선생님' })).toBeVisible();
  // 강사 찾기를 하지 않았으면 `잘 맞는 이유`를 만들지 않는다
  await expect(page.getByText('회원님과 잘 맞는 이유')).toHaveCount(0);
  await page.getByRole('link', { name: /이 강사와 레슨하기/ }).click();
  await expect(page).toHaveURL(url(`/book/schedule?offer=${OFFER}&from=home`));
  await expect(page.getByRole('heading', { level: 1, name: '레슨 일정을 선택해주세요' })).toBeVisible();
  await expect(page.getByText('김민준 선생님')).toBeVisible();
  // 날짜·시간을 고르기 전에는 다음 단계로 갈 수 없다
  await expect(page.getByRole('button', { name: '공간 선택' })).toBeDisabled();

  // 예약 흐름 1단계의 뒤로가기는 들어온 강사 상세, 상세에서 홈으로
  await page.getByRole('button', { name: '강사 상세로 돌아가기' }).click();
  await expect(page).toHaveURL(url(`/instructors/detail?offer=${OFFER}&from=home`));
  await page.getByRole('button', { name: '홈으로 돌아가기' }).click();
  await expect(page).toHaveURL(url('/'));
  expect(failures).toEqual([]);
});

test('강사 진입 생성: 입력 후 뒤로가기는 이탈 확인, 저장하면 홈 현황에 반영', async ({ page }) => {
  await seed(page, storeOf([booking({ date: seoulDate(Date.now() + 10 * DAY) })]));
  await page.goto(url(`/bookings/new?offerId=${OFFER}&from=home`));
  await expect(field(page, '강사 · 레슨 (필수)')).toHaveValue(OFFER);
  const date = seoulDate(Date.now() + 2 * DAY);
  await field(page, '날짜 (필수)').fill(date);
  await page.getByRole('button', { name: '홈으로 돌아가기' }).click();
  const dialog = page.getByRole('dialog', { name: '예약 작성을 그만둘까요?' });
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button', { name: '계속 작성' }).click();
  await expect(field(page, '날짜 (필수)')).toHaveValue(date);

  await field(page, '시작 시간 (필수)').selectOption('20:00');
  await field(page, '레슨 공간 (필수)').selectOption('space-dongtan-b');
  await ack(page).check();
  await page.locator('.lc-detail-footer').getByRole('button', { name: '예약하기' }).click();
  await expect(page).toHaveURL(/\/bookings\/detail\?id=[0-9a-f-]{36}$/);
  await page.goto(url('/'));
  const card = upcoming(page).getByRole('link', { name: /다가오는 레슨/ });
  await expect(card).toContainText('B 레슨실');
  await expect(card).toContainText('20:00–21:00');
  await expect(card).toContainText('예정 레슨 1건 더');
});

for (const [label, query] of [['없는 상품', 'offerId=offer-unknown'], ['빈 값', 'offerId='], ['악의적 문자열', 'offerId=%3Cscript%3E']] as const) {
  test(`잘못된 offerId(${label}): 다른 상품으로 대체하지 않고 선택 오류 안내, 뒤로가기는 목록`, async ({ page }) => {
    const failures = watchErrors(page);
    await seed(page, storeOf([]));
    await page.goto(url(`/bookings/new?${query}`));
    await expect(field(page, '강사 · 레슨 (필수)')).toBeEnabled();
    await expect(field(page, '강사 · 레슨 (필수)')).toHaveValue('');
    await expect(page.locator('.lc-form-alert').getByRole('alert')).toContainText('선택한 강사 레슨을 찾을 수 없어요');
    await field(page, '강사 · 레슨 (필수)').selectOption(OFFER);
    await expect(page.getByText('선택한 강사 레슨을 찾을 수 없어요')).toHaveCount(0);
    await expect(page.getByRole('button', { name: '예약 목록으로 돌아가기' })).toBeVisible();
    expect(failures).toEqual([]);
  });
}

test('목록 진입 생성은 상품을 선택하지 않고 뒤로가기는 목록', async ({ page }) => {
  await seed(page, storeOf([]));
  await page.goto(url('/bookings'));
  await page.getByRole('link', { name: '새 레슨 예약' }).click();
  await expect(page).toHaveURL(url('/bookings/new'));
  await expect(field(page, '강사 · 레슨 (필수)')).toBeEnabled();
  await expect(field(page, '강사 · 레슨 (필수)')).toHaveValue('');
  await page.getByRole('button', { name: '예약 목록으로 돌아가기' }).click();
  await expect(page).toHaveURL(url('/bookings'));
});

test('생성 용량 초과(선택 이미지 있음): 기존 이미지라고 지칭하지 않고 입력·이미지 유지', async ({ page }) => {
  await seed(page, storeOf([]));
  await page.goto(url(`/bookings/new?offerId=${OFFER}&from=home`));
  await expect(field(page, '강사 · 레슨 (필수)')).toHaveValue(OFFER);
  const png = Buffer.from(await page.evaluate(async () => {
    const c = document.createElement('canvas');
    c.width = 320; c.height = 240;
    const x = c.getContext('2d')!;
    x.fillStyle = '#d9a46b'; x.fillRect(0, 0, 320, 240);
    const blob = await new Promise<Blob>((r) => c.toBlob((b) => r(b!), 'image/png'));
    const bytes = new Uint8Array(await blob.arrayBuffer());
    return btoa(String.fromCharCode(...bytes));
  }), 'base64');
  const group = page.getByRole('group', { name: '참고 이미지 (선택)' });
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), group.getByRole('button', { name: '참고 이미지 선택' }).click()]);
  await chooser.setFiles({ name: 'quota.png', mimeType: 'image/png', buffer: png });
  await expect(page.locator('.lc-image-card__thumb')).toBeVisible();
  await field(page, '날짜 (필수)').fill(seoulDate(Date.now() + 5 * DAY));
  await field(page, '시작 시간 (필수)').selectOption('20:00');
  await field(page, '레슨 공간 (필수)').selectOption('space-dongtan-b');
  await ack(page).check();
  const before = await rawStore(page);
  await page.evaluate(() => { Storage.prototype.setItem = function () { throw new DOMException('full', 'QuotaExceededError'); }; });
  await page.locator('.lc-detail-footer').getByRole('button', { name: '예약하기' }).click();
  const alert = page.locator('.lc-alert--error');
  await expect(alert).toContainText('브라우저 저장 공간이 부족해요. 작성한 내용과 선택한 이미지는 유지했어요.');
  await expect(alert).not.toContainText('기존 이미지');
  await expect(page.locator('.lc-image-card__thumb')).toBeVisible();
  await expect(field(page, '강사 · 레슨 (필수)')).toHaveValue(OFFER);
  expect(await rawStore(page)).toBe(before);
});

test('홈 레이아웃·내비·키보드: 390/320 가로 넘침 없음, 홈 탭 현재 위치, Tab으로 CTA 실행', async ({ page }) => {
  const failures = watchErrors(page);
  for (const width of [390, 320]) {
    await openHome(page, storeOf([booking()]), width, 844);
    await expectNoHorizontalOverflow(page);
    const nav = page.getByRole('navigation', { name: '앱 메뉴' });
    await expect(nav).toBeInViewport();
    await expect(nav.getByRole('link', { name: '홈' })).toHaveAttribute('aria-current', 'page');
    await expect(nav.getByRole('link', { name: '예약' })).toHaveAttribute('href', '/bookings');
    await expect(nav.getByRole('link')).toHaveCount(3); // 마이는 준비 중(링크 아님)
    for (const img of await page.locator('.lc-home-hero__image, .lc-pick__photo').filter({ visible: true }).all()) {
      expect(await img.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 0)).toBe(true);
    }
  }
  const cta = pick(page, '김민준 선생님');
  for (let i = 0; i < 12; i += 1) {
    await page.keyboard.press('Tab');
    if (await cta.evaluate((el) => el === document.activeElement)) break;
  }
  await expect(cta).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(url(`/instructors/detail?offer=${OFFER}&from=home`));
  expect(failures).toEqual([]);
});

test('정적 경로 직접 진입·새로고침: 앱 홈 /, 상세·수정 ?id=, 없는 ID', async ({ page }) => {
  const b = booking();
  await seed(page, storeOf([b]));
  await page.goto(url('/'));
  await page.reload();
  await expect(upcoming(page).getByRole('link', { name: /다가오는 레슨: 김민준 선생님/ })).toBeVisible();
  await page.goto(url(`/bookings/detail?id=${b.id}`));
  await page.reload();
  await expect(page.getByRole('heading', { name: '김민준 선생님과의 레슨' })).toBeVisible();
  await page.goto(url(`/bookings/edit?id=${b.id}`));
  await page.reload();
  await expect(field(page, '강사 · 레슨 (필수)')).toHaveValue(OFFER);
  await page.goto(url(`/bookings/detail?id=${randomUUID()}`));
  await expect(page.getByText(/찾을 수 없어요/).first()).toBeVisible();
});

// 태블릿 가로(1180×820, 1024×768): 하단 내비가 왼쪽 사이드바가 되고 카드가 2열 이상으로 놓인다.
for (const [width, height] of [[1180, 820], [1024, 768]] as const) {
  test(`태블릿 가로 ${width}×${height}: 사이드바 내비, 추천 강사 5명 한 줄, 강사·예약 카드 2열, 가로 넘침 없음`, async ({ page }) => {
    const failures = watchErrors(page);
    await openHome(page, storeOf([booking(), booking({ date: seoulDate(Date.now() + 9 * DAY) })]), width, height);
    await expectNoHorizontalOverflow(page);
    const nav = page.getByRole('navigation', { name: '앱 메뉴' });
    const navBox = (await nav.boundingBox())!;
    const main = (await page.locator('.lc-home').boundingBox())!;
    expect(navBox.x).toBe(0);
    expect(navBox.height).toBeGreaterThan(height - 2);
    expect(main.x).toBeGreaterThanOrEqual(navBox.x + navBox.width);
    // 추천 강사는 태블릿 가로에서 5명이 한 줄
    const picks = page.locator('.lc-home-picks > li');
    await expect(picks.filter({ visible: true })).toHaveCount(5);
    const [p1, p5] = [(await picks.nth(0).boundingBox())!, (await picks.nth(4).boundingBox())!];
    expect(Math.abs(p1.y - p5.y)).toBeLessThan(1);

    // 찾기 탭은 강사 찾기 1단계, 강사 목록(전체보기)은 2열
    await nav.getByRole('link', { name: '찾기' }).click();
    await expect(page).toHaveURL(url('/find/instrument'));
    await page.goto(url('/instructors'));
    await expectNoHorizontalOverflow(page);
    const cards = page.locator('.lc-home-instructors > li');
    await expect(cards).toHaveCount(10);
    const [a, b] = [(await cards.nth(0).boundingBox())!, (await cards.nth(1).boundingBox())!];
    expect(Math.abs(a.y - b.y)).toBeLessThan(1);
    expect(b.x).toBeGreaterThan(a.x + a.width);

    await nav.getByRole('link', { name: '예약' }).click();
    await expect(page).toHaveURL(url('/bookings'));
    await expectNoHorizontalOverflow(page);
    const list = page.locator('.lc-booking-list > li');
    await expect(list).toHaveCount(2);
    const [c, d] = [(await list.nth(0).boundingBox())!, (await list.nth(1).boundingBox())!];
    expect(Math.abs(c.y - d.y)).toBeLessThan(1);

    await list.nth(0).getByRole('link').click();
    await expect(page.getByRole('heading', { name: '김민준 선생님과의 레슨' })).toBeVisible();
    await expectNoHorizontalOverflow(page);
    expect(failures).toEqual([]);
  });
}

// 태블릿 가로: 내비가 없던 단계·상세·폼 화면도 왼쪽 메뉴 + 오른쪽 콘텐츠로 통일하고, 단계·상세·폼은 왼쪽 요약 + 오른쪽 본문 2단.
// 스마트폰 세로에서는 이 화면들에 메뉴를 보이지 않는다(기존 Figma 앱 배치 유지).
const FIND_DRAFT = { instrument: 'guitar', genres: ['rock'], goal: 'hobby', level: 'first', region: 'any', days: 'any', budget: 'any' };
const SIDE_SCREENS: { path: (id: string, date: string) => string; tab: string; columns?: [string, string] }[] = [
  { path: () => '/find/instrument', tab: '찾기', columns: ['.lc-find__intro', '.lc-find__main'] },
  { path: () => '/find/taste', tab: '찾기', columns: ['.lc-find__intro', '.lc-find__main'] },
  { path: () => '/find/goal', tab: '찾기', columns: ['.lc-find__intro', '.lc-find__main'] },
  { path: () => '/find/preferences', tab: '찾기', columns: ['.lc-find__intro', '.lc-find__main'] },
  { path: () => `/instructors/detail?offer=${OFFER}&from=home`, tab: '찾기', columns: ['.lc-instructor__profile', '.lc-instructor__main'] },
  { path: () => `/book/schedule?offer=${OFFER}&from=home`, tab: '예약', columns: ['.lc-find__intro', '.lc-find__main'] },
  { path: () => `/book/space?offer=${OFFER}&from=home`, tab: '예약', columns: ['.lc-find__intro', '.lc-find__main'] },
  { path: () => `/book/confirm?offer=${OFFER}&from=home`, tab: '예약', columns: ['.lc-find__summary', '.lc-find__main'] },
  { path: () => '/bookings/new', tab: '예약', columns: ['.lc-form-intro', '.lc-form'] },
  { path: (id) => `/bookings/edit?id=${id}`, tab: '예약', columns: ['.lc-form-intro', '.lc-form'] },
  { path: (id) => `/bookings/detail?id=${id}`, tab: '예약' },
];

async function seedFlows(page: Page, width: number, height: number) {
  const b = booking();
  await seed(page, storeOf([b]), width, height);
  const date = seoulDate(Date.now() + 12 * DAY);
  await page.evaluate(([find, book]) => {
    sessionStorage.setItem('lessonconnect:find:v1', find);
    sessionStorage.setItem('lessonconnect:book:v1', book);
  }, [JSON.stringify(FIND_DRAFT), JSON.stringify({ offerId: OFFER, date, startTime: '20:00', spaceId: 'space-dongtan-a' })] as const);
  return { id: b.id, date };
}

for (const [width, height] of [[1180, 820], [1024, 768]] as const) {
  test(`태블릿 가로 ${width}×${height}: 단계·상세·폼 화면도 왼쪽 메뉴 + 오른쪽 2단 콘텐츠, 가로 넘침 없음`, async ({ page }) => {
    const failures = watchErrors(page);
    const { id, date } = await seedFlows(page, width, height);
    for (const screen of SIDE_SCREENS) {
      const path = screen.path(id, date);
      await page.goto(url(path));
      const nav = page.getByRole('navigation', { name: '앱 메뉴' });
      await expect(nav, path).toHaveCount(1);
      await expect(nav.getByRole('link', { name: screen.tab }), path).toHaveAttribute('aria-current', 'page');
      const navBox = (await nav.boundingBox())!;
      expect(navBox.x, path).toBe(0);
      expect(navBox.height, path).toBeGreaterThan(height - 2);
      const app = (await page.locator('.lc-app').boundingBox())!;
      expect(app.x, path).toBeGreaterThanOrEqual(navBox.width - 1);
      if (screen.columns) {
        const [aside, main] = screen.columns;
        await expect(page.locator(main).first(), path).toBeVisible();
        const [a, m] = [(await page.locator(aside).first().boundingBox())!, (await page.locator(main).first().boundingBox())!];
        expect(m.x, `${path} 오른쪽 열`).toBeGreaterThanOrEqual(a.x + a.width);
      }
      await expectNoHorizontalOverflow(page);
    }
    expect(failures).toEqual([]);
  });
}

test('스마트폰 390×844: 단계·상세·폼 화면에는 메뉴가 보이지 않는다', async ({ page }) => {
  const { id, date } = await seedFlows(page, 390, 844);
  for (const screen of SIDE_SCREENS) {
    const path = screen.path(id, date);
    await page.goto(url(path));
    await expect(page.locator('.lc-app')).toBeVisible();
    await expect(page.getByRole('navigation', { name: '앱 메뉴' }), path).toHaveCount(0);
  }
});
