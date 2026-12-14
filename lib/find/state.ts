import { GENRE_IDS, LESSON_GOAL_IDS, SKILL_LEVEL_IDS, type GenreId, type LessonGoalId, type SkillLevelId } from '@/lib/bookings/types';
import { BUDGET_OPTIONS, DAY_OPTIONS, INSTRUMENT_OPTIONS, MAX_GENRES, REGION_OPTIONS, type BudgetId, type DayId, type RegionId } from './options';

// 강사 찾기 선택값. 예약 데이터와 섞지 않도록 sessionStorage의 별도 키에 저장한다(탭을 닫으면 사라진다).
// 저장값은 읽을 때마다 허용값으로 다시 거른다. 손상된 값은 버리고 빈 선택으로 시작한다.

export const FIND_STORAGE_KEY = 'lessonconnect:find:v1';

export interface FindSelection {
  instrument: string | null;
  genres: GenreId[];
  goal: LessonGoalId | null;
  level: SkillLevelId | null;
  region: RegionId | null;
  days: DayId | null;
  budget: BudgetId | null;
}

export const EMPTY_SELECTION: FindSelection = Object.freeze({
  instrument: null, genres: [], goal: null, level: null, region: null, days: null, budget: null,
}) as FindSelection;

const pick = <T extends string>(allowed: readonly T[], value: unknown): T | null =>
  typeof value === 'string' && (allowed as readonly string[]).includes(value) ? (value as T) : null;

export function sanitizeSelection(raw: unknown): FindSelection {
  if (!raw || typeof raw !== 'object') return EMPTY_SELECTION;
  const v = raw as Record<string, unknown>;
  const genres = Array.isArray(v.genres)
    ? [...new Set(v.genres.filter((g): g is GenreId => (GENRE_IDS as readonly unknown[]).includes(g)))].slice(0, MAX_GENRES)
    : [];
  return {
    instrument: pick(INSTRUMENT_OPTIONS.map((o) => o.id), v.instrument),
    genres,
    goal: pick(LESSON_GOAL_IDS, v.goal),
    level: pick(SKILL_LEVEL_IDS, v.level),
    region: pick(REGION_OPTIONS.map((o) => o.id), v.region),
    days: pick(DAY_OPTIONS.map((o) => o.id), v.days),
    budget: pick(BUDGET_OPTIONS.map((o) => o.id), v.budget),
  };
}

/** 단계별 완료 여부. 다음 단계 버튼 활성화와 결과 화면 진입 판단에 쓴다. */
export const stepDone = {
  instrument: (s: FindSelection) => s.instrument !== null,
  taste: (s: FindSelection) => s.genres.length > 0,
  goal: (s: FindSelection) => s.goal !== null && s.level !== null,
  preferences: (s: FindSelection) => s.region !== null && s.days !== null && s.budget !== null,
};

export function isComplete(s: FindSelection): boolean {
  return stepDone.instrument(s) && stepDone.taste(s) && stepDone.goal(s) && stepDone.preferences(s);
}

export function readSelection(storage: Pick<Storage, 'getItem'>): FindSelection {
  try {
    const raw = storage.getItem(FIND_STORAGE_KEY);
    return raw ? sanitizeSelection(JSON.parse(raw)) : EMPTY_SELECTION;
  } catch {
    return EMPTY_SELECTION;
  }
}
