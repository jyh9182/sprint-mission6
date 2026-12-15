'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Button, useClientReady } from '@/components/ui/button';
import { PageHeader } from '@/components/ui/page-header';
import { getBookingCatalog } from '@/lib/bookings/catalog';
import { formatPrice, selectableSpaces } from '@/lib/bookings/form';
import { formatGenres, instructorDisplayName } from '@/lib/bookings/format';
import {
  bookStepHref, FIND_HREFS, FIND_START_HREF, HOME_HREF, INSTRUCTORS_HREF, parseInstructorDetail, type InstructorDetailFrom,
} from '@/lib/bookings/routes';
import { matchOffer } from '@/lib/find/match';
import { isComplete } from '@/lib/find/state';
import { useFindSelection } from '@/lib/find/use-find-selection';
import { selectableInstructors } from './instructor-card';

// 강사 상세 — Figma 04_Instructor_Detail (63:305).
// 별점·후기·경력 연수·검증 배지·찜은 근거 데이터가 없어 옮기지 않는다.
// `회원님과 잘 맞는 이유`는 강사 찾기 단계를 모두 고른 경우에만, 실제로 일치한 항목으로 보여준다.
// `이 강사와 레슨하기`는 예약 흐름 1단계(Figma 09 일정 선택)로 간다. 뒤로가기 목적지(`from`)를 이어 준다.

const BACK: Record<InstructorDetailFrom, { href: string; label: string }> = {
  results: { href: FIND_HREFS.results, label: '추천 강사로 돌아가기' },
  instructors: { href: INSTRUCTORS_HREF, label: '강사 목록으로 돌아가기' },
  home: { href: HOME_HREF, label: '홈으로 돌아가기' },
};

export function InstructorDetailFromQuery() {
  const params = useSearchParams();
  const { offerId, from } = parseInstructorDetail(params);
  return <InstructorDetailScreen offerId={offerId} from={from} />;
}

export function InstructorDetailLoading() {
  return (
    <div className="lc-app">
      <div className="lc-app__top"><PageHeader title="강사 상세" /></div>
      <div className="lc-form-viewport" aria-busy="true">
        <div className="lc-list-state" role="status">
          <img className="lc-spinner lc-list-state__spinner" src="/assets/ui/loading.svg" alt="" width={28} height={28} />
          <p className="lc-list-state__title">강사 정보를 불러오는 중이에요</p>
        </div>
      </div>
    </div>
  );
}

export function InstructorDetailScreen({ offerId, from }: { offerId: string | null; from: InstructorDetailFrom }) {
  const router = useRouter();
  const ready = useClientReady();
  const { selection, ready: selectionReady } = useFindSelection();
  const catalog = getBookingCatalog();
  const item = selectableInstructors(catalog).find((i) => i.offer.id === offerId);
  const back = BACK[from];

  const header = (
    <div className="lc-app__top">
      <PageHeader title="강사 상세" backLabel={back.label} onBack={() => router.push(back.href)} />
    </div>
  );

  if (!item) {
    return (
      <div className="lc-app">
        {header}
        <div className="lc-form-viewport">
          <div className="lc-list-state">
            <h2 className="lc-list-state__title">강사를 찾을 수 없어요</h2>
            <p className="lc-list-state__description">지금은 레슨을 열지 않았거나 주소가 잘못됐을 수 있어요.</p>
            <Button asChild variant="appPrimary" className="lc-list-cta"><Link href={INSTRUCTORS_HREF}>전체 강사 보기</Link></Button>
          </div>
        </div>
      </div>
    );
  }

  const { offer, instructor } = item;
  const name = instructorDisplayName(instructor.name);
  const spaces = selectableSpaces(catalog, offer.id);
  const match = selectionReady && isComplete(selection) ? matchOffer(catalog, offer, instructor, selection) : null;
  const action = <>이 강사와 레슨하기<img src="/assets/ui/arrow-right.svg" alt="" width={18} height={18} /></>;

  return (
    <div className="lc-app">
      {header}
      <div className="lc-form-viewport lc-instructor">
        <section className="lc-instructor__profile" aria-labelledby="instructor-name">
          <img className="lc-instructor__photo" src={instructor.photoSrc} alt={`${name} 프로필 사진`} width={192} height={224} />
          <div className="lc-instructor__head">
            <span className="lc-home-badge">{offer.instrumentLabel}</span>
            <h2 id="instructor-name" className="lc-instructor__name">{name}</h2>
            <p className="lc-instructor__genres">{formatGenres(offer.genres)}</p>
            <p className="lc-instructor__intro">“{instructor.intro}”</p>
          </div>
        </section>

        {/* 스마트폰은 display:contents로 기존 세로 순서 그대로, 태블릿 가로는 오른쪽 열 */}
        <div className="lc-instructor__main">
          {match && match.reasons.length ? (
            <section className="lc-instructor__card lc-instructor__card--match" aria-labelledby="instructor-match">
              <h3 id="instructor-match" className="lc-instructor__title"><img src="/assets/ui/sparkle.svg" alt="" width={18} height={18} />회원님과 잘 맞는 이유</h3>
              <ul className="lc-instructor__reasons">
                {match.reasons.map((r) => <li key={r}><img src="/assets/ui/check-small.svg" alt="" width={16} height={16} />{r}</li>)}
              </ul>
            </section>
          ) : null}

          <section className="lc-instructor__card" aria-labelledby="instructor-bio">
            <h3 id="instructor-bio" className="lc-instructor__title">선생님 소개</h3>
            <p className="lc-instructor__bio">{instructor.bio}</p>
            <h4 className="lc-instructor__subtitle">레슨 스타일</h4>
            <ul className="lc-instructor__tags">{instructor.styleTags.map((t) => <li key={t}>{t}</li>)}</ul>
          </section>

          <section className="lc-instructor__card" aria-labelledby="instructor-lesson">
            <h3 id="instructor-lesson" className="lc-instructor__title">레슨 정보</h3>
            <dl className="lc-instructor__info">
              <div><dt><img src="/assets/ui/clock.svg" alt="" width={16} height={16} />레슨 시간</dt><dd>1회 {offer.durationMinutes}분</dd></div>
              <div><dt><img src="/assets/ui/wallet.svg" alt="" width={16} height={16} />레슨 비용</dt><dd>1회 {formatPrice(offer.examplePriceKRW)}</dd></div>
            </dl>
            <h4 className="lc-instructor__subtitle">레슨 공간</h4>
            <ul className="lc-instructor__spaces">
              {spaces.map((s) => (
                <li key={s.id}>
                  <img src="/assets/ui/location.svg" alt="" width={16} height={16} />
                  <span><strong>{s.studioName} · {s.roomName}</strong>{s.equipmentLabels.length ? <span className="lc-instructor__equipment">{s.equipmentLabels.join(', ')}</span> : null}</span>
                </li>
              ))}
            </ul>
          </section>

          {from !== 'results' ? (
            <p className="lc-instructor__find">
              나와 잘 맞는 강사가 궁금하다면 <Link href={FIND_START_HREF} className="lc-focus-ring">강사 찾기 ›</Link>
            </p>
          ) : null}
        </div>
      </div>
      <footer className="lc-detail-footer">
        {ready ? (
          <Button asChild variant="appPrimary" className="lc-detail-wide">
            <Link href={bookStepHref('schedule', offer.id, from)}>{action}</Link>
          </Button>
        ) : (
          <Button variant="appPrimary" className="lc-detail-wide" disabled>{action}</Button>
        )}
      </footer>
    </div>
  );
}
