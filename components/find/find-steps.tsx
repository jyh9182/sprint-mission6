'use client';

import { FindHint, FindStep, LevelBars, PhotoChoice, TextChoice } from '@/components/find/find-ui';
import { FIND_HREFS, HOME_HREF } from '@/lib/bookings/routes';
import {
  BUDGET_OPTIONS, DAY_OPTIONS, GENRE_OPTIONS, GOAL_OPTIONS, INSTRUMENT_OPTIONS, LEVEL_OPTIONS, MAX_GENRES, REGION_OPTIONS,
  TIME_SLOT_LABEL, labelOf,
} from '@/lib/find/options';
import { stepDone } from '@/lib/find/state';
import { useFindSelection } from '@/lib/find/use-find-selection';

// 강사 찾기 1~4단계. Figma 05_Instrument_Selection(1/5) → 02_Music_Taste(2/5) → 06_Lesson_Goal_Skill(3/5) → 07_Lesson_Preferences(4/5).
// 선택 전에는 다음 버튼이 비활성이고, 선택값은 sessionStorage에 저장돼 뒤로 와도 유지된다.

/** 1/5 악기 — Figma 05 (112:299) */
export function InstrumentStep() {
  const { selection, ready, update } = useFindSelection();
  const selected = INSTRUMENT_OPTIONS.find((o) => o.id === selection.instrument);
  return (
    <FindStep
      step={1}
      eyebrow="취향에 맞는 레슨 찾기"
      title={<>어떤 악기를<br />배우고 싶으세요?</>}
      description="배우고 싶은 레슨 분야를 하나 선택해주세요."
      backHref={HOME_HREF} backLabel="홈으로 돌아가기" prevHref={HOME_HREF}
      nextHref={FIND_HREFS.taste} canNext={stepDone.instrument(selection)} ready={ready}
      summary={<p className="lc-find__selected"><span>선택한 악기</span><strong>{selected ? `${selected.label} ✓` : '아직 선택하지 않았어요'}</strong></p>}
    >
      <fieldset className="lc-choice-grid lc-choice-grid--3">
        <legend className="sr-only">배우고 싶은 악기</legend>
        {INSTRUMENT_OPTIONS.map((o) => (
          <PhotoChoice key={o.id} type="radio" name="instrument" value={o.id} label={o.label} image={o.image}
            checked={selection.instrument === o.id} onChange={() => update({ instrument: o.id })} />
        ))}
      </fieldset>
      <FindHint title="악기 선택이 맞춤 레슨의 시작이에요">취향과 목표까지 함께 살펴보고<br />잘 맞는 선생님을 찾아드릴게요.</FindHint>
    </FindStep>
  );
}

/** 2/5 음악 취향 — Figma 02 (42:136). 최대 3개 */
export function TasteStep() {
  const { selection, ready, update } = useFindSelection();
  const full = selection.genres.length >= MAX_GENRES;
  return (
    <FindStep
      step={2}
      title="어떤 음악을 좋아하세요?"
      description={`좋아하는 음악 장르를 최대 ${MAX_GENRES}개까지 선택해주세요.`}
      backHref={FIND_HREFS.instrument} backLabel="이전 단계로" prevHref={FIND_HREFS.instrument}
      nextHref={FIND_HREFS.goal} canNext={stepDone.taste(selection)} ready={ready}
    >
      <fieldset className="lc-choice-grid lc-choice-grid--3 lc-choice-grid--genre">
        <legend className="sr-only">좋아하는 음악 장르 (최대 {MAX_GENRES}개)</legend>
        {GENRE_OPTIONS.map((o) => {
          const checked = selection.genres.includes(o.id);
          return (
            <PhotoChoice key={o.id} type="checkbox" name="genre" value={o.id} label={o.label} image={o.image} checked={checked}
              disabled={!checked && full}
              onChange={(on) => update({ genres: on ? [...selection.genres, o.id] : selection.genres.filter((g) => g !== o.id) })} />
          );
        })}
      </fieldset>
      <div className="lc-find-hint lc-find-hint--count">
        <img src="/assets/ui/sparkle.svg" alt="" width={22} height={22} />
        <p>선택한 취향을 바탕으로<br />회원님과 잘 맞는 강사를 추천해드려요.</p>
        <strong className="lc-find-hint__count" aria-live="polite">{selection.genres.length}/{MAX_GENRES} 선택</strong>
      </div>
    </FindStep>
  );
}

/** 3/5 목표·실력 — Figma 06 (124:405) */
export function GoalStep() {
  const { selection, ready, update } = useFindSelection();
  return (
    <FindStep
      step={3}
      eyebrow="나의 속도에 맞는 수업"
      title={<>어떤 목표로<br />배우고 싶으세요?</>}
      description="목표와 현재 실력을 하나씩 선택해주세요."
      backHref={FIND_HREFS.taste} backLabel="이전 단계로" prevHref={FIND_HREFS.taste}
      nextHref={FIND_HREFS.preferences} canNext={stepDone.goal(selection)} ready={ready}
    >
      <fieldset className="lc-find-group">
        <legend className="lc-find-group__head"><span>레슨 목표</span><span className="lc-find-group__note">1개 선택</span></legend>
        <div className="lc-choice-grid lc-choice-grid--2">
          {GOAL_OPTIONS.map((o) => (
            <PhotoChoice key={o.id} type="radio" name="goal" value={o.id} label={o.label} description={o.description} image={o.image}
              checked={selection.goal === o.id} onChange={() => update({ goal: o.id })} />
          ))}
        </div>
      </fieldset>
      <fieldset className="lc-find-group">
        <legend className="lc-find-group__head"><span>현재 실력</span><span className="lc-find-group__note">1개 선택</span></legend>
        <div className="lc-choice-grid lc-choice-grid--2">
          {LEVEL_OPTIONS.map((o) => (
            <TextChoice key={o.id} name="level" value={o.id} label={o.label} description={o.description} icon={<LevelBars level={o.bars} />}
              checked={selection.level === o.id} onChange={() => update({ level: o.id })} />
          ))}
        </div>
      </fieldset>
      <FindHint title="처음이어도 괜찮아요">기초부터 천천히, 나의 속도에 맞는<br />수업을 함께 찾아드릴게요.</FindHint>
    </FindStep>
  );
}

/** 4/5 조건 — Figma 07 (136:537). Figma의 `변경 >` 시트 대신 카드 안에서 바로 고른다. */
export function PreferencesStep() {
  const { selection, ready, update } = useFindSelection();
  return (
    <FindStep
      step={4}
      eyebrow="나에게 맞는 일정과 공간"
      title={<>어떤 조건으로<br />레슨하고 싶으세요?</>}
      description="레슨 지역과 요일, 예산을 알려주세요."
      backHref={FIND_HREFS.goal} backLabel="이전 단계로" prevHref={FIND_HREFS.goal}
      nextHref={FIND_HREFS.matching} nextLabel="맞춤 강사 찾기" canNext={stepDone.preferences(selection)} ready={ready}
    >
      <PreferenceCard icon="/assets/ui/location.svg" title="레슨 지역" value={labelOf(REGION_OPTIONS, selection.region)}>
        <ChipGroup name="region" legend="레슨 지역" options={REGION_OPTIONS} value={selection.region} onChange={(id) => update({ region: id as typeof selection.region })} />
      </PreferenceCard>
      <PreferenceCard icon="/assets/ui/calendar.svg" title="희망 요일" value={labelOf(DAY_OPTIONS, selection.days)}>
        <ChipGroup name="days" legend="희망 요일" options={DAY_OPTIONS} value={selection.days} onChange={(id) => update({ days: id as typeof selection.days })} />
      </PreferenceCard>
      <PreferenceCard icon="/assets/ui/clock.svg" title="희망 시간대" value={TIME_SLOT_LABEL}>
        <p className="lc-pref__note">지금은 모든 레슨이 저녁 시간대에 열려요.</p>
      </PreferenceCard>
      <PreferenceCard icon="/assets/ui/wallet.svg" title="예산" value={labelOf(BUDGET_OPTIONS, selection.budget)}>
        <ChipGroup name="budget" legend="예산" options={BUDGET_OPTIONS} value={selection.budget} onChange={(id) => update({ budget: id as typeof selection.budget })} />
        <p className="lc-pref__note">60분 레슨 1회 기준 · 공간·악기 이용 포함</p>
      </PreferenceCard>
      <FindHint>선택한 조건을 바탕으로<br />나에게 맞는 강사를 찾아드려요.</FindHint>
    </FindStep>
  );
}

function PreferenceCard({ icon, title, value, children }: { icon: string; title: string; value: string; children: React.ReactNode }) {
  return (
    <section className="lc-pref" aria-label={title}>
      <div className="lc-pref__head">
        <img src={icon} alt="" width={20} height={20} />
        <h2 className="lc-pref__title">{title}</h2>
      </div>
      <p className="lc-pref__value">{value || '선택해주세요'}</p>
      {children}
    </section>
  );
}

function ChipGroup({ name, legend, options, value, onChange }: { name: string; legend: string; options: readonly { id: string; label: string }[]; value: string | null; onChange: (id: string) => void }) {
  return (
    <fieldset className="lc-pref__chips">
      <legend className="sr-only">{legend}</legend>
      {options.map((o) => (
        <label key={o.id} className="lc-pref__chip" data-checked={value === o.id || undefined}>
          <input className="sr-only" type="radio" name={name} value={o.id} checked={value === o.id} onChange={() => onChange(o.id)} />
          {o.label}
        </label>
      ))}
    </fieldset>
  );
}
