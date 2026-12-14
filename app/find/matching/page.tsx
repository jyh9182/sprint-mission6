import type { Metadata } from 'next';
import { MatchingScreen } from '@/components/find/matching-screen';

export const metadata: Metadata = { title: '강사 찾기 · 맞춤 강사 찾는 중 | 레슨커넥트AI' };

export default function Page() {
  return <MatchingScreen />;
}
