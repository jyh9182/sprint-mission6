'use client';

import * as React from 'react';
import { isValidLocalDate, isValidLocalTime } from '@/lib/bookings/time';

// 강사 상세 → 예약 흐름(Figma 09~11)에서 고른 일정·공간. 저장된 예약과 섞지 않도록 sessionStorage의
// 별도 키에 두고(탭을 닫으면 사라진다), `예약하기`를 눌렀을 때만 LocalStorage 예약 저장소에 쓴다.
// 다른 강사 상품으로 들어오면 이전 선택을 쓰지 않는다.

export const BOOK_DRAFT_KEY = 'lessonconnect:book:v1';

export interface BookDraft {
  offerId: string;
  date: string;
  startTime: string;
  spaceId: string;
}

const EMPTY = { date: '', startTime: '', spaceId: '' };

export function sanitizeDraft(raw: unknown): BookDraft | null {
  if (!raw || typeof raw !== 'object') return null;
  const v = raw as Record<string, unknown>;
  if (typeof v.offerId !== 'string' || !v.offerId) return null;
  return {
    offerId: v.offerId,
    date: isValidLocalDate(v.date) ? v.date : '',
    startTime: isValidLocalTime(v.startTime) ? v.startTime : '',
    spaceId: typeof v.spaceId === 'string' ? v.spaceId : '',
  };
}

const EVENT = 'lessonconnect:book-change';
let cache: { raw: string | null; value: BookDraft | null } | null = null;

function read(): string | null {
  try { return window.sessionStorage.getItem(BOOK_DRAFT_KEY); } catch { return null; }
}

function snapshot(): BookDraft | null {
  const raw = read();
  if (cache && cache.raw === raw) return cache.value;
  let value: BookDraft | null = null;
  try { value = raw ? sanitizeDraft(JSON.parse(raw)) : null; } catch { value = null; }
  cache = { raw, value };
  return value;
}

function subscribe(onChange: () => void) {
  window.addEventListener(EVENT, onChange);
  window.addEventListener('storage', onChange);
  return () => {
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener('storage', onChange);
  };
}

const serverSnapshot = () => null;
const ready = { subscribe: () => () => {}, client: () => true, server: () => false };

function write(next: BookDraft | null) {
  try {
    if (next) window.sessionStorage.setItem(BOOK_DRAFT_KEY, JSON.stringify(next));
    else window.sessionStorage.removeItem(BOOK_DRAFT_KEY);
  } catch { /* 저장 실패 시 다음 단계에서 선택이 비어 있으면 다시 고르게 한다 */ }
  window.dispatchEvent(new Event(EVENT));
}

/** 예약 저장이 끝나면 완료 화면에서 부른다. */
export function clearBookDraft() {
  write(null);
}

/** 서버 HTML·첫 렌더에서는 `ready: false`라 다음 버튼은 저장값을 읽은 뒤에만 활성화된다. */
export function useBookDraft(offerId: string) {
  const stored = React.useSyncExternalStore(subscribe, snapshot, serverSnapshot);
  const isReady = React.useSyncExternalStore(ready.subscribe, ready.client, ready.server);
  const draft: BookDraft = stored && stored.offerId === offerId ? stored : { offerId, ...EMPTY };
  const update = React.useCallback((patch: Partial<Omit<BookDraft, 'offerId'>>) => {
    const current = snapshot();
    const base = current && current.offerId === offerId ? current : { offerId, ...EMPTY };
    write({ ...base, ...patch, offerId });
  }, [offerId]);
  const clear = React.useCallback(() => write(null), []);
  return { draft, ready: isReady, update, clear };
}
