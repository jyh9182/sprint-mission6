import { test, expect, type Page } from '@playwright/test';
import { randomUUID } from 'node:crypto';

// 강사 상세 → 예약 흐름 — Figma 09 일정(1/3) → 10 공간(2/3) → 11 확인(3/3) → 12 완료.
// 선택 전 다음 비활성 · 지난 날짜와 이미 예약한 시간 비활성 · 뒤로 와도 선택 유지 · 확인 체크 전 예약하기 비활성 ·
// 실제 LocalStorage 저장과 완료 화면 · 단계 직접 진입 안내 · 저장 시 시간 겹침 오류 · 320/390/1180 레이아웃을 검사한다.
const base = process.env.LANDING_TEST_URL || 'http://localhost:3100';
const url = (path: string) => new URL(path, base).toString();
const KEY = 'lessonconnect:bookings:v2';
const DRAFT_KEY = 'lessonconnect:book:v1';
const HOUR = 3600e3;
const DAY = 24 * HOUR;
const OFFER = 'offer-kim-guitar-60';
const seoulDate = (ms: number) => new Date(ms + 9 * HOUR).toISOString().slice(0, 10);
const TARGET = seoulDate(Date.now() + 10 * DAY);
const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];

function booking(over: Partial<{ date: string; startTime: string }> = {}) {
  const created = new Date(Date.now() - 3 * DAY).toISOString();
  return {
    id: randomUUID(), offerId: OFFER, instructorId: 'instructor-kim-minjun', spaceId: 'space-dongtan-a', catalogVersion: '1',
    snapshot: { instructorName: '김민준', instrumentId: 'guitar', instrumentLabel: '기타', genres: ['rock', 'blues'], studioName: '동탄 스튜디오', roomName: 'A 레슨실', equipmentLabels: ['기타', '앰프'], examplePriceKRW: 50000, currency: 'KRW', durationMinutes: 60 },
    date: over.date ?? TARGET, startTime: over.startTime ?? '19:00', timeZone: 'Asia/Seoul', memo: '',
    status: 'scheduled', source: 'user', createdAt: created, updatedAt: created, cancelledAt: null, referenceImage: null,
  };
}
const storeOf = (bookings: object[]) =>
  JSON.stringify({ schemaVersion: 2, revision: 3, initializedAt: new Date(Date.now() - 5 * DAY).toISOString(), seedVersion: 1, bookings });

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

async function expectNoHorizontalOverflow(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
}

async function expectImagesLoaded(page: Page) {
  const broken = await page.locator('.lc-app img').evaluateAll((imgs) =>
    (imgs as HTMLImageElement[]).filter((i) => !i.complete || i.naturalWidth === 0).map((i) => i.src));
  expect(broken).toEqual([]);
}

/** 달력에서 서울 날짜를 고른다. 보이는 달에 없으면 `다음 달`로 넘긴다. */
function dayButton(page: Page, date: string) {
  const [y, m, d] = date.split('-').map(Number);
  return page.locator(`.lc-cal__day[aria-label^="${y}년 ${m}월 ${d}일 "]`);
}
async function showMonthOf(page: Page, date: string) {
  await page.locator('.lc-cal__grid').waitFor(); // 저장값을 읽기 전에는 달력이 없다
  for (let i = 0; i < 3 && (await dayButton(page, date).count()) === 0; i++) await page.getByRole('button', { name: '다음 달' }).click();
}
async function pickDate(page: Page, date: string) {
  await showMonthOf(page, date);
  await dayButton(page, date).click();
}
const shortDate = (date: string) => {
  const [, m, d] = date.split('-').map(Number);
  return `${m}월 ${d}일 (${WEEKDAYS[new Date(`${date}T00:00:00Z`).getUTCDay()]})`;
};
const longDate = (date: string) => {
  const [y, m, d] = date.split('-').map(Number);
  return `${y}년 ${m}월 ${d}일 (${WEEKDAYS[new Date(`${date}T00:00:00Z`).getUTCDay()]})`;
};

test('강사 상세 → 일정 → 공간 → 확인 → 저장 → 완료, 실제 LocalStorage에 한 건 추가', async ({ page }) => {
  const failures = watchErrors(page);
  await seed(page, storeOf([]));
  await page.goto(url(`/instructors/detail?offer=${OFFER}&from=home`));
  await page.getByRole('link', { name: /이 강사와 레슨하기/ }).click();

  // 1/3 일정
  await expect(page).toHaveURL(url(`/book/schedule?offer=${OFFER}&from=home`));
  await expect(page.getByRole('progressbar', { name: '예약 진행' })).toHaveAttribute('aria-valuetext', '3단계 중 1단계');
  const nextSpace = page.getByRole('button', { name: '공간 선택' });
  await expect(nextSpace).toBeDisabled();
  await expect(page.getByRole('button', { name: '이전 달' })).toBeDisabled();
  await expect(page.locator('.lc-cal__day[aria-current=date]')).toHaveCount(1);
  const today = seoulDate(Date.now());
  if (Number(today.slice(8)) > 1) await expect(page.locator('.lc-cal__day').filter({ hasText: /^1$/ }).first()).toBeDisabled(); // 지난 날짜
  await expect(page.getByRole('button', { name: '19:00' })).toBeDisabled(); // 날짜 전에는 시간 선택 불가

  await pickDate(page, TARGET);
  await expect(dayButton(page, TARGET)).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: '19:00' }).click();
  await expect(page.getByRole('button', { name: '19:00' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.lc-book-selection')).toHaveText(`${shortDate(TARGET)} · 19:00–20:00`);
  await nextSpace.click();

  // 2/3 공간 — 김민준 상품이 허용한 동탄 A·B·C만
  await expect(page).toHaveURL(url(`/book/space?offer=${OFFER}&from=home`));
  await expect(page.locator('.lc-book-selection')).toHaveText(`${shortDate(TARGET)} · 19:00–20:00`);
  await expect(page.getByRole('radio')).toHaveCount(3);
  await expect(page.getByRole('img', { name: '동탄 스튜디오 레슨실' })).toBeVisible();
  const nextConfirm = page.getByRole('button', { name: '예약 내용 확인' });
  await expect(nextConfirm).toBeDisabled();

  // 이전으로 돌아가도 고른 일정이 남아 있다
  await page.getByRole('link', { name: '이전' }).click();
  await expect(page).toHaveURL(url(`/book/schedule?offer=${OFFER}&from=home`));
  await expect(dayButton(page, TARGET)).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('button', { name: '19:00' })).toHaveAttribute('aria-pressed', 'true');
  await nextSpace.click();

  await page.locator('label.lc-book-room', { hasText: 'B 레슨실' }).click();
  await expect(page.getByRole('radio', { name: /B 레슨실/ })).toBeChecked();
  await nextConfirm.click();

  // 3/3 확인
  await expect(page).toHaveURL(url(`/book/confirm?offer=${OFFER}&from=home`));
  const info = page.getByRole('region', { name: '예약 정보' });
  await expect(info).toContainText(longDate(TARGET));
  await expect(info).toContainText('19:00–20:00 · 60분');
  await expect(info).toContainText('동탄 스튜디오 · B 레슨실');
  await expect(page.getByRole('region', { name: '총 이용 금액' })).toContainText('50,000원');
  await expect(page.getByText('맞춤 추천')).toHaveCount(0); // 강사 찾기를 하지 않았다
  await expect(page.getByText(/예시|프로토타입/)).toHaveCount(0);
  await expect(page.getByRole('link', { name: '날짜·시간 수정' })).toHaveAttribute('href', `/book/schedule?offer=${OFFER}&from=home`);
  await expect(page.getByRole('link', { name: '장소 수정' })).toHaveAttribute('href', `/book/space?offer=${OFFER}&from=home`);
  const reserve = page.getByRole('button', { name: '예약하기' });
  await expect(reserve).toBeDisabled();
  expect(JSON.parse((await page.evaluate((k) => localStorage.getItem(k), KEY))!).bookings).toHaveLength(0); // 확인 전에는 저장하지 않는다
  await page.getByLabel('예약 내용과 이용 안내를 확인했어요.').check();
  await expect(reserve).toBeEnabled();
  await reserve.click();

  // 완료 — 저장된 예약을 ID로 다시 읽는다
  await expect(page).toHaveURL(/\/book\/complete\?id=[0-9a-f-]{36}$/);
  await expect(page.getByRole('heading', { level: 1, name: '레슨 예약이 완료되었어요!' })).toBeVisible();
  const summary = page.getByRole('region', { name: '예약 요약' });
  await expect(summary).toContainText(longDate(TARGET));
  await expect(summary).toContainText('동탄 스튜디오 · B 레슨실');
  await expect(summary).toContainText('이용 금액 50,000원');
  const id = new URL(page.url()).searchParams.get('id');
  const stored = JSON.parse((await page.evaluate((k) => localStorage.getItem(k), KEY))!);
  expect(stored.bookings).toHaveLength(1);
  expect(stored.bookings[0]).toMatchObject({ id, offerId: OFFER, spaceId: 'space-dongtan-b', date: TARGET, startTime: '19:00', memo: '', status: 'scheduled' });
  expect(await page.evaluate((k) => sessionStorage.getItem(k), DRAFT_KEY)).toBeNull(); // 흐름 선택값은 지운다
  await expectImagesLoaded(page);

  await page.getByRole('link', { name: '예약 내역 보기' }).click();
  await expect(page).toHaveURL(url(`/bookings/detail?id=${id}`));
  expect(failures).toEqual([]);
});

test('이 브라우저에 이미 예약한 시간은 고를 수 없다', async ({ page }) => {
  await seed(page, storeOf([booking({ date: TARGET, startTime: '19:00' })]));
  await page.goto(url(`/book/schedule?offer=${OFFER}&from=home`));
  await pickDate(page, TARGET);
  await expect(page.getByRole('button', { name: '19:00, 이미 예약한 시간' })).toBeDisabled();
  await expect(page.getByText('이미 예약한 시간은 고를 수 없어요.')).toBeVisible();
  await expect(page.getByRole('button', { name: '20:00' })).toBeEnabled(); // 맞닿은 시간은 허용
});

test('확인 화면에서 저장 직전 다른 탭에 같은 시간이 예약되면 저장하지 않고 일정 다시 선택을 안내한다', async ({ page }) => {
  const failures = watchErrors(page);
  await seed(page, storeOf([]));
  await page.evaluate(([k, v]) => sessionStorage.setItem(k, v), [DRAFT_KEY, JSON.stringify({ offerId: OFFER, date: TARGET, startTime: '20:00', spaceId: 'space-dongtan-c' })] as const);
  await page.goto(url(`/book/confirm?offer=${OFFER}&from=results`));
  await expect(page.getByRole('region', { name: '예약 정보' })).toContainText('동탄 스튜디오 · C 레슨실');
  await page.evaluate(([k, v]) => localStorage.setItem(k, v), [KEY, storeOf([booking({ date: TARGET, startTime: '20:00' })])] as const);
  await page.getByLabel('예약 내용과 이용 안내를 확인했어요.').check();
  await page.getByRole('button', { name: '예약하기' }).click();
  await expect(page.locator('.lc-alert--error')).toContainText('선택한 시간에 예약할 수 없어요');
  await expect(page).toHaveURL(url(`/book/confirm?offer=${OFFER}&from=results`));
  expect(JSON.parse((await page.evaluate((k) => localStorage.getItem(k), KEY))!).bookings).toHaveLength(1);
  await page.getByRole('link', { name: '일정 다시 선택 ›' }).click();
  await expect(page).toHaveURL(url(`/book/schedule?offer=${OFFER}&from=results`));
  expect(failures).toEqual([]);
});

test('단계 직접 진입: 앞 단계 값이 없거나 상품·예약이 없으면 갈 곳을 안내한다', async ({ page }) => {
  await seed(page, storeOf([]));
  await page.goto(url(`/book/space?offer=${OFFER}&from=home`));
  await expect(page.getByRole('heading', { name: '레슨 일정을 먼저 선택해주세요' })).toBeVisible();
  await expect(page.getByRole('link', { name: '일정 선택하기' })).toHaveAttribute('href', `/book/schedule?offer=${OFFER}&from=home`);

  await page.evaluate(([k, v]) => sessionStorage.setItem(k, v), [DRAFT_KEY, JSON.stringify({ offerId: OFFER, date: TARGET, startTime: '19:00', spaceId: '' })] as const);
  await page.goto(url(`/book/confirm?offer=${OFFER}&from=home`));
  await expect(page.getByRole('heading', { name: '레슨 공간을 먼저 선택해주세요' })).toBeVisible();

  // 다른 강사로 들어오면 이전 강사의 선택을 쓰지 않는다
  await page.goto(url('/book/space?offer=offer-lee-vocal-60&from=home'));
  await expect(page.getByRole('heading', { name: '레슨 일정을 먼저 선택해주세요' })).toBeVisible();

  for (const offer of ['offer-unknown', '']) {
    await page.goto(url(`/book/schedule?offer=${offer}&from=home`));
    await expect(page.getByRole('heading', { name: '예약할 강사를 찾을 수 없어요' })).toBeVisible();
  }
  await page.goto(url(`/book/complete?id=${randomUUID()}`));
  await expect(page.getByRole('heading', { name: '예약을 찾을 수 없어요' })).toBeVisible();
});

test('키보드로 날짜·시간·레슨실을 고를 수 있다', async ({ page }) => {
  await seed(page, storeOf([]));
  await page.goto(url(`/book/schedule?offer=${OFFER}&from=home`));
  await showMonthOf(page, TARGET);
  await dayButton(page, TARGET).focus();
  await page.keyboard.press('Enter');
  await expect(dayButton(page, TARGET)).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: '21:00' }).focus();
  await page.keyboard.press('Space');
  await expect(page.getByRole('button', { name: '21:00' })).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: '공간 선택' }).click();
  await page.getByRole('radio', { name: /A 레슨실/ }).focus();
  await page.keyboard.press('Space');
  await expect(page.getByRole('radio', { name: /A 레슨실/ })).toBeChecked();
  await expect(page.getByRole('button', { name: '예약 내용 확인' })).toBeEnabled();
});

for (const [width, height] of [[320, 640], [390, 844], [1180, 820]] as const) {
  test(`${width}px: 일정·공간·확인 화면 가로 넘침 없음, 사진 로드`, async ({ page }) => {
    const failures = watchErrors(page);
    await seed(page, storeOf([]), width, height);
    await page.evaluate(([k, v]) => sessionStorage.setItem(k, v), [DRAFT_KEY, JSON.stringify({ offerId: 'offer-oh-electric-60', date: TARGET, startTime: '18:00', spaceId: 'space-dongtan-b' })] as const);
    for (const step of ['schedule', 'space', 'confirm']) {
      await page.goto(url(`/book/${step}?offer=offer-oh-electric-60&from=instructors`));
      await expect(page.getByRole('progressbar', { name: '예약 진행' })).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
      await page.waitForLoadState('load');
      await expectNoHorizontalOverflow(page);
      await expectImagesLoaded(page);
    }
    // 스튜디오가 둘인 상품은 스튜디오별로 묶고 레슨실마다 스튜디오 이름을 함께 보여준다
    await page.goto(url('/book/space?offer=offer-oh-electric-60&from=instructors'));
    await expect(page.locator('.lc-book-studio')).toHaveCount(2);
    await expect(page.getByRole('radio')).toHaveCount(3);
    expect(failures).toEqual([]);
  });
}
