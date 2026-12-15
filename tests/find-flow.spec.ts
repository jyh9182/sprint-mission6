import { test, expect, type Page } from '@playwright/test';

// 강사 찾기 흐름 — Figma 05 악기(1/5) → 02 취향(2/5) → 06 목표·실력(3/5) → 07 조건(4/5) → 08 찾는 중(5/5) → 03 추천 → 04 상세.
// 홈 `강사 찾기`와 하단 내비 `찾기`가 같은 1단계로 들어가고, 선택 전 다음 비활성·최대 3개·뒤로 와도 선택 유지·
// 실제 일치 항목 기반 추천(매칭률·별점 없음)·상세 → 예약 흐름(/book/schedule) 연결·320/390/1180 가로 넘침을 검사한다.
const base = process.env.LANDING_TEST_URL || 'http://localhost:3100';
const url = (path: string) => new URL(path, base).toString();
const FIND_KEY = 'lessonconnect:find:v1';

function watchErrors(page: Page) {
  const failures: string[] = [];
  page.on('console', (m) => { if (m.type() === 'error') failures.push(m.text()); });
  page.on('pageerror', (e) => failures.push(e.message));
  return failures;
}

async function expectNoHorizontalOverflow(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
}

const choose = (page: Page, name: string, value: string) => page.locator(`label:has(input[name="${name}"][value="${value}"])`).click();
const next = (page: Page, name = '다음') => page.locator('.lc-find__footer').getByRole('button', { name });

/** 1~4단계를 고르고 추천 화면까지 간다. 선택: 기타 · Rock/Blues · 취미 · 처음 · 동탄 · 평일 · 5만원 이하 */
async function completeFlow(page: Page) {
  await expect(page).toHaveURL(url('/find/instrument'));
  await choose(page, 'instrument', 'guitar');
  await next(page).click();
  await expect(page).toHaveURL(url('/find/taste'));
  await choose(page, 'genre', 'rock');
  await choose(page, 'genre', 'blues');
  await next(page).click();
  await expect(page).toHaveURL(url('/find/goal'));
  await choose(page, 'goal', 'hobby');
  await choose(page, 'level', 'first');
  await next(page).click();
  await expect(page).toHaveURL(url('/find/preferences'));
  await choose(page, 'region', 'dongtan');
  await choose(page, 'days', 'weekday');
  await choose(page, 'budget', '50000');
  await next(page, '맞춤 강사 찾기').click();
  await expect(page).toHaveURL(url('/find/matching'));
  await expect(page.getByRole('heading', { name: /강사를 찾고 있어요/ })).toBeVisible();
  await expect(page).toHaveURL(url('/find/results'), { timeout: 10_000 });
}

test.beforeEach(async ({ page }) => {
  await page.addInitScript((key) => { if (!sessionStorage.getItem('__find_test')) { sessionStorage.removeItem(key); sessionStorage.setItem('__find_test', '1'); } }, FIND_KEY);
});

test('홈 `강사 찾기`와 내비 `찾기`는 같은 1단계로 들어간다', async ({ page }) => {
  const failures = watchErrors(page);
  await page.goto(url('/'));
  await page.getByRole('link', { name: '강사 찾기' }).click();
  await expect(page).toHaveURL(url('/find/instrument'));
  await expect(page.getByRole('heading', { level: 1, name: /어떤 악기를.*배우고 싶으세요/ })).toBeVisible();
  await expect(page.getByRole('progressbar', { name: '강사 찾기 진행' })).toHaveAttribute('aria-valuenow', '1');

  await page.goto(url('/bookings'));
  await page.getByRole('navigation', { name: '앱 메뉴' }).getByRole('link', { name: '찾기' }).click();
  await expect(page).toHaveURL(url('/find/instrument'));
  await page.getByRole('button', { name: '홈으로 돌아가기' }).click();
  await expect(page).toHaveURL(url('/'));
  expect(failures).toEqual([]);
});

test('단계: 선택 전 다음 비활성, 취향 최대 3개, 뒤로 와도 선택 유지', async ({ page }) => {
  await page.goto(url('/find/instrument'));
  await expect(next(page)).toBeDisabled();
  await choose(page, 'instrument', 'piano');
  await expect(page.locator('input[name=instrument][value=piano]')).toBeChecked();
  await expect(page.locator('.lc-find__selected')).toContainText('피아노');
  await next(page).click();

  await expect(next(page)).toBeDisabled();
  for (const g of ['jazz', 'pop', 'ballad']) await choose(page, 'genre', g);
  await expect(page.getByText('3/3 선택')).toBeVisible();
  await expect(page.locator('input[name=genre][value=rock]')).toBeDisabled();
  await choose(page, 'genre', 'ballad');
  await expect(page.locator('input[name=genre][value=rock]')).toBeEnabled();
  await expect(next(page)).toBeEnabled();

  // 이전으로 갔다 와도 유지(sessionStorage)
  await page.locator('.lc-find__footer').getByRole('link', { name: '이전' }).click();
  await expect(page).toHaveURL(url('/find/instrument'));
  await expect(page.locator('input[name=instrument][value=piano]')).toBeChecked();
  await next(page).click();
  await expect(page.locator('input[name=genre][value=jazz]')).toBeChecked();
  await expect(page.locator('input[name=genre][value=pop]')).toBeChecked();

  await next(page).click();
  await expect(next(page)).toBeDisabled();
  await choose(page, 'goal', 'song');
  await expect(next(page)).toBeDisabled();
  await choose(page, 'level', 'beginner');
  await expect(next(page)).toBeEnabled();
  await next(page).click();
  await expect(next(page, '맞춤 강사 찾기')).toBeDisabled();
  await choose(page, 'region', 'any');
  await choose(page, 'days', 'any');
  await expect(next(page, '맞춤 강사 찾기')).toBeDisabled();
  await choose(page, 'budget', 'any');
  await expect(next(page, '맞춤 강사 찾기')).toBeEnabled();
});

test('추천 → 상세 → 예약: 실제 일치 항목으로 순서·이유를 만들고 매칭률·별점은 없다', async ({ page }) => {
  const failures = watchErrors(page);
  await page.goto(url('/find/instrument'));
  await completeFlow(page);
  await expect(page.getByRole('heading', { name: /회원님에게 잘 맞는.*강사를 찾았어요/ })).toBeVisible();
  const conditions = page.getByRole('region', { name: '선택한 조건' });
  await expect(conditions).toContainText('기타');
  await expect(conditions).toContainText('Rock · Blues');
  const cards = page.locator('.lc-result');
  await expect(cards).toHaveCount(3);
  // 기타·Rock·Blues가 모두 겹치는 김민준 선생님이 첫 번째
  await expect(cards.first()).toContainText('김민준 선생님');
  await expect(cards.first()).toContainText('기타 · 취향 2개 일치');
  await expect(cards.first()).toContainText('Rock·Blues 취향 일치');
  await expect(page.getByText(/AI 매칭|\d+%|★|후기|검증된 강사/)).toHaveCount(0);
  await expect(page.getByRole('navigation', { name: '앱 메뉴' }).getByRole('link', { name: '찾기' })).toHaveAttribute('aria-current', 'page');

  // 가격 낮은 순
  await page.getByLabel('정렬').selectOption('price');
  const prices = await cards.locator('.lc-result__price').allInnerTexts();
  const nums = prices.map((t) => Number(t.replace(/.*1회 ([\d,]+)원.*/, '$1').replace(/,/g, '')));
  expect([...nums].sort((a, b) => a - b)).toEqual(nums);
  await page.getByLabel('정렬').selectOption('match');

  await cards.first().getByRole('link', { name: /자세히 보기/ }).click();
  await expect(page).toHaveURL(url('/instructors/detail?offer=offer-kim-guitar-60&from=results'));
  const reasons = page.getByRole('region', { name: '회원님과 잘 맞는 이유' });
  await expect(reasons.getByRole('listitem')).toContainText(['Rock·Blues 취향 일치', '기타 레슨 전문', '처음 배우는 분 환영', '취미로 즐기기 목표 레슨', '동탄 지역 레슨 가능', '예산 안의 레슨(1회 50,000원)']);
  await expect(page.getByRole('region', { name: '선생님 소개' })).toBeVisible();
  await expect(page.getByRole('region', { name: '레슨 정보' })).toContainText('동탄 스튜디오 · A 레슨실');

  await page.getByRole('link', { name: /이 강사와 레슨하기/ }).click();
  await expect(page).toHaveURL(url('/book/schedule?offer=offer-kim-guitar-60&from=results'));
  await expect(page.getByRole('heading', { level: 1, name: '레슨 일정을 선택해주세요' })).toBeVisible();
  await page.getByRole('button', { name: '강사 상세로 돌아가기' }).click();
  await expect(page).toHaveURL(url('/instructors/detail?offer=offer-kim-guitar-60&from=results'));
  await page.getByRole('button', { name: '추천 강사로 돌아가기' }).click();
  await expect(page).toHaveURL(url('/find/results'));
  await page.getByRole('link', { name: '수정하기 ›' }).click();
  await expect(page).toHaveURL(url('/find/instrument'));
  await expect(page.locator('input[name=instrument][value=guitar]')).toBeChecked();
  expect(failures).toEqual([]);
});

test('강사가 없는 악기(색소폰)는 솔직하게 알리고 비슷한 강사를 보여준다', async ({ page }) => {
  await page.goto(url('/find/instrument'));
  await page.evaluate((key) => sessionStorage.setItem(key, JSON.stringify({ instrument: 'sax', genres: ['jazz'], goal: 'hobby', level: 'first', region: 'any', days: 'any', budget: 'any' })), FIND_KEY);
  await page.goto(url('/find/results'));
  await expect(page.getByRole('note')).toContainText('색소폰 레슨 강사는 아직 없어요');
  await expect(page.locator('.lc-result').first()).toContainText('Jazz 취향 일치');
});

test('선택 없이 결과·찾는 중 화면에 들어오면 처음부터 안내, 없는 강사 상세는 안내', async ({ page }) => {
  await page.goto(url('/find/results'));
  await expect(page.getByRole('heading', { name: '아직 선택한 조건이 없어요' })).toBeVisible();
  await page.goto(url('/find/matching'));
  await expect(page.getByRole('heading', { name: '선택하지 않은 단계가 있어요' })).toBeVisible();
  await page.goto(url('/instructors/detail?offer=nope'));
  await expect(page.getByRole('heading', { name: '강사를 찾을 수 없어요' })).toBeVisible();
});

for (const [width, height] of [[320, 640], [390, 844], [1180, 820]] as const) {
  test(`가로 넘침 없음 ${width}×${height}: 강사 찾기 전 단계·추천·상세`, async ({ page }) => {
    const failures = watchErrors(page);
    await page.setViewportSize({ width, height });
    await page.goto(url('/find/instrument'));
    await expectNoHorizontalOverflow(page);
    await completeFlow(page);
    await expectNoHorizontalOverflow(page);
    if (width >= 1024) {
      const nav = (await page.getByRole('navigation', { name: '앱 메뉴' }).boundingBox())!;
      expect(nav.x).toBe(0);
      const [a, b] = [(await page.locator('.lc-results__list > li').nth(0).boundingBox())!, (await page.locator('.lc-results__list > li').nth(1).boundingBox())!];
      expect(Math.abs(a.y - b.y)).toBeLessThan(1);
    }
    for (const img of await page.locator('.lc-result__photo').all()) {
      expect(await img.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 0)).toBe(true);
    }
    await page.locator('.lc-result').first().getByRole('link', { name: /자세히 보기/ }).click();
    await expect(page.getByRole('heading', { level: 2, name: '김민준 선생님' })).toBeVisible();
    await expectNoHorizontalOverflow(page);
    expect(failures).toEqual([]);
  });
}
