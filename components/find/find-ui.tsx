'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

// 강사 찾기 단계 공통 UI — Figma 05·02·06·07 공통 Header(뒤로·진행 표시·n/5), 제목, 안내 박스, 이전/다음 Footer.
// 예약 흐름(Figma 09·10·11, n/3)도 같은 Header·Footer를 `total`·`label`만 바꿔 쓴다.

export const FIND_STEP_COUNT = 5;

export function FindProgress({ step, total = FIND_STEP_COUNT, label = '강사 찾기 진행' }: { step: number; total?: number; label?: string }) {
  return (
    <div className="lc-find-progress" role="progressbar" aria-label={label} aria-valuemin={1} aria-valuemax={total} aria-valuenow={step} aria-valuetext={`${total}단계 중 ${step}단계`}>
      <span className="lc-find-progress__track" aria-hidden="true">
        {Array.from({ length: total }, (_, i) => (
          <span key={i} className="lc-find-progress__dot" data-done={i < step || undefined} data-current={i === step - 1 || undefined} />
        ))}
      </span>
      <span className="lc-find-progress__count" aria-hidden="true"><strong>{step}</strong>/{total}</span>
    </div>
  );
}

export function FindHeader({ step, total, label, backHref, backLabel }: { step: number; total?: number; label?: string; backHref: string; backLabel: string }) {
  const router = useRouter();
  return (
    <header className="lc-find-header">
      <Button variant="ghost" size="icon" className="lc-header__back lc-focus-ring" aria-label={backLabel} onClick={() => router.push(backHref)}>
        <img src="/assets/ui/back.svg" alt="" width={22} height={22} />
      </Button>
      <FindProgress step={step} total={total} label={label} />
    </header>
  );
}

export function FindHint({ title, children }: { title?: string; children: React.ReactNode }) {
  return (
    <div className="lc-find-hint">
      <img src="/assets/ui/sparkle.svg" alt="" width={22} height={22} />
      <p>{title ? <strong>{title}</strong> : null}{children}</p>
    </div>
  );
}

export function FindStep({ step, total, progressLabel, eyebrow, title, description, backHref, backLabel, prevHref, prevLabel = '이전', nextHref, nextLabel = '다음', canNext, ready, children, summary }: {
  step: number;
  total?: number;
  progressLabel?: string;
  eyebrow?: string;
  title: React.ReactNode;
  description: string;
  backHref: string;
  backLabel: string;
  prevHref: string;
  prevLabel?: string;
  nextHref: string;
  nextLabel?: string;
  canNext: boolean;
  ready: boolean;
  children: React.ReactNode;
  summary?: React.ReactNode;
}) {
  const router = useRouter();
  return (
    <div className="lc-app lc-find">
      <div className="lc-app__top">
        <FindHeader step={step} total={total} label={progressLabel} backHref={backHref} backLabel={backLabel} />
      </div>
      <div className="lc-form-viewport lc-find__body">
        <div className="lc-find__intro">
          {eyebrow ? <p className="lc-find__eyebrow">{eyebrow}</p> : null}
          <h1 className="lc-find__title">{title}</h1>
          <p className="lc-find__description">{description}</p>
        </div>
        {/* 스마트폰은 display:contents로 기존 세로 순서 그대로, 태블릿 가로는 오른쪽 열 */}
        <div className="lc-find__main">{children}</div>
        {summary ? <div className="lc-find__summary" aria-live="polite">{summary}</div> : null}
      </div>
      <footer className="lc-detail-footer lc-find__footer">
        <Button asChild variant="appSecondary" className="lc-find__prev">
          <Link href={prevHref}>{prevLabel}</Link>
        </Button>
        <Button variant="appPrimary" className="lc-find__next" disabled={!ready || !canNext} onClick={() => router.push(nextHref)}>{nextLabel}</Button>
      </footer>
    </div>
  );
}

/** 사진 선택 타일. 실제 radio/checkbox 입력을 감싸 키보드·스크린 리더로 선택할 수 있다. */
export function PhotoChoice({ type, name, value, label, description, image, checked, disabled, onChange, layout = 'stack' }: {
  type: 'radio' | 'checkbox';
  name: string;
  value: string;
  label: string;
  description?: string;
  image: string;
  checked: boolean;
  disabled?: boolean;
  onChange: (checked: boolean) => void;
  layout?: 'stack' | 'row';
}) {
  return (
    <label className={cn('lc-choice', `lc-choice--${layout}`)} data-checked={checked || undefined} data-disabled={disabled || undefined}>
      <input className="sr-only" type={type} name={name} value={value} checked={checked} disabled={disabled} onChange={(e) => onChange(e.currentTarget.checked)} />
      <img className="lc-choice__image" src={image} alt="" width={160} height={100} loading="lazy" />
      <span className="lc-choice__text">
        <span className="lc-choice__label">{label}</span>
        {description ? <span className="lc-choice__description">{description}</span> : null}
      </span>
      {checked ? <img className="lc-choice__check" src="/assets/ui/check-circle.svg" alt="" width={24} height={24} /> : null}
    </label>
  );
}

/** 사진 없는 선택 카드(현재 실력·조건). */
export function TextChoice({ type = 'radio', name, value, label, description, icon, checked, onChange }: {
  type?: 'radio' | 'checkbox';
  name: string;
  value: string;
  label: string;
  description?: string;
  icon?: React.ReactNode;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className="lc-choice lc-choice--text" data-checked={checked || undefined}>
      <input className="sr-only" type={type} name={name} value={value} checked={checked} onChange={(e) => onChange(e.currentTarget.checked)} />
      {icon}
      <span className="lc-choice__text">
        <span className="lc-choice__label">{label}</span>
        {description ? <span className="lc-choice__description">{description}</span> : null}
      </span>
      {checked ? <img className="lc-choice__check" src="/assets/ui/check-circle.svg" alt="" width={22} height={22} /> : null}
    </label>
  );
}

export function LevelBars({ level }: { level: number }) {
  return (
    <span className="lc-level-bars" aria-hidden="true">
      {[1, 2, 3, 4].map((n) => <span key={n} data-on={n <= level || undefined} />)}
    </span>
  );
}
