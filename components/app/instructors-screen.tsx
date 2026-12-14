'use client';

import { BottomNav } from '@/components/app/bottom-nav';
import { InstructorCard, selectableInstructors } from '@/components/app/instructor-card';
import { getBookingCatalog } from '@/lib/bookings/catalog';

// 강사 목록 `/instructors`. 하단 내비 `찾기`와 홈 `추천 강사 · 전체보기`의 목적지다.
// 카탈로그의 예약 가능한 가상 강사를 모두 보여주고, 카드에서 상품을 사전 선택한 예약 화면으로 간다(`from=instructors`).
export function InstructorsScreen() {
  const catalog = getBookingCatalog();
  const items = selectableInstructors(catalog);
  return (
    <div className="lc-app lc-app--nav">
      <div className="lc-app__top">
        <header className="lc-home-header">
          <h1 className="lc-home-header__title">강사 찾기</h1>
          <p className="lc-home-header__tagline">악기·장르·스튜디오를 보고 마음에 드는 강사와 레슨을 예약하세요.</p>
        </header>
      </div>
      <div className="lc-list-viewport lc-instructors">
        <p className="lc-instructors__count" aria-live="polite">강사 {items.length}명</p>
        {items.length > 0 ? (
          <ul className="lc-home-instructors" aria-label="레슨 가능한 강사">
            {items.map(({ offer, instructor }) => (
              <li key={offer.id}><InstructorCard catalog={catalog} offer={offer} instructor={instructor} from="instructors" /></li>
            ))}
          </ul>
        ) : (
          <p className="lc-home-card__meta">현재 예약할 수 있는 레슨이 없어요.</p>
        )}
      </div>
      <BottomNav current="search" />
    </div>
  );
}
