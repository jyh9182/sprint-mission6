'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { BottomNav } from '@/components/app/bottom-nav';
import { Button } from '@/components/ui/button';
import { PageHeader } from '@/components/ui/page-header';
import { getBookingCatalog, GENRE_LABELS } from '@/lib/bookings/catalog';
import { formatPrice } from '@/lib/bookings/form';
import { formatGenres, instructorDisplayName } from '@/lib/bookings/format';
import { FIND_HREFS, FIND_START_HREF, INSTRUCTORS_HREF, instructorDetailHref } from '@/lib/bookings/routes';
import { recommend, RECOMMEND_COUNT, type MatchResult } from '@/lib/find/match';
import { DAY_OPTIONS, GOAL_OPTIONS, INSTRUMENT_OPTIONS, REGION_OPTIONS, labelOf } from '@/lib/find/options';
import { isComplete, type FindSelection } from '@/lib/find/state';
import { useFindSelection } from '@/lib/find/use-find-selection';

// 추천 강사 — Figma 03_AI_Recommendation (52:181).
// 선택값과 카탈로그가 실제로 겹치는 항목으로 순서를 정한다. `AI 매칭 %`·별점·후기 수·찜은 근거가 없어 표시하지 않고,
// 대신 일치한 항목(악기·취향 n개)을 배지로, 일치 이유를 `추천 이유`로 보여준다.
type Sort = 'match' | 'price';

export function ResultsScreen() {
  const router = useRouter();
  const { selection, ready } = useFindSelection();
  const [sort, setSort] = React.useState<Sort>('match');
  const catalog = getBookingCatalog();
  const complete = isComplete(selection);
  const all = React.useMemo(() => (complete ? recommend(catalog, selection) : []), [catalog, selection, complete]);
  const top = all.slice(0, RECOMMEND_COUNT);
  const shown = sort === 'price' ? [...top].sort((a, b) => a.offer.examplePriceKRW - b.offer.examplePriceKRW) : top;
  const instrument = INSTRUMENT_OPTIONS.find((o) => o.id === selection.instrument);
  const noInstrumentMatch = complete && instrument && !all.some((r) => r.instrumentMatch);

  return (
    <div className="lc-app lc-app--nav">
      <div className="lc-app__top">
        <PageHeader title="추천 강사" backLabel="조건 선택으로 돌아가기" onBack={() => router.push(FIND_HREFS.preferences)} />
      </div>
      <div className="lc-list-viewport lc-results" aria-busy={!ready || undefined}>
        {!ready ? (
          <div className="lc-list-state" role="status">
            <img className="lc-spinner lc-list-state__spinner" src="/assets/ui/loading.svg" alt="" width={28} height={28} />
            <p className="lc-list-state__title">추천 강사를 불러오는 중이에요</p>
          </div>
        ) : !complete ? (
          <div className="lc-list-state">
            <h2 className="lc-list-state__title">아직 선택한 조건이 없어요</h2>
            <p className="lc-list-state__description">악기와 취향, 조건을 고르면 잘 맞는 강사를 추천해드려요.</p>
            <Button asChild variant="appPrimary" className="lc-list-cta"><Link href={FIND_START_HREF}>강사 찾기 시작하기</Link></Button>
          </div>
        ) : (
          <>
            <section className="lc-results-hero" aria-labelledby="results-hero-title">
              <img className="lc-results-hero__image" src="/assets/hero.png" alt="" width={1402} height={1122} />
              <div className="lc-results-hero__copy">
                <h2 id="results-hero-title" className="lc-results-hero__title">회원님에게 잘 맞는<br />강사를 찾았어요</h2>
                <p className="lc-results-hero__description">선택한 취향과 조건을 비교해<br />잘 맞는 순서대로 보여드려요.</p>
              </div>
            </section>

            <Conditions selection={selection} />

            <section className="lc-home-section" aria-labelledby="results-list-title">
              <div className="lc-home-section__head">
                <h2 id="results-list-title" className="lc-home-section__title">추천 강사 <span className="lc-results__count">{shown.length}</span></h2>
                <label className="lc-results__sort">
                  <span className="sr-only">정렬</span>
                  <select value={sort} onChange={(e) => setSort(e.currentTarget.value as Sort)}>
                    <option value="match">잘 맞는 순</option>
                    <option value="price">가격 낮은 순</option>
                  </select>
                </label>
              </div>
              {noInstrumentMatch ? (
                <p className="lc-results__notice" role="note">{instrument.label} 레슨 강사는 아직 없어요. 취향과 조건이 비슷한 강사를 보여드려요.</p>
              ) : null}
              {shown.length ? (
                <ul className="lc-results__list">
                  {shown.map((r) => <li key={r.offer.id}><ResultCard result={r} /></li>)}
                </ul>
              ) : (
                <p className="lc-home-card__meta">조건에 맞는 강사가 없어요. 조건을 바꿔 다시 찾아보세요.</p>
              )}
              <Link href={INSTRUCTORS_HREF} className="lc-results__all lc-focus-ring">전체 강사 보기 ›</Link>
            </section>
          </>
        )}
      </div>
      <BottomNav current="search" />
    </div>
  );
}

function Conditions({ selection }: { selection: FindSelection }) {
  const chips = [
    { icon: '/assets/ui/feature-instrument.svg', label: labelOf(INSTRUMENT_OPTIONS, selection.instrument) },
    { icon: '/assets/ui/nav-search.svg', label: selection.genres.map((g) => GENRE_LABELS[g]).join(' · ') },
    { icon: '/assets/ui/feature-instructor.svg', label: labelOf(GOAL_OPTIONS, selection.goal) },
    { icon: '/assets/ui/location.svg', label: labelOf(REGION_OPTIONS, selection.region) === '상관없어요' ? '지역 무관' : labelOf(REGION_OPTIONS, selection.region) },
    { icon: '/assets/ui/calendar.svg', label: selection.days === 'any' ? '요일 무관' : `${labelOf(DAY_OPTIONS, selection.days)} 저녁` },
  ].filter((c) => c.label);
  return (
    <section className="lc-conditions" aria-labelledby="conditions-title">
      <div className="lc-conditions__head">
        <h2 id="conditions-title" className="lc-conditions__title">선택한 조건</h2>
        <Link href={FIND_START_HREF} className="lc-home-section__more lc-focus-ring">수정하기 ›</Link>
      </div>
      <ul className="lc-conditions__chips">
        {chips.map((c) => <li key={c.label}><img src={c.icon} alt="" width={14} height={14} />{c.label}</li>)}
      </ul>
    </section>
  );
}

function ResultCard({ result }: { result: MatchResult }) {
  const { offer, instructor, badge, reasons } = result;
  const name = instructorDisplayName(instructor.name);
  const id = `result-${offer.id}`;
  return (
    <article className="lc-result" aria-labelledby={id}>
      <img className="lc-result__photo" src={instructor.photoSrc} alt={`${name} 프로필 사진`} width={120} height={140} />
      <div className="lc-result__body">
        <div className="lc-result__top">
          <h3 id={id} className="lc-result__name">{name}</h3>
          <span className="lc-home-badge">{badge}</span>
        </div>
        <p className="lc-result__meta">{offer.instrumentLabel} · {formatGenres(offer.genres)}</p>
        <p className="lc-result__price">{offer.durationMinutes}분 · 1회 {formatPrice(offer.examplePriceKRW)}</p>
        {reasons.length ? (
          <div className="lc-result__reason">
            <img src="/assets/ui/sparkle.svg" alt="" width={16} height={16} />
            <p><strong>추천 이유</strong>{reasons.slice(0, 3).join(' · ')}</p>
          </div>
        ) : null}
        <div className="lc-result__foot">
          <ul className="lc-result__tags">{instructor.styleTags.map((t) => <li key={t}>{t}</li>)}</ul>
          <Button asChild variant="appPrimary" className="lc-result__more">
            <Link href={instructorDetailHref(offer.id, 'results')}>자세히 보기<span className="sr-only"> ({name})</span><img src="/assets/ui/arrow-right.svg" alt="" width={16} height={16} /></Link>
          </Button>
        </div>
      </div>
    </article>
  );
}
