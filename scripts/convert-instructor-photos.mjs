// 가상 강사 10명의 프로필 사진(AI 생성 실사, 실존 인물 아님)을 화면용 WebP로 변환한다.
// 사용: node scripts/convert-instructor-photos.mjs ~/Desktop/instructor-photos public/assets/instructors
// 원본: 파일 이름 = 강사 slug인 2:3 세로 PNG(1024×1536). 원본은 저장소에 두지 않는다.
// sharp는 Next.js가 함께 설치하는 패키지를 그대로 쓴다(별도 의존성 추가 없음).
import { createRequire } from 'node:module';
import { existsSync, mkdirSync } from 'node:fs';
import path from 'node:path';

const require = createRequire(path.join(process.cwd(), 'package.json'));
const sharp = require('sharp');

const [srcDir, outDir] = process.argv.slice(2);
if (!srcDir || !outDir) {
  console.error('사용: node scripts/convert-instructor-photos.mjs <원본 폴더> <출력 폴더>');
  process.exit(1);
}

// 얼굴 중심(원본 너비·높이 대비 비율). 정사각형 아바타 크롭에만 쓴다.
// 사진을 바꾸면 이 값을 다시 확인한다.
const FACES = {
  'choi-yuna': [0.43, 0.22],
  'han-soyul': [0.46, 0.23],
  'jung-hajun': [0.47, 0.18],
  'kang-yerin': [0.52, 0.2],
  'kim-minjun': [0.51, 0.18],
  'lee-seoyeon': [0.54, 0.21],
  'oh-taemin': [0.48, 0.16],
  'park-dohyun': [0.5, 0.17],
  'song-gaeun': [0.535, 0.22],
  'yoon-jaewon': [0.43, 0.21],
};

// 세로 사진: 카드·추천·상세(최대 168×200 CSS px)를 2배 밀도로 덮는 크기.
const PORTRAIT = { width: 480, height: 720 };
// 아바타: 예약 흐름의 48·62px 정사각형을 3배 밀도로 덮는 크기.
const AVATAR = 192;
// 아바타 크롭 한 변(원본 너비 대비). 얼굴이 가운데 오고 어깨선이 살짝 보이는 정도.
const AVATAR_CROP = 0.54;
// 얼굴 중심보다 조금 아래를 크롭 중심으로 둔다(원본 높이 대비).
const AVATAR_DROP = 0.03;

mkdirSync(outDir, { recursive: true });

for (const [slug, [fx, fy]] of Object.entries(FACES)) {
  const src = path.join(srcDir, `${slug}.png`);
  if (!existsSync(src)) {
    console.error(`원본 없음: ${src}`);
    process.exitCode = 1;
    continue;
  }
  const image = sharp(src);
  const { width, height } = await image.metadata();

  await sharp(src)
    .resize(PORTRAIT.width, PORTRAIT.height, { fit: 'cover', position: 'top' })
    .webp({ quality: 78, effort: 6 })
    .toFile(path.join(outDir, `${slug}.webp`));

  const side = Math.round(width * AVATAR_CROP);
  const left = clamp(Math.round(fx * width - side / 2), 0, width - side);
  const top = clamp(Math.round((fy + AVATAR_DROP) * height - side / 2), 0, height - side);
  await sharp(src)
    .extract({ left, top, width: side, height: side })
    .resize(AVATAR, AVATAR)
    .webp({ quality: 80, effort: 6 })
    .toFile(path.join(outDir, `${slug}-avatar.webp`));

  console.log(`${slug}: ${width}×${height} → ${slug}.webp, ${slug}-avatar.webp`);
}

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}
