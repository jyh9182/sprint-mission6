'use client';

import Link from 'next/link';
import { BottomNav } from '@/components/app/bottom-nav';
import { InstructorTile, selectableInstructors } from '@/components/app/instructor-card';
import { Button } from '@/components/ui/button';
import { InlineAlert } from '@/components/ui/inline-alert';
import { getBookingCatalog } from '@/lib/bookings/catalog';
import { formatInstrument, formatLessonDate, formatLessonTimeRange, formatSpace, instructorDisplayName } from '@/lib/bookings/format';
import { countUpcomingBookings, selectUpcomingBooking } from '@/lib/bookings/home';
import { ERROR_MESSAGES } from '@/lib/bookings/messages';
import { BOOKINGS_HREF, FIND_START_HREF, INSTRUCTORS_HREF } from '@/lib/bookings/routes';
import { useBookings, type BookingsState } from '@/lib/bookings/use-bookings';
import { useNow } from '@/lib/bookings/use-now';

// 앱 홈(첫 화면 `/`). Figma 01_Home_Reference(23:67) 순서를 따른다:
// 히어로 → 서비스 특징 4개 → 추천 강사(스마트폰 3명·태블릿 가로 5명, `전체보기`는 강사 목록) → 다가오는 레슨.
// - 다가오는 레슨: useBookings()의 검증된 v2 데이터에서 서울 시각 기준 다음 예정 1건만 계산한다(Figma 고정 날짜 사용 안 함).
// - 추천 강사: 카탈로그 순서의 앞 5명. AI 매칭률·별점·후기 수·찜·알림은 근거 데이터·기능이 없어 옮기지 않는다
//   (CLAUDE.md 허위 후기·실적 금지). Figma의 `검증된 강사` 특징은 사실인 `맞춤 강사`로 바꿨다.
// 데모 안내는 화면 하단 한 줄만 둔다. 홈에서는 예약 데이터를 만들거나 고치지 않는다.

const PICK_COUNT = 5;
const FEATURES = [
  { label: '다양한 악기', icon: '/assets/ui/feature-instrument.svg' },
  { label: '맞춤 강사', icon: '/assets/ui/feature-instructor.svg' },
  { label: '전용 레슨공간', icon: '/assets/ui/location.svg' },
  { label: '간편한 예약', icon: '/assets/ui/calendar.svg' },
] as const;

export function AppHomeScreen() {
  const { state, retry, retrying } = useBookings();
  const catalog = getBookingCatalog();
  const picks = selectableInstructors(catalog);
  return (
    <div className="lc-app lc-app--nav">
      <div className="lc-app__top">
        <header className="lc-home-header">
          <h1 className="lc-home-header__title">레슨커넥트AI</h1>
          <p className="lc-home-header__tagline">음악이 더 가까워지는 순간</p>
        </header>
      </div>
      <div className="lc-list-viewport lc-home" aria-busy={state.status === 'initializing' || undefined}>
        <section className="lc-home-hero" aria-labelledby="home-hero-title">
          <img className="lc-home-hero__image" src="/assets/hero.png" alt="햇살이 드는 방 안 의자 옆에 놓인 어쿠스틱 기타" width={1402} height={1122} fetchPriority="high" />
          <div className="lc-home-hero__copy">
            <h2 id="home-hero-title" className="lc-home-hero__title">나에게 맞는<br />음악 선생님을<br />찾아보세요</h2>
            <p className="lc-home-hero__description">악기와 장르, 가까운 스튜디오로<br />나와 잘 맞는 강사를 만나보세요.</p>
            <Button asChild variant="appPrimary" className="lc-home-hero__cta">
              <Link href={FIND_START_HREF}>강사 찾기<img src="/assets/ui/arrow-right.svg" alt="" width={20} height={20} /></Link>
            </Button>
          </div>
        </section>

        <ul className="lc-home-features" aria-label="서비스 특징">
          {FEATURES.map((f) => (
            <li key={f.label} className="lc-home-feature">
              <img src={f.icon} alt="" width={22} height={22} />
              <span>{f.label}</span>
            </li>
          ))}
        </ul>

        <section className="lc-home-section" aria-labelledby="home-picks-title">
          <div className="lc-home-section__head">
            <h2 id="home-picks-title" className="lc-home-section__title">추천 강사</h2>
            <Link href={INSTRUCTORS_HREF} className="lc-home-section__more lc-focus-ring" aria-label={`강사 ${picks.length}명 전체보기`}>전체보기 ›</Link>
          </div>
          {picks.length > 0 ? (
            <ul className="lc-home-picks">
              {picks.slice(0, PICK_COUNT).map(({ offer, instructor }) => (
                <li key={offer.id}><InstructorTile offer={offer} instructor={instructor} /></li>
              ))}
            </ul>
          ) : (
            <p className="lc-home-card__meta">현재 예약할 수 있는 레슨이 없어요.</p>
          )}
        </section>

        <section className="lc-home-section" aria-labelledby="home-upcoming-title">
          <div className="lc-home-section__head">
            <h2 id="home-upcoming-title" className="lc-home-section__title">다가오는 레슨</h2>
            <Link href={BOOKINGS_HREF} className="lc-home-section__more lc-focus-ring">예약 전체보기 ›</Link>
          </div>
          <UpcomingLesson state={state} retrying={retrying} onRetry={retry} />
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
