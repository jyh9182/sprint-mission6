'use client';

import * as React from 'react';
import { EMPTY_SELECTION, FIND_STORAGE_KEY, readSelection, sanitizeSelection, type FindSelection } from './state';

// 강사 찾기 선택값을 sessionStorage와 동기화한다. 서버 HTML과 첫 렌더에서는 `ready: false`라
// 선택지는 보이지만 다음 버튼은 저장값을 읽은 뒤에만 활성화된다(재사용 Button과 같은 원칙).
const EVENT = 'lessonconnect:find-change';
let cache: { raw: string | null; value: FindSelection } | null = null;

function subscribe(onChange: () => void) {
  window.addEventListener(EVENT, onChange);
  window.addEventListener('storage', onChange);
  return () => {
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener('storage', onChange);
  };
}

function snapshot(): FindSelection {
  let raw: string | null = null;
  try { raw = window.sessionStorage.getItem(FIND_STORAGE_KEY); } catch { raw = null; }
  if (cache && cache.raw === raw) return cache.value;
  const value = readSelection({ getItem: () => raw });
  cache = { raw, value };
  return value;
}

const serverSnapshot = () => EMPTY_SELECTION;
const ready = { subscribe: () => () => {}, client: () => true, server: () => false };

export function useFindSelection() {
  const selection = React.useSyncExternalStore(subscribe, snapshot, serverSnapshot);
  const isReady = React.useSyncExternalStore(ready.subscribe, ready.client, ready.server);
  const update = React.useCallback((patch: Partial<FindSelection>) => {
    const next = sanitizeSelection({ ...snapshot(), ...patch });
    try { window.sessionStorage.setItem(FIND_STORAGE_KEY, JSON.stringify(next)); } catch { /* 저장 실패 시 이번 화면에서만 유지되지 않는다 */ }
    window.dispatchEvent(new Event(EVENT));
  }, []);
  return { selection, ready: isReady, update };
}
