import type { Metadata } from 'next';
import { PreferencesStep } from '@/components/find/find-steps';

export const metadata: Metadata = { title: '강사 찾기 · 레슨 조건 | 레슨커넥트AI' };

export default function Page() {
  return <PreferencesStep />;
}
