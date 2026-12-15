import type { BookingCatalog, GenreId } from './types';

// 읽기 전용 데모 카탈로그. 강사 10명은 가상 인물이며, 프로필은 AI로 만든 실사 사진이다
// (public/assets/instructors, scripts/convert-instructor-photos.mjs로 변환). 화면에는 실제 서비스처럼 표시하고, 데모라는 안내는 화면 하단 한 줄로만 둔다.
// 기존 v1 ID(김민준·동탄 A~C)는 그대로 두고 강사·공간만 추가했다. 예약은 snapshot을 저장하므로 기존 데이터와 호환된다.
const DONGTAN = ['space-dongtan-a', 'space-dongtan-b', 'space-dongtan-c'];
const GANGNAM = ['space-gangnam-1', 'space-gangnam-2'];
const HONGDAE = ['space-hongdae-drum', 'space-hongdae-ensemble'];
const PANGYO = ['space-pangyo-1', 'space-pangyo-2'];

/** 세로 사진(카드·추천·상세)과 얼굴 크롭(예약 흐름 썸네일). */
const photo = (slug: string) => ({
  photoSrc: `/assets/instructors/${slug}.webp`,
  avatarSrc: `/assets/instructors/${slug}-avatar.webp`,
});
// 레슨실 사진: 동탄은 Figma 10번 화면 사진, 다른 스튜디오는 대표 장비가 보이는 악기 사진을 쓴다.
const ROOM_STUDIO = '/assets/book/room-studio.jpg';
const ROOM_ACOUSTIC = '/assets/book/room-acoustic.jpg';
const find = (slug: string) => `/assets/find/${slug}.jpg`;

const CATALOG_V1: BookingCatalog = deepFreeze<BookingCatalog>({
  version: '1',
  instructors: [
    { id: 'instructor-kim-minjun', name: '김민준', ...photo('kim-minjun'), intro: '좋아하는 곡 한 곡을 끝까지 치는 것부터 시작해요.', bio: '기타를 처음 잡는 분도 좋아하는 곡 한 곡을 끝까지 연주할 수 있도록 코드와 스트로크부터 차근차근 알려드려요. 매 레슨마다 연습할 분량을 정해 혼자서도 이어갈 수 있게 도와드려요.', styleTags: ['친절한', '체계적인', '초보자 환영'], goals: ['hobby', 'song'], levels: ['first', 'beginner'], active: true },
    { id: 'instructor-lee-seoyeon', name: '이서연', ...photo('lee-seoyeon'), intro: '호흡과 발성을 기초부터 차근차근 잡아드려요.', bio: '호흡과 발성의 기초를 잡고, 내 목소리에 맞는 음역과 곡을 함께 찾아요. 녹음으로 변화를 확인하며 한 곡씩 완성해 나가요.', styleTags: ['꼼꼼한', '녹음 피드백', '초보자 환영'], goals: ['hobby', 'song', 'skill'], levels: ['first', 'beginner', 'intermediate'], active: true },
    { id: 'instructor-park-dohyun', name: '박도현', ...photo('park-dohyun'), intro: '메트로놈과 함께 리듬감을 단단하게 만들어요.', bio: '메트로놈과 함께 기본 리듬을 몸에 익히고, 좋아하는 곡의 패턴으로 응용해요. 밴드 합주를 목표로 하는 분께도 맞춰 진행해요.', styleTags: ['에너지 넘치는', '리듬 중심', '합주 준비'], goals: ['hobby', 'skill', 'pro'], levels: ['beginner', 'intermediate', 'advanced'], active: true },
    { id: 'instructor-choi-yuna', name: '최유나', ...photo('choi-yuna'), intro: '악보 읽기가 처음이어도 괜찮아요. 손 모양부터 함께해요.', bio: '악보 읽기와 손 모양부터 시작해 클래식·뉴에이지 곡을 차근차근 완성해요. 입시를 준비하는 분은 곡 해석과 무대 연습까지 함께해요.', styleTags: ['차분한', '기초 탄탄', '입시 대비'], goals: ['song', 'skill', 'pro'], levels: ['first', 'beginner', 'intermediate', 'advanced'], active: true },
    { id: 'instructor-jung-hajun', name: '정하준', ...photo('jung-hajun'), intro: '그루브를 몸으로 익히는 베이스 레슨이에요.', bio: '베이스 라인을 듣고 따라 치는 연습으로 그루브를 몸에 익혀요. 펑크·재즈·R&B 곡으로 손가락 주법과 슬랩까지 단계별로 배워요.', styleTags: ['그루브 중심', '실전 위주', '친절한'], goals: ['hobby', 'skill'], levels: ['beginner', 'intermediate'], active: true },
    { id: 'instructor-han-soyul', name: '한소율', ...photo('han-soyul'), intro: '바른 자세와 음정 연습으로 기본기를 다져요.', bio: '바른 자세와 활 쓰기, 음정 연습으로 기본기를 다져요. 연습곡과 소품을 번갈아 다루며 꾸준히 실력을 쌓아요.', styleTags: ['차분한', '체계적인', '기본기 중심'], goals: ['skill', 'pro'], levels: ['first', 'beginner', 'intermediate', 'advanced'], active: true },
    { id: 'instructor-yoon-jaewon', name: '윤재원', ...photo('yoon-jaewon'), intro: '코드 보이싱과 즉흥 연주를 함께 연습해요.', bio: '코드 보이싱과 스케일로 재즈의 언어를 익히고, 스탠더드 곡으로 즉흥 연주를 연습해요. 클래식 피아노를 배운 분의 재즈 입문도 도와드려요.', styleTags: ['이론과 실전', '즉흥 연주', '중급 이상'], goals: ['skill', 'pro'], levels: ['intermediate', 'advanced'], active: true },
    { id: 'instructor-kang-yerin', name: '강예린', ...photo('kang-yerin'), intro: '가볍게 들고 다니며 노래와 함께 즐기는 레슨이에요.', bio: '가볍게 들고 다니며 노래와 함께 즐기는 우쿨렐레 레슨이에요. 첫 시간부터 쉬운 코드로 한 곡을 함께 불러요.', styleTags: ['즐거운', '부담 없는', '초보자 환영'], goals: ['hobby', 'song'], levels: ['first', 'beginner'], active: true },
    { id: 'instructor-oh-taemin', name: '오태민', ...photo('oh-taemin'), intro: '톤 메이킹과 속주 연습을 단계별로 안내해요.', bio: '이펙터로 내 톤을 만들고, 리프와 속주를 단계별로 연습해요. 메탈·록 곡을 목표 템포까지 끌어올리는 연습법을 알려드려요.', styleTags: ['톤 메이킹', '테크닉 중심', '합주 준비'], goals: ['song', 'skill', 'pro'], levels: ['beginner', 'intermediate', 'advanced'], active: true },
    { id: 'instructor-song-gaeun', name: '송가은', ...photo('song-gaeun'), intro: '첫 곡을 직접 만들고 완성하는 과정을 함께해요.', bio: 'DAW 기초부터 비트 만들기, 편곡과 믹싱까지 첫 곡을 직접 완성하는 과정을 함께해요. 만든 곡은 레슨마다 피드백해 드려요.', styleTags: ['프로젝트형', '작곡 입문', '피드백 꼼꼼'], goals: ['hobby', 'song', 'pro'], levels: ['first', 'beginner', 'intermediate'], active: true },
  ],
  offers: [
    { id: 'offer-kim-guitar-60', instructorId: 'instructor-kim-minjun', instrumentId: 'guitar', instrumentLabel: '기타', genres: ['rock', 'blues'], durationMinutes: 60, examplePriceKRW: 50000, allowedSpaceIds: DONGTAN, active: true },
    { id: 'offer-lee-vocal-60', instructorId: 'instructor-lee-seoyeon', instrumentId: 'vocal', instrumentLabel: '보컬', genres: ['pop', 'ballad', 'rnb'], durationMinutes: 60, examplePriceKRW: 60000, allowedSpaceIds: GANGNAM, active: true },
    { id: 'offer-park-drum-60', instructorId: 'instructor-park-dohyun', instrumentId: 'drum', instrumentLabel: '드럼', genres: ['rock', 'funk', 'metal'], durationMinutes: 60, examplePriceKRW: 55000, allowedSpaceIds: HONGDAE, active: true },
    { id: 'offer-choi-piano-60', instructorId: 'instructor-choi-yuna', instrumentId: 'piano', instrumentLabel: '피아노', genres: ['classical', 'new-age'], durationMinutes: 60, examplePriceKRW: 55000, allowedSpaceIds: PANGYO, active: true },
    { id: 'offer-jung-bass-60', instructorId: 'instructor-jung-hajun', instrumentId: 'bass', instrumentLabel: '베이스', genres: ['funk', 'jazz', 'rnb'], durationMinutes: 60, examplePriceKRW: 50000, allowedSpaceIds: HONGDAE, active: true },
    { id: 'offer-han-violin-60', instructorId: 'instructor-han-soyul', instrumentId: 'violin', instrumentLabel: '바이올린', genres: ['classical'], durationMinutes: 60, examplePriceKRW: 65000, allowedSpaceIds: PANGYO, active: true },
    { id: 'offer-yoon-jazzpiano-60', instructorId: 'instructor-yoon-jaewon', instrumentId: 'jazz-piano', instrumentLabel: '재즈 피아노', genres: ['jazz', 'blues'], durationMinutes: 60, examplePriceKRW: 60000, allowedSpaceIds: ['space-gangnam-1', 'space-pangyo-1'], active: true },
    { id: 'offer-kang-ukulele-60', instructorId: 'instructor-kang-yerin', instrumentId: 'ukulele', instrumentLabel: '우쿨렐레', genres: ['pop', 'indie'], durationMinutes: 60, examplePriceKRW: 40000, allowedSpaceIds: DONGTAN, active: true },
    { id: 'offer-oh-electric-60', instructorId: 'instructor-oh-taemin', instrumentId: 'electric-guitar', instrumentLabel: '일렉 기타', genres: ['metal', 'rock'], durationMinutes: 60, examplePriceKRW: 55000, allowedSpaceIds: ['space-hongdae-ensemble', 'space-dongtan-a', 'space-dongtan-b'], active: true },
    { id: 'offer-song-midi-60', instructorId: 'instructor-song-gaeun', instrumentId: 'midi', instrumentLabel: '미디 작곡', genres: ['edm', 'k-pop'], durationMinutes: 60, examplePriceKRW: 70000, allowedSpaceIds: ['space-gangnam-2'], active: true },
  ],
  spaces: [
    { id: 'space-dongtan-a', studioName: '동탄 스튜디오', roomName: 'A 레슨실', equipmentLabels: ['기타', '앰프'], photoSrc: ROOM_STUDIO, active: true },
    { id: 'space-dongtan-b', studioName: '동탄 스튜디오', roomName: 'B 레슨실', equipmentLabels: ['기타', '앰프'], photoSrc: ROOM_ACOUSTIC, active: true },
    { id: 'space-dongtan-c', studioName: '동탄 스튜디오', roomName: 'C 레슨실', equipmentLabels: ['기타'], photoSrc: ROOM_STUDIO, active: true },
    { id: 'space-gangnam-1', studioName: '강남 스튜디오', roomName: '1번 룸', equipmentLabels: ['피아노', '마이크'], photoSrc: find('instrument-piano'), active: true },
    { id: 'space-gangnam-2', studioName: '강남 스튜디오', roomName: '2번 룸', equipmentLabels: ['마이크', '모니터 스피커', '미디 키보드'], photoSrc: find('instrument-midi'), active: true },
    { id: 'space-hongdae-drum', studioName: '홍대 스튜디오', roomName: '드럼 룸', equipmentLabels: ['드럼', '베이스 앰프'], photoSrc: find('instrument-drum'), active: true },
    { id: 'space-hongdae-ensemble', studioName: '홍대 스튜디오', roomName: '합주실', equipmentLabels: ['드럼', '기타 앰프', '베이스 앰프'], photoSrc: find('instrument-bass'), active: true },
    { id: 'space-pangyo-1', studioName: '판교 스튜디오', roomName: '연습실 1', equipmentLabels: ['그랜드 피아노'], photoSrc: find('instrument-piano'), active: true },
    { id: 'space-pangyo-2', studioName: '판교 스튜디오', roomName: '연습실 2', equipmentLabels: ['업라이트 피아노', '보면대'], photoSrc: find('instrument-violin'), active: true },
  ],
  demoStartTimes: ['18:00', '19:00', '20:00', '21:00'],
});

/** 장르 표시 레이블. 예약 snapshot의 장르 ID를 화면에 보여줄 때만 쓴다. */
export const GENRE_LABELS: Readonly<Record<GenreId, string>> = Object.freeze({
  rock: 'Rock',
  pop: 'Pop',
  jazz: 'Jazz',
  blues: 'Blues',
  rnb: 'R&B',
  'k-pop': 'K-Pop',
  funk: 'Funk',
  ballad: 'Ballad',
  indie: 'Indie',
  metal: 'Metal',
  classical: 'Classical',
  'new-age': 'New Age',
  edm: 'EDM',
});

export const SEED_OFFER_ID = 'offer-kim-guitar-60';
export const SEED_SPACE_ID = 'space-dongtan-a';
export const SEED_START_TIME = '19:00';
export const SEED_DAYS_AHEAD = 7;

export function getBookingCatalog(): BookingCatalog {
  return CATALOG_V1;
}

function deepFreeze<T>(value: T): T {
  if (value && typeof value === 'object') {
    for (const child of Object.values(value)) deepFreeze(child);
    Object.freeze(value);
  }
  return value;
}
