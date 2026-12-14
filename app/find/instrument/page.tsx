import type { Metadata } from 'next';
import { InstrumentStep } from '@/components/find/find-steps';

export const metadata: Metadata = { title: '강사 찾기 · 악기 선택 | 레슨커넥트AI' };

export default function Page() {
  return <InstrumentStep />;
}
