import type { Metadata } from 'next';
import { Suspense } from 'react';
import { BookCompleteFromQuery, BookCompleteLoading } from '@/components/book/book-complete-screen';

export const metadata: Metadata = { title: '예약 완료 | 레슨커넥트AI' };

// Figma 12. 저장된 예약을 `?id=`로 다시 읽어 보여준다.
export default function Page() {
  return (
    <Suspense fallback={<BookCompleteLoading />}>
      <BookCompleteFromQuery />
    </Suspense>
  );
}
