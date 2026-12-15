import type { Metadata } from 'next';
import { Suspense } from 'react';
import { ConfirmStepFromQuery, ConfirmStepLoading } from '@/components/book/book-confirm-screen';

export const metadata: Metadata = { title: '예약 내용 확인 | 레슨커넥트AI' };

// Figma 11. `예약하기`를 누를 때만 이 브라우저의 LocalStorage 예약 저장소에 쓴다.
export default function Page() {
  return (
    <Suspense fallback={<ConfirmStepLoading />}>
      <ConfirmStepFromQuery />
    </Suspense>
  );
}
