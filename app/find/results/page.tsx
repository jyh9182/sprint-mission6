import type { Metadata } from 'next';
import { ResultsScreen } from '@/components/find/results-screen';

export const metadata: Metadata = { title: '추천 강사 | 레슨커넥트AI' };

export default function Page() {
  return <ResultsScreen />;
}
