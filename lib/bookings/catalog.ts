import type { BookingCatalog, GenreId } from './types';

// 읽기 전용 데모 카탈로그. 강사 10명은 가상 인물이며, 프로필 이미지는 코드로 만든 일러스트다
// (public/assets/instructors). 화면에는 실제 서비스처럼 표시하고, 데모라는 안내는 화면 하단 한 줄로만 둔다.
// 기존 v1 ID(김민준·동탄 A~C)는 그대로 두고 강사·공간만 추가했다. 예약은 snapshot을 저장하므로 기존 데이터와 호환된다.
const DONGTAN = ['space-dongtan-a', 'space-dongtan-b', 'space-dongtan-c'];
const GANGNAM = ['space-gangnam-1', 'space-gangnam-2'];
const HONGDAE = ['space-hongdae-drum', 'space-hongdae-ensemble'];
const PANGYO = ['space-pangyo-1', 'space-pangyo-2'];

const photo = (slug: string) => `/assets/instructors/${slug}.svg`;

const CATALOG_V1: BookingCatalog = deepFreeze({
  version: '1',
  instructors: [
    { id: 'instructor-kim-minjun', name: '김민준', photoSrc: photo('kim-minjun'), intro: '좋아하는 곡 한 곡을 끝까지 치는 것부터 시작해요.', active: true },
    { id: 'instructor-lee-seoyeon', name: '이서연', photoSrc: photo('lee-seoyeon'), intro: '호흡과 발성을 기초부터 차근차근 잡아드려요.', active: true },
    { id: 'instructor-park-dohyun', name: '박도현', photoSrc: photo('park-dohyun'), intro: '메트로놈과 함께 리듬감을 단단하게 만들어요.', active: true },
    { id: 'instructor-choi-yuna', name: '최유나', photoSrc: photo('choi-yuna'), intro: '악보 읽기가 처음이어도 괜찮아요. 손 모양부터 함께해요.', active: true },
    { id: 'instructor-jung-hajun', name: '정하준', photoSrc: photo('jung-hajun'), intro: '그루브를 몸으로 익히는 베이스 레슨이에요.', active: true },
    { id: 'instructor-han-soyul', name: '한소율', photoSrc: photo('han-soyul'), intro: '바른 자세와 음정 연습으로 기본기를 다져요.', active: true },
    { id: 'instructor-yoon-jaewon', name: '윤재원', photoSrc: photo('yoon-jaewon'), intro: '코드 보이싱과 즉흥 연주를 함께 연습해요.', active: true },
    { id: 'instructor-kang-yerin', name: '강예린', photoSrc: photo('kang-yerin'), intro: '가볍게 들고 다니며 노래와 함께 즐기는 레슨이에요.', active: true },
    { id: 'instructor-oh-taemin', name: '오태민', photoSrc: photo('oh-taemin'), intro: '톤 메이킹과 속주 연습을 단계별로 안내해요.', active: true },
    { id: 'instructor-song-gaeun', name: '송가은', photoSrc: photo('song-gaeun'), intro: '첫 곡을 직접 만들고 완성하는 과정을 함께해요.', active: true },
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
    { id: 'space-dongtan-a', studioName: '동탄 스튜디오', roomName: 'A 레슨실', equipmentLabels: ['기타', '앰프'], active: true },
    { id: 'space-dongtan-b', studioName: '동탄 스튜디오', roomName: 'B 레슨실', equipmentLabels: ['기타', '앰프'], active: true },
    { id: 'space-dongtan-c', studioName: '동탄 스튜디오', roomName: 'C 레슨실', equipmentLabels: ['기타'], active: true },
    { id: 'space-gangnam-1', studioName: '강남 스튜디오', roomName: '1번 룸', equipmentLabels: ['피아노', '마이크'], active: true },
    { id: 'space-gangnam-2', studioName: '강남 스튜디오', roomName: '2번 룸', equipmentLabels: ['마이크', '모니터 스피커', '미디 키보드'], active: true },
    { id: 'space-hongdae-drum', studioName: '홍대 스튜디오', roomName: '드럼 룸', equipmentLabels: ['드럼', '베이스 앰프'], active: true },
    { id: 'space-hongdae-ensemble', studioName: '홍대 스튜디오', roomName: '합주실', equipmentLabels: ['드럼', '기타 앰프', '베이스 앰프'], active: true },
    { id: 'space-pangyo-1', studioName: '판교 스튜디오', roomName: '연습실 1', equipmentLabels: ['그랜드 피아노'], active: true },
    { id: 'space-pangyo-2', studioName: '판교 스튜디오', roomName: '연습실 2', equipmentLabels: ['업라이트 피아노', '보면대'], active: true },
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
