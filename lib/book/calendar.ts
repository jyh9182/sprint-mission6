import { addDays, isValidLocalDate } from '@/lib/bookings/time';
import type { LocalDate } from '@/lib/bookings/types';

// 예약 일정 달력(Figma 09 Calendar). 서울 달력 날짜 문자열(YYYY-MM-DD)만 다루고 장치 시간대를 쓰지 않는다.

/** 오늘이 속한 달부터 앞으로 볼 수 있는 달 수(이번 달 포함). */
export const CALENDAR_MONTHS = 3;

export type YearMonth = `${number}-${string}`; // YYYY-MM

export function monthOf(date: LocalDate): YearMonth {
  return date.slice(0, 7) as YearMonth;
}

export function addMonths(month: YearMonth, n: number): YearMonth {
  const [y, m] = month.split('-').map(Number);
  const total = y * 12 + (m - 1) + n;
  return `${Math.floor(total / 12)}-${String((total % 12) + 1).padStart(2, '0')}` as YearMonth;
}

/** `2026-09` → `2026년 9월`. */
export function formatMonth(month: YearMonth): string {
  const [y, m] = month.split('-').map(Number);
  return `${y}년 ${m}월`;
}

/** 주 단위(일~토) 칸. 다른 달 칸은 null. */
export function monthWeeks(month: YearMonth): (LocalDate | null)[][] {
  const first = `${month}-01`;
  const weekday = new Date(`${first}T00:00:00Z`).getUTCDay();
  const cells: (LocalDate | null)[] = Array.from({ length: weekday }, () => null);
  for (let d = first; monthOf(d) === month; d = addDays(d, 1)) cells.push(d);
  while (cells.length % 7) cells.push(null);
  return Array.from({ length: cells.length / 7 }, (_, i) => cells.slice(i * 7, i * 7 + 7));
}

/** 마지막으로 볼 수 있는 날짜(이번 달 포함 CALENDAR_MONTHS개월의 말일). */
export function lastSelectableDate(today: LocalDate): LocalDate {
  const nextAfterLast = addMonths(monthOf(today), CALENDAR_MONTHS);
  return addDays(`${nextAfterLast}-01`, -1);
}

export function isInCalendarRange(date: string, today: LocalDate): boolean {
  return isValidLocalDate(date) && date >= today && date <= lastSelectableDate(today);
}

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'] as const;
export const WEEKDAY_LABELS = WEEKDAYS;

/** `2026-09-26` → `9월 26일 (토)`. */
export function formatShortDate(date: LocalDate): string {
  const [, m, d] = date.split('-').map(Number);
  return `${m}월 ${d}일 (${WEEKDAYS[new Date(`${date}T00:00:00Z`).getUTCDay()]})`;
}

/** 스크린 리더용 `2026년 9월 26일 토요일`. */
export function formatSpokenDate(date: LocalDate): string {
  const [y, m, d] = date.split('-').map(Number);
  return `${y}년 ${m}월 ${d}일 ${WEEKDAYS[new Date(`${date}T00:00:00Z`).getUTCDay()]}요일`;
}
