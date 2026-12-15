import type { Metadata } from 'next';
import { Suspense } from 'react';
import { SpaceStepFromQuery, SpaceStepLoading } from '@/components/book/book-steps';

export const metadata: Metadata = { title: '레슨 공간 선택 | 레슨커넥트AI' };

// Figma 10. 상품이 허용한 레슨실만 보여준다.
export default function Page() {
  return (
    <Suspense fallback={<SpaceStepLoading />}>
      <SpaceStepFromQuery />
    </Suspense>
  );
}
