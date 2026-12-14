import { selectableOffers, selectableSpaces, formatPrice } from '@/lib/bookings/form';
import { GENRE_LABELS } from '@/lib/bookings/catalog';
import type { BookingCatalog, InstructorReference, LessonOfferReference } from '@/lib/bookings/types';
import { BUDGET_OPTIONS, GOAL_OPTIONS, INSTRUMENT_OPTIONS, LEVEL_OPTIONS, REGION_OPTIONS } from './options';
import type { FindSelection } from './state';

// 맞춤 비교. 사용자가 고른 값과 카탈로그 값이 실제로 겹치는 항목만 점수와 이유로 만든다.
// Figma의 `AI 매칭 94%`처럼 근거 없는 백분율은 만들지 않는다. 희망 요일은 강사 일정 데이터가 없어 비교하지 않는다.

export interface MatchResult {
  offer: LessonOfferReference;
  instructor: InstructorReference;
  score: number;
  instrumentMatch: boolean;
  genreMatches: string[];
  /** 화면에 보여줄 일치 이유(중요한 순서). */
  reasons: string[];
  /** 카드 배지 문구. 예: `기타 · 취향 2개 일치` */
  badge: string;
}

const WEIGHT = { instrument: 4, genre: 2, region: 1, budget: 1, goal: 1, level: 1 } as const;

export function matchOffer(catalog: BookingCatalog, offer: LessonOfferReference, instructor: InstructorReference, s: FindSelection): MatchResult {
  const instrumentOption = INSTRUMENT_OPTIONS.find((o) => o.id === s.instrument);
  const instrumentMatch = Boolean(instrumentOption?.catalogIds.includes(offer.instrumentId));
  const genreMatches = offer.genres.filter((g) => s.genres.includes(g)).map((g) => GENRE_LABELS[g]);
  const region = REGION_OPTIONS.find((r) => r.id === s.region);
  const studios = selectableSpaces(catalog, offer.id).map((sp) => sp.studioName);
  const regionMatch = Boolean(region && region.id !== 'any' && studios.some((name) => name.startsWith(region.label)));
  const budgetMax = BUDGET_OPTIONS.find((b) => b.id === s.budget)?.max;
  const budgetMatch = typeof budgetMax === 'number' && offer.examplePriceKRW <= budgetMax;
  const goalMatch = s.goal !== null && instructor.goals.includes(s.goal);
  const levelMatch = s.level !== null && instructor.levels.includes(s.level);

  const reasons: string[] = [];
  if (genreMatches.length) reasons.push(`${genreMatches.join('·')} 취향 일치`);
  if (instrumentMatch) reasons.push(`${offer.instrumentLabel} 레슨 전문`);
  if (levelMatch) reasons.push(s.level === 'first' ? '처음 배우는 분 환영' : `${LEVEL_OPTIONS.find((l) => l.id === s.level)!.label} 수강생 환영`);
  if (goalMatch) reasons.push(`${GOAL_OPTIONS.find((g) => g.id === s.goal)!.label} 목표 레슨`);
  if (regionMatch) reasons.push(`${region!.label} 지역 레슨 가능`);
  if (budgetMatch) reasons.push(`예산 안의 레슨(1회 ${formatPrice(offer.examplePriceKRW)})`);

  const score =
    (instrumentMatch ? WEIGHT.instrument : 0) + genreMatches.length * WEIGHT.genre + (regionMatch ? WEIGHT.region : 0) +
    (budgetMatch ? WEIGHT.budget : 0) + (goalMatch ? WEIGHT.goal : 0) + (levelMatch ? WEIGHT.level : 0);
  const badge = [instrumentMatch ? offer.instrumentLabel : null, genreMatches.length ? `취향 ${genreMatches.length}개 일치` : null]
    .filter(Boolean).join(' · ') || '조건 일부 일치';
  return { offer, instructor, score, instrumentMatch, genreMatches, reasons, badge };
}

/** 점수 높은 순. 같으면 카탈로그 순서. 점수가 0인 강사는 추천하지 않는다. */
export function recommend(catalog: BookingCatalog, s: FindSelection): MatchResult[] {
  return selectableOffers(catalog)
    .flatMap(({ offer }) => {
      const instructor = catalog.instructors.find((i) => i.id === offer.instructorId);
      return instructor ? [matchOffer(catalog, offer, instructor, s)] : [];
    })
    .map((r, index) => ({ r, index }))
    .filter(({ r }) => r.score > 0)
    .sort((a, b) => b.r.score - a.r.score || a.index - b.index)
    .map(({ r }) => r);
}

export const RECOMMEND_COUNT = 3;
