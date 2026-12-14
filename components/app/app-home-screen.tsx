'use client';

import Link from 'next/link';
import { BottomNav } from '@/components/app/bottom-nav';
import { Button, useClientReady } from '@/components/ui/button';
import { InlineAlert } from '@/components/ui/inline-alert';
import { getBookingCatalog } from '@/lib/bookings/catalog';
import { formatPrice, selectableOffers, selectableSpaces } from '@/lib/bookings/form';
import { formatGenres, formatInstrument, formatLessonDate, formatLessonTimeRange, formatSpace, instructorDisplayName } from '@/lib/bookings/format';
import { countUpcomingBookings, selectUpcomingBooking } from '@/lib/bookings/home';
import { ERROR_MESSAGES } from '@/lib/bookings/messages';
import { BOOKINGS_HREF, newBookingHref } from '@/lib/bookings/routes';
import { useBookings, type BookingsState } from '@/lib/bookings/use-bookings';
import { useNow } from '@/lib/bookings/use-now';
import type { BookingCatalog, InstructorReference, LessonOfferReference } from '@/lib/bookings/types';

// 앱 홈(첫 화면 `/`). Figma 01_Home_Reference(23:67)의 `다가오는 레슨`·강사 영역을 실제 데이터로 구현한다.
// - 다가오는 레슨: useBookings()의 검증된 v2 데이터에서 서울 시각 기준 다음 예정 1건만 계산한다(Figma 고정 날짜 사용 안 함).
// - 강사: 카탈로그의 예약 가능한 상품(가상 강사 10명)을 모두 보여주고 `/bookings/new?offerId=`로 사전 선택 진입한다.
//   AI 매칭률·별점·후기 수·검증 배지는 근거 데이터가 없어 표시하지 않는다(CLAUDE.md 허위 후기·실적 금지).
// 데모 안내는 화면 하단 한 줄만 둔다. 홈에서는 예약 데이터를 만들거나 고치지 않는다.

export function AppHomeScreen() {
  const { state, retry, retrying } = useBookings();
  const catalog = getBookingCatalog();
  const offers = selectableInstructors(catalog);
  return (
    <div className="lc-app lc-app--nav">
      <div className="lc-app__top">
        <header className="lc-home-header">
          <h1 className="lc-home-header__title">레슨커넥트AI</h1>
          <p className="lc-home-header__tagline">음악이 더 가까워지는 순간</p>
        </header>
      </div>
      <div className="lc-list-viewport lc-home" aria-busy={state.status === 'initializing' || undefined}>
        <section className="lc-home-section" aria-labelledby="home-upcoming-title">
          <div className="lc-home-section__head">
            <h2 id="home-upcoming-title" className="lc-home-section__title">다가오는 레슨</h2>
            <Link href={BOOKINGS_HREF} className="lc-home-section__more lc-focus-ring">예약 전체보기 ›</Link>
          </div>
          <UpcomingLesson state={state} retrying={retrying} onRetry={retry} />
        </section>

        <section className="lc-home-section lc-home-section--instructors" aria-labelledby="home-instructor-title">
          <div className="lc-home-section__head">
            <h2 id="home-instructor-title" className="lc-home-section__title">레슨 가능한 강사</h2>
            <span className="lc-home-section__count">{offers.length}명</span>
          </div>
          {offers.length > 0 ? (
            <ul className="lc-home-instructors">
              {offers.map(({ offer, instructor }) => (
                <li key={offer.id}><InstructorCard catalog={catalog} offer={offer} instructor={instructor} /></li>
              ))}
            </ul>
          ) : (
            <p className="lc-home-card__meta">현재 예약할 수 있는 레슨이 없어요.</p>
          )}
        </section>

        <p className="lc-list-footnote lc-home__footnote">
          데모 서비스예요. 예약은 이 브라우저에만 저장되고 실제 결제·강사 일정 확정은 진행되지 않아요.
        </p>
      </div>
      <BottomNav current="home" />
    </div>
  );
}

function UpcomingLesson({ state, retrying, onRetry }: { state: BookingsState; retrying: boolean; onRetry: () => void }) {
  const now = useNow();
  if (state.status === 'initializing') {
    return (
      <div className="lc-home-card lc-home-card--state" role="status">
        <img className="lc-spinner" src="/assets/ui/loading.svg" alt="" width={20} height={20} />
        <p className="lc-home-card__meta">예약 현황을 불러오는 중이에요</p>
      </div>
    );
  }
  if (state.status === 'error') {
    return (
      <div className="lc-home-card lc-home-card--state lc-home-card--error">
        <InlineAlert tone="error" title="예약 현황을 불러오지 못했어요">{ERROR_MESSAGES[state.error.code]}</InlineAlert>
        <Button variant="appSecondary" className="lc-button--outline lc-home-card__action" loading={retrying} busyLabel="다시 불러오는 중…" onClick={onRetry}>다시 시도</Button>
      </div>
    );
  }

  const next = selectUpcomingBooking(state.bookings, now);
  if (!next) {
    return (
      <div className="lc-home-card lc-home-card--state">
        <p className="lc-home-card__title">예정된 레슨이 없어요</p>
        <p className="lc-home-card__meta">지난 기록과 새 예약은 예약 목록에서 확인할 수 있어요.</p>
        <Button asChild variant="appSecondary" className="lc-button--outline lc-home-card__action">
          <Link href={BOOKINGS_HREF}>예약 목록 보기</Link>
        </Button>
      </div>
    );
  }

  const instructor = instructorDisplayName(next.snapshot.instructorName);
  const date = formatLessonDate(next.date);
  const time = formatLessonTimeRange(next.startTime, next.snapshot.durationMinutes);
  const instrument = formatInstrument(next);
  const space = formatSpace(next);
  const others = countUpcomingBookings(state.bookings, now) - 1;
  return (
    <Link
      href={BOOKINGS_HREF}
      className="lc-home-card lc-home-card--upcoming lc-focus-ring"
      aria-label={`다가오는 레슨: ${instructor}, ${date} ${time}, ${instrument}, ${space}${others > 0 ? `, 예정 레슨 ${others}건 더 있음` : ''}, 예약 목록 보기`}
    >
      <span className="lc-home-card__row">
        <img src="/assets/ui/calendar.svg" alt="" width={20} height={20} />
        <span className="lc-home-card__title"><span className="lc-nowrap">{date}</span> <span className="lc-nowrap">{time}</span></span>
      </span>
      <span className="lc-home-card__meta lc-clamp-2">{instructor} · {instrument}</span>
      <span className="lc-home-card__meta lc-clamp-2">{space}</span>
      <span className="lc-home-card__foot" aria-hidden="true">
        <span>{others > 0 ? `예정 레슨 ${others}건 더` : ''}</span>
        <span>예약 목록 보기 ›</span>
      </span>
    </Link>
  );
}

/** 예약 가능한 상품마다 강사 정보를 붙인다. 비활성 강사·상품은 제외한다. */
function selectableInstructors(catalog: BookingCatalog) {
  return selectableOffers(catalog).flatMap(({ offer }) => {
    const instructor = catalog.instructors.find((i) => i.id === offer.instructorId);
    return instructor ? [{ offer, instructor }] : [];
  });
}

function InstructorCard({ catalog, offer, instructor }: { catalog: BookingCatalog; offer: LessonOfferReference; instructor: InstructorReference }) {
  const ready = useClientReady();
  const name = instructorDisplayName(instructor.name);
  const nameId = `home-instructor-${offer.id}`;
  const studios = [...new Set(selectableSpaces(catalog, offer.id).map((s) => s.studioName))].join(' · ');
  const action = <>이 강사와 레슨하기<span className="sr-only"> ({name})</span></>;
  return (
    <article className="lc-home-card lc-home-instructor" aria-labelledby={nameId}>
      <div className="lc-home-instructor__body">
        <img className="lc-home-instructor__photo" src={instructor.photoSrc} alt={`${name} 프로필 사진`} width={96} height={112} loading="lazy" />
        <div className="lc-home-instructor__info">
          <span className="lc-home-badge">{offer.instrumentLabel}</span>
          <h3 id={nameId} className="lc-home-card__title">{name}</h3>
          <p className="lc-home-card__meta">{formatGenres(offer.genres)}</p>
          <p className="lc-home-card__meta">{studios}</p>
          <p className="lc-home-instructor__price">{offer.durationMinutes}분 · 1회 {formatPrice(offer.examplePriceKRW)}</p>
        </div>
      </div>
      <p className="lc-home-instructor__intro">{instructor.intro}</p>
      {ready ? (
        <Button asChild variant="appPrimary" className="lc-home-card__action">
          <Link href={newBookingHref({ offerId: offer.id, from: 'home' })}>{action}</Link>
        </Button>
      ) : (
        <Button variant="appPrimary" className="lc-home-card__action" disabled>{action}</Button>
      )}
    </article>
  );
}
