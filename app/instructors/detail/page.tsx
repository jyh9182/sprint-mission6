import type { Metadata } from 'next';
import { Suspense } from 'react';
import { InstructorDetailFromQuery, InstructorDetailLoading } from '@/components/app/instructor-detail-screen';

export const metadata: Metadata = { title: '강사 상세 | 레슨커넥트AI' };

// 정적 export라 상품 ID는 `/instructors/detail?offer=...&from=...` 쿼리로 받고 브라우저에서 읽는다.
export default function InstructorDetailPage() {
  return (
    <Suspense fallback={<InstructorDetailLoading />}>
      <InstructorDetailFromQuery />
    </Suspense>
  );
}
