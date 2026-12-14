'use client';

import Link from 'next/link';
import { Button, useClientReady } from '@/components/ui/button';
import { formatPrice, selectableOffers, selectableSpaces } from '@/lib/bookings/form';
import { formatGenres, instructorDisplayName } from '@/lib/bookings/format';
import { instructorDetailHref, newBookingHref, type NewBookingEntry } from '@/lib/bookings/routes';
import type { BookingCatalog, InstructorReference, LessonOfferReference } from '@/lib/bookings/types';

// 가상 강사 카드. 카탈로그의 예약 가능한 상품만 쓰고, AI 매칭률·별점·후기 수·검증 배지는 근거 데이터가 없어 표시하지 않는다.
// - InstructorCard: 강사 목록(`/instructors`)의 자세한 카드
// - InstructorTile: 홈 `추천 강사`의 작은 카드(Figma 01_Home_Reference Instructor Card 30:96 축약)

export interface InstructorOffer {
  offer: LessonOfferReference;
  instructor: InstructorReference;
}

/** 예약 가능한 상품마다 강사 정보를 붙인다. 비활성 강사·상품은 제외한다. 순서는 카탈로그 순서. */
export function selectableInstructors(catalog: BookingCatalog): InstructorOffer[] {
  return selectableOffers(catalog).flatMap(({ offer }) => {
    const instructor = catalog.instructors.find((i) => i.id === offer.instructorId);
    return instructor ? [{ offer, instructor }] : [];
  });
}

export function InstructorCard({ catalog, offer, instructor, from }: InstructorOffer & { catalog: BookingCatalog; from: NewBookingEntry }) {
  const ready = useClientReady();
  const name = instructorDisplayName(instructor.name);
  const nameId = `instructor-${offer.id}`;
  const studios = [...new Set(selectableSpaces(catalog, offer.id).map((s) => s.studioName))].join(' · ');
  const action = <>이 강사와 레슨하기<span className="sr-only"> ({name})</span></>;
  return (
    <article className="lc-home-card lc-home-instructor" aria-labelledby={nameId}>
      <div className="lc-home-instructor__body">
        <img className="lc-home-instructor__photo" src={instructor.photoSrc} alt={`${name} 프로필 사진`} width={96} height={112} loading="lazy" />
        <div className="lc-home-instructor__info">
          <span className="lc-home-badge">{offer.instrumentLabel}</span>
          <h2 id={nameId} className="lc-home-card__title">{name}</h2>
          <p className="lc-home-card__meta">{formatGenres(offer.genres)}</p>
          <p className="lc-home-card__meta">{studios}</p>
          <p className="lc-home-instructor__price">{offer.durationMinutes}분 · 1회 {formatPrice(offer.examplePriceKRW)}</p>
        </div>
      </div>
      <p className="lc-home-instructor__intro">{instructor.intro}</p>
      {ready ? (
        <Button asChild variant="appPrimary" className="lc-home-card__action">
          <Link href={newBookingHref({ offerId: offer.id, from })}>{action}</Link>
        </Button>
      ) : (
        <Button variant="appPrimary" className="lc-home-card__action" disabled>{action}</Button>
      )}
    </article>
  );
}

/** 카드 전체가 하나의 링크다. 누르면 강사 상세(Figma 04)로 간다. */
export function InstructorTile({ offer, instructor }: InstructorOffer) {
  const name = instructorDisplayName(instructor.name);
  const genres = formatGenres(offer.genres);
  const price = `1회 ${formatPrice(offer.examplePriceKRW)}`;
  return (
    <Link
      href={instructorDetailHref(offer.id, 'home')}
      className="lc-pick lc-focus-ring"
      aria-label={`${name}, ${offer.instrumentLabel}, ${genres}, ${price}, 강사 상세 보기`}
    >
      <span className="lc-pick__media">
        <img className="lc-pick__photo" src={instructor.photoSrc} alt="" width={192} height={224} />
        <span className="lc-pick__badge">{offer.instrumentLabel}</span>
      </span>
      <span className="lc-pick__name">{name}</span>
      <span className="lc-pick__genres lc-clamp-2">{genres}</span>
      <span className="lc-pick__price">{price}</span>
    </Link>
  );
}
