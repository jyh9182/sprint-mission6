'use client';

import * as React from 'react';
import { FindStep } from '@/components/find/find-ui';
import { CALENDAR_MONTHS, WEEKDAY_LABELS, addMonths, formatMonth, formatShortDate, formatSpokenDate, isInCalendarRange, monthOf, monthWeeks, type YearMonth } from '@/lib/book/calendar';
import { useBookDraft } from '@/lib/book/draft';
import { getBookingCatalog } from '@/lib/bookings/catalog';
import { catalogStartTimes, isPastStart, selectableSpaces } from '@/lib/bookings/form';
import { bookStepHref, instructorDetailHref } from '@/lib/bookings/routes';
import { lessonWindow, seoulDate } from '@/lib/bookings/time';
import type { LessonBooking, SpaceReference } from '@/lib/bookings/types';
import { useBookings } from '@/lib/bookings/use-bookings';
import { useNow } from '@/lib/bookings/use-now';
import {
  BOOK_PROGRESS_LABEL, BOOK_STEP_COUNT, BookInstructorSummary, BookLoading, BookNotFound, BookSelectionSummary, BookStateScreen,
  findBookable, lessonLine, scheduleLine, useBookStepQuery, type BookStepProps,
} from './book-ui';

// ---------------------------------------------------------------------------
// 1/3 레슨 일정 — Figma 09_Date_Time_Selection_Final (163:833)
// 실시간 강사·공간 가용성은 없다. 지난 날짜·시각과 이 브라우저에 이미 예약한 시간만 고를 수 없게 한다.
// ---------------------------------------------------------------------------

export function ScheduleStepFromQuery() {
  return <ScheduleStep {...useBookStepQuery()} />;
}

export function ScheduleStepLoading() {
  return <BookLoading step={1} title="예약 일정을 불러오는 중이에요" />;
}

/** 이 브라우저에 저장된 예정 예약과 겹치는지(저장소의 LOCAL_TIME_CONFLICT와 같은 규칙). */
function overlapsBooked(bookings: readonly LessonBooking[], date: string, startTime: string) {
  const target = lessonWindow({ date, startTime });
  return bookings.some((b) => {
    if (b.status === 'cancelled') return false;
    const other = lessonWindow(b);
    return target.start < other.end && other.start < target.end;
  });
}

export function ScheduleStep({ offerId, from }: BookStepProps) {
  const catalog = getBookingCatalog();
  const item = findBookable(catalog, offerId);
  if (!item) return <BookNotFound step={1} />;
  return <ScheduleStepBody key={item.offer.id} item={item} from={from} />;
}

function ScheduleStepBody({ item, from }: { item: NonNullable<ReturnType<typeof findBookable>>; from: BookStepProps['from'] }) {
  const { offer, instructor } = item;
  const catalog = getBookingCatalog();
  const { draft, ready, update } = useBookDraft(offer.id);
  const { state } = useBookings();
  const now = useNow();
  const nowMs = now.getTime();
  const today = seoulDate(nowMs);
  const booked = state.status === 'ready' ? state.bookings : [];
  const times = catalogStartTimes(catalog);

  const slotTaken = (date: string, time: string) => overlapsBooked(booked, date, time);
  const slotOpen = (date: string, time: string) => !isPastStart(date, time, nowMs) && !slotTaken(date, time);
  const dayOpen = (date: string) => isInCalendarRange(date, today) && times.some((t) => !isPastStart(date, t, nowMs));

  // 저장된 선택이 지났거나 범위를 벗어나면 고르지 않은 것으로 본다.
  const date = ready && dayOpen(draft.date) ? draft.date : '';
  const startTime = date && times.includes(draft.startTime) && slotOpen(date, draft.startTime) ? draft.startTime : '';

  const firstMonth = monthOf(today);
  const lastMonth = addMonths(firstMonth, CALENDAR_MONTHS - 1);
  const [viewMonth, setViewMonth] = React.useState<YearMonth | null>(null);
  const month = viewMonth ?? (date ? monthOf(date) : firstMonth);

  const detailHref = instructorDetailHref(offer.id, from);
  const pickDate = (next: string) => update({ date: next, startTime: draft.startTime && slotOpen(next, draft.startTime) ? draft.startTime : '' });

  return (
    <FindStep
      step={1} total={BOOK_STEP_COUNT} progressLabel={BOOK_PROGRESS_LABEL}
      title="레슨 일정을 선택해주세요"
      description="원하는 날짜와 시작 시간을 골라주세요."
      backHref={detailHref} backLabel="강사 상세로 돌아가기" prevHref={detailHref}
      nextHref={bookStepHref('space', offer.id, from)} nextLabel="공간 선택" canNext={Boolean(date && startTime)} ready={ready}
      summary={date && startTime ? <BookSelectionSummary>{scheduleLine(date, startTime, offer.durationMinutes)}</BookSelectionSummary> : null}
    >
      <BookInstructorSummary
        photoSrc={instructor.avatarSrc}
        name={instructor.name}
        lesson={lessonLine(offer.genres, offer.instrumentLabel)}
        badge={<span className="lc-book-instructor__duration">{offer.durationMinutes}분 레슨</span>}
      />

      {ready ? (
        <section className="lc-cal" aria-labelledby="cal-month">
          <div className="lc-cal__head">
            <h2 id="cal-month" className="lc-cal__month" aria-live="polite">{formatMonth(month)}</h2>
            <div className="lc-cal__nav">
              <button type="button" className="lc-cal__nav-button lc-focus-ring" aria-label="이전 달" disabled={month <= firstMonth} onClick={() => setViewMonth(addMonths(month, -1))}>
                <img src="/assets/ui/back.svg" alt="" width={16} height={16} />
              </button>
              <button type="button" className="lc-cal__nav-button lc-cal__nav-button--next lc-focus-ring" aria-label="다음 달" disabled={month >= lastMonth} onClick={() => setViewMonth(addMonths(month, 1))}>
                <img src="/assets/ui/back.svg" alt="" width={16} height={16} />
              </button>
            </div>
          </div>
          <table className="lc-cal__grid">
            <thead>
              <tr>{WEEKDAY_LABELS.map((w) => <th key={w} scope="col" abbr={`${w}요일`}>{w}</th>)}</tr>
            </thead>
            <tbody>
              {monthWeeks(month).map((week, i) => (
                <tr key={i}>
                  {week.map((d, j) => (
                    <td key={j}>
                      {d ? (
                        <button
                          type="button"
                          className="lc-cal__day lc-focus-ring"
                          aria-label={`${formatSpokenDate(d)}${d === today ? ', 오늘' : ''}`}
                          aria-pressed={d === date}
                          aria-current={d === today ? 'date' : undefined}
                          disabled={!dayOpen(d)}
                          onClick={() => pickDate(d)}
                        >
                          {Number(d.slice(8))}
                        </button>
                      ) : null}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ) : (
        <div className="lc-cal lc-cal--loading" aria-hidden="true" />
      )}

      <section className="lc-book-times" aria-labelledby="time-title">
        <div className="lc-book-times__head">
          <h2 id="time-title" className="lc-book-times__title">{date ? formatShortDate(date) : '시작 시간'}</h2>
          <p className="lc-book-times__note">{date ? `${offer.durationMinutes}분 레슨` : '날짜를 먼저 선택해주세요'}</p>
        </div>
        <div className="lc-book-times__grid" role="group" aria-labelledby="time-title">
          {times.map((t) => {
            const taken = Boolean(date) && slotTaken(date, t);
            return (
              <button
                key={t}
                type="button"
                className="lc-book-slot lc-focus-ring"
                aria-pressed={t === startTime}
                aria-label={taken ? `${t}, 이미 예약한 시간` : undefined}
                disabled={!date || !slotOpen(date, t)}
                onClick={() => update({ date, startTime: t })}
              >
                {t}
              </button>
            );
          })}
        </div>
        {date && times.some((t) => slotTaken(date, t)) ? <p className="lc-book-times__note">이미 예약한 시간은 고를 수 없어요.</p> : null}
      </section>
    </FindStep>
  );
}

// ---------------------------------------------------------------------------
// 2/3 레슨 공간 — Figma 10_Lesson_Space_Selection_Final (178:1041)
// 상품이 허용한 레슨실만 스튜디오별로 묶어 보여준다.
// ---------------------------------------------------------------------------

export function SpaceStepFromQuery() {
  return <SpaceStep {...useBookStepQuery()} />;
}

export function SpaceStepLoading() {
  return <BookLoading step={2} title="레슨 공간을 불러오는 중이에요" />;
}

function groupByStudio(spaces: SpaceReference[]) {
  const groups: { studioName: string; rooms: SpaceReference[] }[] = [];
  for (const space of spaces) {
    const group = groups.find((g) => g.studioName === space.studioName);
    if (group) group.rooms.push(space);
    else groups.push({ studioName: space.studioName, rooms: [space] });
  }
  return groups;
}

export function SpaceStep({ offerId, from }: BookStepProps) {
  const catalog = getBookingCatalog();
  const item = findBookable(catalog, offerId);
  if (!item) return <BookNotFound step={2} />;
  return <SpaceStepBody key={item.offer.id} item={item} from={from} />;
}

function SpaceStepBody({ item, from }: { item: NonNullable<ReturnType<typeof findBookable>>; from: BookStepProps['from'] }) {
  const { offer } = item;
  const catalog = getBookingCatalog();
  const { draft, ready, update } = useBookDraft(offer.id);
  const nowMs = useNow().getTime();
  const spaces = selectableSpaces(catalog, offer.id);
  const scheduleHref = bookStepHref('schedule', offer.id, from);
  const hasSchedule = Boolean(draft.date && draft.startTime) && !isPastStart(draft.date, draft.startTime, nowMs);

  if (ready && !hasSchedule) {
    return (
      <BookStateScreen
        step={2} backHref={scheduleHref} backLabel="일정 선택으로 돌아가기"
        title="레슨 일정을 먼저 선택해주세요"
        description="날짜와 시작 시간을 고르면 레슨 공간을 선택할 수 있어요."
        actionHref={scheduleHref} actionLabel="일정 선택하기"
      />
    );
  }

  const selected = spaces.some((s) => s.id === draft.spaceId) ? draft.spaceId : '';

  return (
    <FindStep
      step={2} total={BOOK_STEP_COUNT} progressLabel={BOOK_PROGRESS_LABEL}
      title="레슨 공간을 선택해주세요"
      description="준비된 공간에서 편안하게 시작하세요."
      backHref={scheduleHref} backLabel="일정 선택으로 돌아가기" prevHref={scheduleHref}
      nextHref={bookStepHref('confirm', offer.id, from)} nextLabel="예약 내용 확인" canNext={Boolean(selected)} ready={ready}
    >
      {hasSchedule ? <BookSelectionSummary tone="surface">{scheduleLine(draft.date, draft.startTime, offer.durationMinutes)}</BookSelectionSummary> : null}

      <div className="lc-book-rooms" role="radiogroup" aria-labelledby="room-title">
        {groupByStudio(spaces).map((group, i) => (
          <React.Fragment key={group.studioName}>
            <div className="lc-book-studio">
              <img className="lc-book-studio__photo" src={group.rooms[0].photoSrc} alt={`${group.studioName} 레슨실`} width={130} height={90} />
              <div className="lc-book-studio__text">
                <p className="lc-book-studio__brand">레슨커넥트</p>
                <p className="lc-book-studio__name">{group.studioName}</p>
                <span className="lc-book-studio__badge">레슨실 {group.rooms.length}곳</span>
              </div>
            </div>
            {i === 0 ? (
              <div className="lc-find-group__head lc-book-rooms__head">
                <h2 id="room-title" className="lc-book-rooms__title">이용할 레슨실</h2>
                <span className="lc-find-group__note">1개 선택</span>
              </div>
            ) : null}
            {group.rooms.map((room) => (
              <label key={room.id} className="lc-book-room" data-checked={room.id === selected || undefined}>
                <input className="sr-only" type="radio" name="space" value={room.id} checked={room.id === selected} disabled={!ready} onChange={() => update({ spaceId: room.id })} />
                <img className="lc-book-room__photo" src={room.photoSrc} alt="" width={90} height={70} loading="lazy" />
                <span className="lc-book-room__text">
                  <span className="lc-book-room__name">{room.roomName}</span>
                  <span className="lc-book-room__detail">{room.equipmentLabels.length ? `${room.equipmentLabels.join('·')} 제공` : '장비 제공 없음'}</span>
                  {groupByStudio(spaces).length > 1 ? <span className="lc-book-room__studio">{room.studioName}</span> : null}
                </span>
                <span className="lc-book-room__check" aria-hidden="true" />
              </label>
            ))}
          </React.Fragment>
        ))}
      </div>
    </FindStep>
  );
}
