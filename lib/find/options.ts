import type { GenreId, LessonGoalId, SkillLevelId } from '@/lib/bookings/types';

// 강사 찾기(Figma 05 → 02 → 06 → 07) 선택지. 사진은 Figma 원본 시안에서 잘라낸 것이다(public/assets/find).
// Figma의 `기타 악기 / 기타 장르 직접 입력` 타일은 자유 입력을 비교할 데이터가 없어 넣지 않는다.

export interface InstrumentOption {
  id: string;
  label: string;
  image: string;
  /** 카탈로그 상품 instrumentId 중 이 선택과 같은 레슨으로 보는 것. */
  catalogIds: readonly string[];
}

export const INSTRUMENT_OPTIONS: readonly InstrumentOption[] = [
  { id: 'guitar', label: '기타', image: '/assets/find/instrument-guitar.jpg', catalogIds: ['guitar', 'electric-guitar'] },
  { id: 'piano', label: '피아노', image: '/assets/find/instrument-piano.jpg', catalogIds: ['piano', 'jazz-piano'] },
  { id: 'drum', label: '드럼', image: '/assets/find/instrument-drum.jpg', catalogIds: ['drum'] },
  { id: 'bass', label: '베이스', image: '/assets/find/instrument-bass.jpg', catalogIds: ['bass'] },
  { id: 'vocal', label: '보컬', image: '/assets/find/instrument-vocal.jpg', catalogIds: ['vocal'] },
  { id: 'midi', label: '작곡·미디', image: '/assets/find/instrument-midi.jpg', catalogIds: ['midi'] },
  { id: 'violin', label: '바이올린', image: '/assets/find/instrument-violin.jpg', catalogIds: ['violin'] },
  { id: 'sax', label: '색소폰', image: '/assets/find/instrument-sax.jpg', catalogIds: [] },
];

export interface GenreOption { id: GenreId; label: string; image: string }

export const GENRE_OPTIONS: readonly GenreOption[] = [
  { id: 'rock', label: 'Rock', image: '/assets/find/genre-rock.jpg' },
  { id: 'pop', label: 'Pop', image: '/assets/find/genre-pop.jpg' },
  { id: 'jazz', label: 'Jazz', image: '/assets/find/genre-jazz.jpg' },
  { id: 'blues', label: 'Blues', image: '/assets/find/genre-blues.jpg' },
  { id: 'rnb', label: 'R&B', image: '/assets/find/genre-rnb.jpg' },
  { id: 'k-pop', label: 'K-POP', image: '/assets/find/genre-kpop.jpg' },
  { id: 'funk', label: 'Funk', image: '/assets/find/genre-funk.jpg' },
  { id: 'ballad', label: 'Ballad', image: '/assets/find/genre-ballad.jpg' },
  { id: 'indie', label: 'Indie', image: '/assets/find/genre-indie.jpg' },
  { id: 'metal', label: 'Metal', image: '/assets/find/genre-metal.jpg' },
];
export const MAX_GENRES = 3;

export const GOAL_OPTIONS: readonly { id: LessonGoalId; label: string; description: string; image: string }[] = [
  { id: 'hobby', label: '취미로 즐기기', description: '음악으로 채우는 일상', image: '/assets/find/goal-hobby.jpg' },
  { id: 'song', label: '좋아하는 곡 완성하기', description: '한 곡 끝까지 연주하기', image: '/assets/find/goal-song.jpg' },
  { id: 'skill', label: '실력 향상', description: '기본기부터 탄탄하게', image: '/assets/find/goal-skill.jpg' },
  { id: 'pro', label: '입시·전문 준비', description: '목표에 맞춘 집중 레슨', image: '/assets/find/goal-pro.jpg' },
];

export const LEVEL_OPTIONS: readonly { id: SkillLevelId; label: string; description: string; bars: number }[] = [
  { id: 'first', label: '처음 배워요', description: '악기를 처음 시작해요', bars: 1 },
  { id: 'beginner', label: '초급', description: '간단한 연주가 가능해요', bars: 2 },
  { id: 'intermediate', label: '중급', description: '여러 곡을 연주할 수 있어요', bars: 3 },
  { id: 'advanced', label: '고급', description: '전문적인 표현을 배워요', bars: 4 },
];

/** 레슨 지역. 카탈로그 스튜디오 이름의 앞 단어와 같다. */
export const REGION_OPTIONS = [
  { id: 'dongtan', label: '동탄' },
  { id: 'gangnam', label: '강남' },
  { id: 'hongdae', label: '홍대' },
  { id: 'pangyo', label: '판교' },
  { id: 'any', label: '상관없어요' },
] as const;
export type RegionId = (typeof REGION_OPTIONS)[number]['id'];

export const DAY_OPTIONS = [
  { id: 'weekday', label: '평일' },
  { id: 'weekend', label: '주말' },
  { id: 'any', label: '상관없어요' },
] as const;
export type DayId = (typeof DAY_OPTIONS)[number]['id'];

export const BUDGET_OPTIONS = [
  { id: '40000', label: '1회 4만원 이하', max: 40000 },
  { id: '50000', label: '1회 5만원 이하', max: 50000 },
  { id: '60000', label: '1회 6만원 이하', max: 60000 },
  { id: 'any', label: '상관없어요', max: null },
] as const;
export type BudgetId = (typeof BUDGET_OPTIONS)[number]['id'];

/** 현재 카탈로그의 모든 레슨은 저녁 시간대(18:00 시작 ~ 22:00 종료)만 열려 있어 선택지 없이 안내만 한다. */
export const TIME_SLOT_LABEL = '저녁 18:00~22:00';

export const labelOf = <T extends { id: string; label: string }>(options: readonly T[], id: string | null | undefined) =>
  options.find((o) => o.id === id)?.label ?? '';
