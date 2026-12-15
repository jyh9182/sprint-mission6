'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { InlineAlert } from '@/components/ui/inline-alert';
import { FindHeader } from '@/components/find/find-ui';
import { useBookDraft } from '@/lib/book/draft';
import { getBookingCatalog } from '@/lib/bookings/catalog';
import { formatPrice, mapSaveError, validateBookingForm } from '@/lib/bookings/form';
import { formatLessonDate, formatLessonTimeRange } from '@/lib/bookings/format';
import { ERROR_MESSAGES } from '@/lib/bookings/messages';
import { getBookingRepository } from '@/lib/bookings/repository';
import { bookCompleteHref, bookStepHref } from '@/lib/bookings/routes';
import { useNow } from '@/lib/bookings/use-now';
import { matchOffer } from '@/lib/find/match';
import { isComplete } from '@/lib/find/state';
import { useFindSelection } from '@/lib/find/use-find-selection';
import {
  BOOK_PROGRESS_LABEL, BOOK_STEP_COUNT, BookInstructorSummary, BookLoading, BookNotFound, BookStateScreen,
  findBookable, lessonLine, useBookStepQuery, type BookStepProps,
} from './book-ui';

// 3/3 예약 내용 확인 — Figma 11_Reservation_Confirmation_Final (186:1158).
// 확인 체크 전에는 `예약하기`가 비활성이다(Figma 11 ConfirmationCheckbox 설명). 저장은 이 브라우저의
// LocalStorage 예약 저장소에만 하고, 성공한 쓰기 뒤에만 완료 화면(Figma 12)으로 이동한다. 결제는 없다.

export function ConfirmStepFromQuery() {
  return <ConfirmStep {...useBookStepQuery()} />;
}

export function ConfirmStepLoading() {
  return <BookLoading step={3} title="예약 내용을 불러오는 중이에요" />;
}

type SaveAlert = { title: string; message: string; scheduleLink?: boolean };

export function ConfirmStep({ offerId, from }: BookStepProps) {
  const item = findBookable(getBookingCatalog(), offerId);
  if (!item) return <BookNotFound step={3} />;
  return <ConfirmStepBody key={item.offer.id} item={item} from={from} />;
}

function ConfirmStepBody({ item, from }: { item: NonNullable<ReturnType<typeof findBookable>>; from: BookStepProps['from'] }) {
  const { offer, instructor } = item;
  const router = useRouter();
  const catalog = getBookingCatalog();
  const repository = getBookingRepository();
  const { draft, ready } = useBookDraft(offer.id);
  const { selection, ready: selectionReady } = useFindSelection();
  const nowMs = useNow().getTime();
  const [acknowledged, setAcknowledged] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  const [alert, setAlert] = React.useState<SaveAlert | null>(null);

  const scheduleHref = bookStepHref('schedule', offer.id, from);
  const spaceHref = bookStepHref('space', offer.id, from);

  if (!ready) return <ConfirmStepLoading />;

  const values = { offerId: offer.id, date: draft.date, startTime: draft.startTime, spaceId: draft.spaceId, memo: '', acknowledged: true };
  const errors = saving ? {} : validateBookingForm(values, { catalog, nowMs });
  if (errors.date || errors.startTime) {
    return (
      <BookStateScreen
        step={3} backHref={scheduleHref} backLabel="일정 선택으로 돌아가기"
        title="레슨 일정을 다시 선택해주세요"
        description="일정을 고르지 않았거나 이미 지난 시간이에요."
        actionHref={scheduleHref} actionLabel="일정 선택하기"
      />
    );
  }
  if (errors.spaceId) {
    return (
      <BookStateScreen
        step={3} backHref={spaceHref} backLabel="공간 선택으로 돌아가기"
        title="레슨 공간을 먼저 선택해주세요"
        description="레슨실을 고르면 예약 내용을 확인할 수 있어요."
        actionHref={spaceHref} actionLabel="공간 선택하기"
      />
    );
  }

  const space = catalog.spaces.find((s) => s.id === draft.spaceId);
  const match = selectionReady && isComplete(selection) ? matchOffer(catalog, offer, instructor, selection) : null;

  async function submit() {
    if (!acknowledged || saving) return;
    setSaving(true);
    setAlert(null);
    // 저장 직전의 최신 revision을 읽는다. 다른 탭에서 바뀐 경우에도 오래된 값으로 덮어쓰지 않는다.
    const init = await repository.initialize();
    const result = init.ok
      ? await repository.createBooking({ offerId: offer.id, spaceId: draft.spaceId, date: draft.date, startTime: draft.startTime, memo: '', acknowledged: true }, init.data.revision)
      : init;
    if (result.ok) {
      // 선택값은 완료 화면이 지운다. 여기서 먼저 지우면 이동 전에 빈 값이 그려진다.
      router.replace(bookCompleteHref(result.data.booking.id));
      return; // 이동할 때까지 저장 중 상태를 유지한다
    }
    const mapped = mapSaveError(result.error.code === 'NOT_READY' ? { ...result.error, message: ERROR_MESSAGES.NOT_READY } : result.error);
    const timeError = mapped.fieldErrors?.startTime ?? mapped.fieldErrors?.date;
    if (timeError) setAlert({ title: '선택한 시간에 예약할 수 없어요', message: timeError, scheduleLink: true });
    else if (mapped.fieldErrors?.spaceId) setAlert({ title: '선택한 공간에 예약할 수 없어요', message: mapped.fieldErrors.spaceId });
    else setAlert(mapped.alert ?? { title: '예약을 저장하지 못했어요', message: '다시 시도해주세요.' });
    setSaving(false);
  }

  return (
    <div className="lc-app lc-find">
      <div className="lc-app__top">
        <FindHeader step={3} total={BOOK_STEP_COUNT} label={BOOK_PROGRESS_LABEL} backHref={spaceHref} backLabel="공간 선택으로 돌아가기" />
      </div>
      <div className="lc-form-viewport lc-find__body">
        <div className="lc-find__intro">
          <h1 className="lc-find__title">예약 내용을 확인해주세요</h1>
          <p className="lc-find__description">선택한 강사와 일정, 공간이 맞나요?</p>
        </div>

        {/* 태블릿 가로: 왼쪽 열(질문 아래)에 강사, 오른쪽 열에 예약 정보. 스마트폰은 기존 세로 순서 그대로 */}
        <div className="lc-find__summary">
          <BookInstructorSummary
            size="large"
            photoSrc={instructor.avatarSrc}
            name={instructor.name}
            lesson={lessonLine(offer.genres, offer.instrumentLabel)}
            badge={match && match.reasons.length ? <span className="lc-home-badge lc-book-instructor__badge">맞춤 추천</span> : undefined}
          />
        </div>

        <div className="lc-find__main">
          <section className="lc-book-card" aria-labelledby="book-info">
            <h2 id="book-info" className="lc-book-card__title">예약 정보</h2>
            <dl className="lc-book-info">
              <InfoRow icon="/assets/ui/calendar.svg" label="날짜" value={formatLessonDate(draft.date)} editHref={scheduleHref} editLabel="날짜·시간 수정" />
              <InfoRow icon="/assets/ui/clock.svg" label="시간" value={`${formatLessonTimeRange(draft.startTime, offer.durationMinutes)} · ${offer.durationMinutes}분`} />
              <InfoRow icon="/assets/ui/location.svg" label="장소" value={space ? `${space.studioName} · ${space.roomName}` : ''} editHref={spaceHref} editLabel="장소 수정" />
            </dl>
          </section>

          <section className="lc-book-price" aria-labelledby="book-price">
            <div className="lc-book-price__total">
              <h2 id="book-price" className="lc-book-price__label">총 이용 금액</h2>
              <p className="lc-book-price__amount">{formatPrice(offer.examplePriceKRW)}</p>
            </div>
            <p className="lc-book-price__detail">{offer.durationMinutes}분 레슨 1회</p>
          </section>

          <InlineAlert title="레슨 전에 확인해주세요">{'장소와 준비물은 예약 상세에서\n다시 확인할 수 있어요.'}</InlineAlert>

          {alert ? (
            <div className="lc-book-error">
              <InlineAlert tone="error" title={alert.title}>{alert.message}</InlineAlert>
              {alert.scheduleLink ? <Link href={scheduleHref} className="lc-book-error__link lc-focus-ring">일정 다시 선택 ›</Link> : null}
            </div>
          ) : null}

          <label className="lc-book-agree">
            <input type="checkbox" checked={acknowledged} disabled={saving} onChange={(e) => setAcknowledged(e.currentTarget.checked)} />
            <span>예약 내용과 이용 안내를 확인했어요.</span>
          </label>
        </div>
      </div>
      <footer className="lc-detail-footer lc-find__footer">
        <Button asChild variant="appSecondary" className="lc-find__prev">
          <Link href={spaceHref}>이전</Link>
        </Button>
        <Button variant="appPrimary" className="lc-find__next" disabled={!acknowledged} loading={saving} busyLabel="예약하는 중…" onClick={() => void submit()}>예약하기</Button>
      </footer>
    </div>
  );
}

function InfoRow({ icon, label, value, editHref, editLabel }: { icon: string; label: string; value: string; editHref?: string; editLabel?: string }) {
  return (
    <div className="lc-book-info__row">
      <dt><img src={icon} alt="" width={20} height={20} />{label}</dt>
      <dd>
        <span>{value}</span>
        {editHref ? <Link href={editHref} className="lc-book-info__edit lc-focus-ring" aria-label={editLabel}>수정</Link> : null}
      </dd>
    </div>
  );
}
