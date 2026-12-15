'use client';

import * as React from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { InlineAlert } from '@/components/ui/inline-alert';
import { clearBookDraft } from '@/lib/book/draft';
import { getBookingCatalog } from '@/lib/bookings/catalog';
import { formatPrice } from '@/lib/bookings/form';
import { formatGenres, formatLessonDate, formatLessonTimeRange, formatSpace, instructorDisplayName } from '@/lib/bookings/format';
import { ERROR_MESSAGES } from '@/lib/bookings/messages';
import { BOOKING_ID_PARAM, bookingDetailHref, BOOKINGS_HREF, HOME_HREF } from '@/lib/bookings/routes';
import { useBookingDetail } from '@/lib/bookings/use-booking-detail';
import { BookInstructorSummary } from './book-ui';

// 예약 완료 — Figma 12_Reservation_Complete_Final (199:1279).
// URL의 예약 ID로 저장소에서 실제로 저장된 예약을 다시 읽어 보여준다(저장 snapshot 기준).
// Figma의 '프로토타입 · 실제 예약이 아닌 화면 예시' 배지와 '예시 금액' 표기는 옮기지 않는다.

export function BookCompleteFromQuery() {
  const id = useSearchParams().get(BOOKING_ID_PARAM);
  return <BookCompleteScreen key={id ?? ''} id={id} />;
}

function Shell({ children, footer }: { children: React.ReactNode; footer?: React.ReactNode }) {
  return (
    <div className="lc-app lc-book-complete">
      <div className="lc-app__top">
        <p className="lc-book-complete__brand">레슨커넥트AI</p>
      </div>
      <div className="lc-form-viewport lc-book-complete__body">{children}</div>
      {footer ? <footer className="lc-detail-footer lc-book-complete__footer">{footer}</footer> : null}
    </div>
  );
}

export function BookCompleteLoading() {
  return (
    <Shell>
      <div className="lc-list-state" role="status" aria-busy="true">
        <img className="lc-spinner lc-list-state__spinner" src="/assets/ui/loading.svg" alt="" width={28} height={28} />
        <p className="lc-list-state__title">예약 내용을 불러오는 중이에요</p>
      </div>
    </Shell>
  );
}

export function BookCompleteScreen({ id }: { id: string | null }) {
  const { state, retry, retrying } = useBookingDetail(id);

  // 저장이 끝났으므로 흐름에서 고른 일정·공간을 지운다.
  React.useEffect(() => {
    if (state.status === 'ready') clearBookDraft();
  }, [state.status]);

  if (state.status === 'initializing') return <BookCompleteLoading />;

  if (state.status === 'not-found') {
    return (
      <Shell>
        <div className="lc-list-state">
          <h1 className="lc-list-state__title">예약을 찾을 수 없어요</h1>
          <p className="lc-list-state__description">삭제됐거나 주소가 잘못됐을 수 있어요.</p>
          <Button asChild variant="appPrimary" className="lc-list-cta"><Link href={BOOKINGS_HREF}>예약 목록 보기</Link></Button>
        </div>
      </Shell>
    );
  }

  if (state.status === 'error') {
    return (
      <Shell footer={<Button variant="appPrimary" loading={retrying} busyLabel="다시 불러오는 중…" onClick={retry}>다시 시도</Button>}>
        <div className="lc-list-state">
          <InlineAlert tone="error" title="예약 정보를 불러오지 못했어요">{ERROR_MESSAGES[state.error.code]}</InlineAlert>
        </div>
      </Shell>
    );
  }

  const { booking } = state;
  const { snapshot } = booking;
  const instructor = getBookingCatalog().instructors.find((i) => i.id === booking.instructorId);
  const name = instructorDisplayName(snapshot.instructorName);

  return (
    <Shell
      footer={(
        <>
          <Button asChild variant="appPrimary"><Link href={bookingDetailHref(booking.id)}>예약 내역 보기</Link></Button>
          <Button asChild variant="appSecondary"><Link href={HOME_HREF}>홈으로 돌아가기</Link></Button>
        </>
      )}
    >
      <div className="lc-book-complete__hero">
        <img className="lc-book-complete__visual" src="/assets/book/success.svg" alt="" width={350} height={104} />
        <h1 className="lc-book-complete__title">레슨 예약이 완료되었어요!</h1>
        <p className="lc-book-complete__description">{name}과 함께할<br />즐거운 음악 시간을 기대해주세요.</p>
      </div>

      <section className="lc-book-card lc-book-receipt" aria-label="예약 요약">
        {instructor ? (
          <BookInstructorSummary size="large" photoSrc={instructor.avatarSrc} name={snapshot.instructorName} lesson={`${snapshot.instrumentLabel} · ${formatGenres(snapshot.genres)}`} />
        ) : (
          <p className="lc-book-instructor__name">{name}</p>
        )}
        <span className="lc-book-receipt__divider" aria-hidden="true" />
        <ul className="lc-book-receipt__rows">
          <li><img src="/assets/ui/calendar.svg" alt="" width={20} height={20} /><span className="sr-only">날짜 </span>{formatLessonDate(booking.date)}</li>
          <li><img src="/assets/ui/clock.svg" alt="" width={20} height={20} /><span className="sr-only">시간 </span>{formatLessonTimeRange(booking.startTime, snapshot.durationMinutes)} · {snapshot.durationMinutes}분</li>
          <li><img src="/assets/ui/location.svg" alt="" width={20} height={20} /><span className="sr-only">장소 </span>{formatSpace(booking)}</li>
        </ul>
        <p className="lc-book-receipt__amount">이용 금액 {formatPrice(snapshot.examplePriceKRW)}</p>
      </section>

      <InlineAlert title="첫 레슨 준비">{'레슨 전 장소와 준비물을 확인해주세요.\n악기 제공 여부도 함께 확인해주세요.'}</InlineAlert>
    </Shell>
  );
}
