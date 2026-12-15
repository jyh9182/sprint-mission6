'use client';

import { usePathname } from 'next/navigation';
import { BottomNav, type Tab } from '@/components/app/bottom-nav';

/** 경로 → 선택 탭. 강사 찾기·강사 화면은 `찾기`, 상세에서 이어지는 예약 흐름과 예약 화면은 `예약`. */
function tabOf(pathname: string): Tab | null {
  const path = pathname.replace(/\/+$/, '') || '/';
  if (path === '/') return 'home';
  if (path.startsWith('/find') || path.startsWith('/instructors')) return 'search';
  if (path.startsWith('/book')) return 'bookings';
  return null;
}

/** 태블릿 가로(1024px 이상)에서만 보이는 왼쪽 메뉴. 스마트폰에서는 CSS로 숨긴다. */
export function SideNav() {
  const pathname = usePathname();
  if (pathname.startsWith('/ui-check')) return null;
  return <BottomNav current={tabOf(pathname)} variant="side" />;
}
