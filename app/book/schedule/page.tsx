import type { Metadata } from 'next';
import { Suspense } from 'react';
import { ScheduleStepFromQuery, ScheduleStepLoading } from '@/components/book/book-steps';

export const metadata: Metadata = { title: '레슨 일정 선택 | 레슨커넥트AI' };

// Figma 09. 정적 export라 상품은 `?offer=&from=` 쿼리로 받고, 선택값은 브라우저 sessionStorage에만 둔다.
export default function Page() {
  return (
    <Suspense fallback={<ScheduleStepLoading />}>
      <ScheduleStepFromQuery />
    </Suspense>
  );
}
