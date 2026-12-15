'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { FindHeader, FindHint } from '@/components/find/find-ui';
import { FIND_HREFS, FIND_START_HREF } from '@/lib/bookings/routes';
import { GENRE_LABELS } from '@/lib/bookings/catalog';
import { INSTRUMENT_OPTIONS, REGION_OPTIONS, labelOf } from '@/lib/find/options';
import { isComplete } from '@/lib/find/state';
import { useFindSelection } from '@/lib/find/use-find-selection';

// 5/5 맞춤 강사 찾는 중 — Figma 08_AI_Matching_Loading (145:687).
// 확인 단계를 차례로 표시한 뒤 추천 결과로 replace 이동한다(뒤로가기로 이 화면에 다시 오지 않는다).
// 실제 계산은 즉시 끝나며, 단계 표시는 선택 내용을 한 번 더 보여주는 전환 화면이다.
const STEPS = ['음악 취향 확인', '레슨 목표·실력 확인', '지역·예산 조건 확인', '조건에 맞는 강사 찾기'] as const;
const STEP_MS = 550;

export function MatchingScreen() {
  const router = useRouter();
  const { selection, ready } = useFindSelection();
  const complete = isComplete(selection);
  const [done, setDone] = React.useState(0);

  React.useEffect(() => {
    if (!ready || !complete) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const step = reduce ? 150 : STEP_MS;
    const timers = STEPS.map((_, i) => window.setTimeout(() => setDone(i + 1), step * (i + 1)));
    timers.push(window.setTimeout(() => router.replace(FIND_HREFS.results), step * (STEPS.length + 1)));
    return () => timers.forEach((t) => window.clearTimeout(t));
  }, [ready, complete, router]);

  const chips = [
    labelOf(INSTRUMENT_OPTIONS, selection.instrument),
    selection.genres.map((g) => GENRE_LABELS[g]).join(' · '),
    selection.region && selection.region !== 'any' ? labelOf(REGION_OPTIONS, selection.region) : '',
  ].filter(Boolean);

  return (
    <div className="lc-app lc-find">
      <div className="lc-app__top"><FindHeader step={5} backHref={FIND_HREFS.preferences} backLabel="이전 단계로" /></div>
      <div className="lc-form-viewport lc-matching">
        {ready && !complete ? (
          <div className="lc-list-state">
            <h1 className="lc-list-state__title">선택하지 않은 단계가 있어요</h1>
            <p className="lc-list-state__description">악기부터 다시 선택하면 맞춤 강사를 찾아드려요.</p>
            <Button asChild variant="appPrimary" className="lc-list-cta"><Link href={FIND_START_HREF}>처음부터 선택하기</Link></Button>
          </div>
        ) : (
          <>
            {/* 스마트폰은 display:contents로 기존 세로 순서 그대로, 태블릿 가로는 왼쪽 제목 + 오른쪽 진행 상황 */}
            <div className="lc-matching__intro">
              <p className="lc-matching__eyebrow">당신을 위한 음악의 시작</p>
              <h1 className="lc-matching__title">회원님과 잘 맞는<br />강사를 찾고 있어요</h1>
              <p className="lc-matching__description">음악 취향과 레슨 조건을<br />함께 살펴보고 있어요.</p>
            </div>
            <div className="lc-matching__main">
              <div className="lc-matching__visual" aria-hidden="true">
                <span className="lc-matching__blob lc-matching__blob--peach" />
                <span className="lc-matching__blob lc-matching__blob--mint" />
                <span className="lc-matching__circle"><img src="/assets/ui/music-note.svg" alt="" width={64} height={64} /></span>
              </div>
              <ol className="lc-matching__steps" role="status" aria-live="polite">
                {STEPS.map((label, i) => (
                  <li key={label} data-done={i < done || undefined}>
                    {i < done ? <img src="/assets/ui/check-small.svg" alt="" width={18} height={18} /> : <img className="lc-spinner" src="/assets/ui/loading.svg" alt="" width={18} height={18} />}
                    <span>{label}{i < done ? ' 완료' : ' 중'}</span>
                  </li>
                ))}
              </ol>
              {chips.length ? <ul className="lc-chip-row" aria-label="선택한 조건">{chips.map((c) => <li key={c}>{c}</li>)}</ul> : null}
              <FindHint>내 취향에 맞는 선생님과<br />즐거운 음악 생활을 시작해보세요.</FindHint>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
