'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { FindHeader } from '@/components/find/find-ui';
import { selectableInstructors } from '@/components/app/instructor-card';
import { formatShortDate } from '@/lib/book/calendar';
import { formatGenres, formatLessonTimeRange, instructorDisplayName } from '@/lib/bookings/format';
import { INSTRUCTORS_HREF, parseBookStep, type InstructorDetailFrom } from '@/lib/bookings/routes';
import type { BookingCatalog } from '@/lib/bookings/types';

// 예약 흐름(Figma 09 일정 → 10 공간 → 11 확인) 공통 조각.
// Figma 안내 문구 중 '예시'·'프로토타입' 표기와 근거 없는 시설 정보(CCTV·방음)는 화면에 옮기지 않는다
// (데모 안내는 홈 하단 한 줄만 둔다는 사용자 결정, 2026-12-14).

export const BOOK_STEP_COUNT = 3;
export const BOOK_PROGRESS_LABEL = '예약 진행';

export type BookStepProps = { offerId: string | null; from: InstructorDetailFrom };

/** 쿼리(`?offer=&from=`)를 읽는다. 정적 export라 Suspense 안 클라이언트에서만 읽힌다. */
export function useBookStepQuery(): BookStepProps {
  return parseBookStep(useSearchParams());
}

export function findBookable(catalog: BookingCatalog, offerId: string | null) {
  return selectableInstructors(catalog).find((i) => i.offer.id === offerId);
}

export function lessonLine(genres: Parameters<typeof formatGenres>[0], instrumentLabel: string) {
  return `${instrumentLabel} · ${formatGenres(genres)}`;
}

/** `9월 26일 (토) · 19:00–20:00` */
export function scheduleLine(date: string, startTime: string, durationMinutes: number) {
  return `${formatShortDate(date)} · ${formatLessonTimeRange(startTime, durationMinutes)}`;
}

/** Figma 09 InstructorSummary(165:833) · 11 InstructorSummary(188:1165). 평점·매칭률은 넣지 않는다. */
export function BookInstructorSummary({ photoSrc, name, lesson, badge, size = 'compact' }: {
  photoSrc: string;
  name: string;
  lesson: string;
  badge?: React.ReactNode;
  size?: 'compact' | 'large';
}) {
  const display = instructorDisplayName(name);
  return (
    <div className="lc-book-instructor" data-size={size}>
      <img className="lc-book-instructor__photo" src={photoSrc} alt={`${display} 프로필 사진`} width={62} height={62} />
      <div className="lc-book-instructor__text">
        <p className="lc-book-instructor__name">{display}</p>
        <p className="lc-book-instructor__lesson">{lesson}</p>
      </div>
      {badge}
    </div>
  );
}

/** Figma 09 SelectionSummary(166:856). tone=mint는 방금 고른 값, surface는 앞 단계에서 고른 값. */
export function BookSelectionSummary({ children, tone = 'mint' }: { children: React.ReactNode; tone?: 'mint' | 'surface' }) {
  return (
    <p className="lc-book-selection" data-tone={tone}>
      <img src="/assets/ui/calendar.svg" alt="" width={18} height={18} />
      <span>{children}</span>
    </p>
  );
}

/** 단계에 필요한 값이 없거나 상품을 찾을 수 없을 때의 화면. 자동으로 다른 단계로 보내지 않고 이동할 곳을 알려준다. */
export function BookStateScreen({ step, backHref, backLabel, title, description, actionHref, actionLabel }: {
  step: number;
  backHref: string;
  backLabel: string;
  title: string;
  description: string;
  actionHref: string;
  actionLabel: string;
}) {
  return (
    <div className="lc-app lc-find">
      <div className="lc-app__top">
        <FindHeader step={step} total={BOOK_STEP_COUNT} label={BOOK_PROGRESS_LABEL} backHref={backHref} backLabel={backLabel} />
      </div>
      <div className="lc-form-viewport">
        <div className="lc-list-state">
          <h1 className="lc-list-state__title">{title}</h1>
          <p className="lc-list-state__description">{description}</p>
          <Button asChild variant="appPrimary" className="lc-list-cta"><Link href={actionHref}>{actionLabel}</Link></Button>
        </div>
      </div>
    </div>
  );
}

export function BookNotFound({ step }: { step: number }) {
  return (
    <BookStateScreen
      step={step}
      backHref={INSTRUCTORS_HREF}
      backLabel="강사 목록으로 돌아가기"
      title="예약할 강사를 찾을 수 없어요"
      description="지금은 레슨을 열지 않았거나 주소가 잘못됐을 수 있어요."
      actionHref={INSTRUCTORS_HREF}
      actionLabel="전체 강사 보기"
    />
  );
}

/** Suspense fallback. 쿼리·저장값을 읽기 전 정적 HTML이다. */
export function BookLoading({ step, title }: { step: number; title: string }) {
  return (
    <div className="lc-app lc-find">
      <div className="lc-app__top">
        <FindHeader step={step} total={BOOK_STEP_COUNT} label={BOOK_PROGRESS_LABEL} backHref={INSTRUCTORS_HREF} backLabel="강사 목록으로 돌아가기" />
      </div>
      <div className="lc-form-viewport" aria-busy="true">
        <div className="lc-list-state" role="status">
          <img className="lc-spinner lc-list-state__spinner" src="/assets/ui/loading.svg" alt="" width={28} height={28} />
          <p className="lc-list-state__title">{title}</p>
        </div>
      </div>
    </div>
  );
}
