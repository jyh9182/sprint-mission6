import type { Metadata } from 'next';
import { InstructorsScreen } from '@/components/app/instructors-screen';

export const metadata: Metadata = { title: '강사 찾기 | 레슨커넥트AI' };

export default function InstructorsPage() {
  return <InstructorsScreen />;
}
