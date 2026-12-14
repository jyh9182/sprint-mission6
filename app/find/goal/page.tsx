import type { Metadata } from 'next';
import { GoalStep } from '@/components/find/find-steps';

export const metadata: Metadata = { title: '강사 찾기 · 목표와 실력 | 레슨커넥트AI' };

export default function Page() {
  return <GoalStep />;
}
