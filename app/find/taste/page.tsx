import type { Metadata } from 'next';
import { TasteStep } from '@/components/find/find-steps';

export const metadata: Metadata = { title: '강사 찾기 · 음악 취향 | 레슨커넥트AI' };

export default function Page() {
  return <TasteStep />;
}
