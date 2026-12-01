import { useState } from 'react';
import type { ReactNode } from 'react';
import type { SafetyAlert, SafetyResult, SafetyWho } from '../api/management';

type SafetyCombo = SafetyResult['combo'][number];
import { ChevronRightIcon, InfoIcon, PillIcon } from './Icons';

/* alerts[].type(백엔드 값) → 화면 표시명 */
const SELF_TYPES: Record<string, string> = { 임부금기: '임부금기', 특정연령대금기: '특정연령대금기', 고령자주의: '고령자주의' };
const USAGE_TYPES: Record<string, string> = { 용량주의: '용량주의', 분할주의: '서방정분할주의' };

/** alerts[].type → 화면 표시명 (알 수 없는 type은 서버 값 그대로) */
export const alertLabel = (type: string) => SELF_TYPES[type] ?? USAGE_TYPES[type] ?? type;

/* ------------------------------ UI 조각 ------------------------------ */

function Section({ title, desc, note, children }: { title: string; desc: string; note?: string; children: ReactNode }) {
  return (
    <section className="space-y-2.5">
      <div className="px-1">
        <h2 className="text-[15px] font-bold text-[#222222]">{title}</h2>
        {note && <p className="text-[12px] font-semibold text-[#9C503C] mt-0.5">{note}</p>}
        <p className="text-[12px] text-[#6B7280] mt-0.5">{desc}</p>
      </div>
      {children}
    </section>
  );
}

export function WarningCard({ type, children }: { type: string; children: ReactNode }) {
  return (
    <div className="bg-white rounded-3xl p-4 shadow-sm space-y-3">
      <div className="flex items-center gap-2">
        <div className="w-2 h-2 rounded-full bg-[#E07A5F]" />
        <span className="text-[14px] font-bold text-[#222222]">{type}</span>
      </div>
      {children}
    </div>
  );
}

const STRENGTH_UNITS: Record<string, string> = {
  밀리그램: 'mg', mg: 'mg',
  마이크로그램: 'mcg', mcg: 'mcg', μg: 'mcg', µg: 'mcg',
  그램: 'g', g: 'g',
};

function hasSameStrength(name: string, spec: string): boolean {
  // Only an entire, standalone strength can be redundant. Keep specs with extra information.
  const strength = /^(\d+(?:\.\d+)?)\s*(밀리그램|마이크로그램|그램|mcg|mg|μg|µg|g)$/i.exec(spec.trim());
  if (!strength) return false;
  const [, amount, unit] = strength;
  const matches = [...name.matchAll(/(?<![\d.,])(\d+(?:\.\d+)?)\s*(밀리그램|마이크로그램|그램|mcg|mg|μg|µg|g)(?![a-z가-힣\d])/gi)];
  if (matches.length !== 1) return false;
  const [match] = matches;
  const [token, nameAmount, nameUnit] = match;
  const before = name.slice(0, match.index).trimEnd();
  const after = name.slice(match.index + token.length).trimStart();
  if (/[\/＋+×·~\-]$/.test(before) || /^[\/＋+×·~\-]/.test(after)) return false;
  return nameAmount === amount && STRENGTH_UNITS[nameUnit.toLowerCase()] === STRENGTH_UNITS[unit.toLowerCase()];
}

export function DrugChip({ drug, note, wrap = false }: { drug: SafetyWho; note?: string; wrap?: boolean }) {
  const showSpec = drug.spec && !hasSameStrength(drug.name, drug.spec);
  return (
    <div className="min-w-0 bg-[#FFF3F0] rounded-2xl px-3 py-2 border border-[#E07A5F]/20">
      <div className="flex min-w-0 items-start gap-1.5">
        <PillIcon size={13} className="mt-[3px] flex-shrink-0 text-[#E07A5F]" />
        <span className="min-w-0 text-[12px] font-bold leading-snug text-[#222222] [overflow-wrap:anywhere]">{drug.name}{showSpec ? ' ' + drug.spec : ''}</span>
      </div>
      {drug.hospital && <p className={'text-[10px] text-[#6B7280] mt-0.5 ' + (wrap ? 'break-words' : 'truncate')}>{drug.hospital}</p>}
      {note && <p className="text-[11px] text-[#9C503C] mt-1 leading-snug break-words">{note}</p>}
    </div>
  );
}

export function Guide({ text }: { text?: string }) {
  if (!text) return null;
  return (
    <div className="bg-[#FFF3F0] rounded-2xl p-3.5">
      <p className="text-[13px] text-[#4B5563] leading-snug">{text}</p>
    </div>
  );
}

/** 검사 완료 + 해당 항목 0건 (검사 전 상태와 구분) */
function NoItems() {
  return <p className="px-1 text-[12px] text-[#6B7280]">검사 완료 · 이 영역에 해당하는 주의 항목이 없어요.</p>;
}

/** 검사 전: 각 영역이 어떤 항목을 확인하는지만 보여주고 결과는 표시하지 않음 (점선 = 아직 검사 안 함) */
function PendingItems({ labels }: { labels: string[] }) {
  return (
    <div className="bg-white rounded-2xl px-3.5 py-3 shadow-sm">
      <div className="flex flex-wrap gap-1.5">
        {labels.map(l => (
          <span key={l} className="text-[11px] font-semibold text-[#6B7280] bg-[#F4F7F6] border border-dashed border-[#AEBFB7] px-2.5 py-0.5 rounded-full">{l}</span>
        ))}
      </div>
      <p className="text-[11px] text-[#AEBFB7] mt-2">검사 결과가 여기에 표시돼요.</p>
    </div>
  );
}

const label = (a: SafetyAlert, labels: Record<string, string>) => labels[a.type];

interface AlertDisplayOptions {
  /** 모든 약의 note 표시 (기본값 false = 특정연령대금기·용량주의만) */
  allNotes?: boolean;
  /** 긴 약품명 줄바꿈 */
  wrap?: boolean;
}

function AlertDrugList({ alert: a, allNotes = false, wrap = false }: { alert: SafetyAlert } & AlertDisplayOptions) {
  return (
    <>
      <div className="grid grid-cols-1 gap-2">
        {a.drugs.map((d, i) => (
          <DrugChip key={`${d.name}-${i}`} drug={d} wrap={wrap}
            note={allNotes || a.type === '특정연령대금기' || a.type === '용량주의' ? d.note : undefined} />
        ))}
      </div>
      <Guide text={a.guide} />
    </>
  );
}

/** 접힘 상태에서는 이름·건수·펼치기 아이콘만, 펼치면 기존 약품 카드 + guide (항목별 독립 토글) */
export function AlertAccordion({ alert: a, title, ...options }: { alert: SafetyAlert; title: string } & AlertDisplayOptions) {
  const [open, setOpen] = useState(false);
  return (
    <div className="bg-white rounded-3xl shadow-sm">
      <button
        type="button"
        onClick={() => setOpen(v => !v)}
        aria-expanded={open}
        className="w-full min-h-[52px] flex items-center gap-2 px-4 py-3.5 text-left rounded-3xl active:bg-[#F4F7F6] transition-colors"
      >
        <div className="w-2 h-2 rounded-full bg-[#E07A5F] flex-shrink-0" />
        <span className="text-[14px] font-bold text-[#222222] min-w-0 truncate">{title}</span>
        <span className="text-[11px] font-bold text-[#E07A5F] bg-[#FFF3F0] px-2 py-0.5 rounded-full flex-shrink-0">{a.drugs.length}건</span>
        <span className="ml-auto flex items-center gap-1 flex-shrink-0 text-[#6B7280]">
          <span className="text-[11px] font-semibold">{open ? '접기' : '펼치기'}</span>
          <ChevronRightIcon size={16} className={`transition-transform ${open ? '-rotate-90' : 'rotate-90'}`} />
        </span>
      </button>
      {open && (
        <div className="px-4 pb-4 pt-3 space-y-3 border-t border-[#F4F7F6]">
          <AlertDrugList alert={a} {...options} />
        </div>
      )}
    </div>
  );
}

/** 병용금기 카드. stacked: 두 약을 위아래로 배치하고 약품명을 줄바꿈 (기본값 false = 기존 좌우 배치) */
export function ComboCard({ combo: c, stacked = false }: { combo: SafetyCombo; stacked?: boolean }) {
  const plus = <span className="w-7 h-7 rounded-full bg-[#E07A5F]/10 flex items-center justify-center flex-shrink-0 text-[#E07A5F] text-[14px] font-black">+</span>;
  return (
    <WarningCard type="병용금기">
      {stacked ? (
        <div className="flex flex-col items-stretch gap-1.5">
          <DrugChip drug={c.a} wrap />
          <div className="flex justify-center">{plus}</div>
          <DrugChip drug={c.b} wrap />
        </div>
      ) : (
        <div className="flex items-center gap-2">
          <div className="flex-1 min-w-0"><DrugChip drug={c.a} /></div>
          {plus}
          <div className="flex-1 min-w-0"><DrugChip drug={c.b} /></div>
        </div>
      )}
      <Guide text={c.plain} />
    </WarningCard>
  );
}

function AlertCards({ alerts, labels, collapsible = false }: {
  alerts: SafetyAlert[];
  labels: Record<string, string>;
  collapsible?: boolean;
}) {
  // 서버가 준 alerts 순서 유지, 약이 없는 항목은 표시하지 않음
  const list = alerts.filter(a => a.type in labels && a.drugs.length > 0);
  if (list.length === 0) return <NoItems />;
  return (
    <>
      {list.map((a, i) => collapsible
        ? <AlertAccordion key={`${a.type}-${i}`} alert={a} title={label(a, labels)} />
        : (
          <WarningCard key={`${a.type}-${i}`} type={label(a, labels)}>
            <AlertDrugList alert={a} />
          </WarningCard>
        ))}
    </>
  );
}

export default function SafetyResultSections({ result: r, showTogether, collapseAlerts = false }: {
  result?: SafetyResult;
  showTogether: boolean;
  /** alerts('이 약 자체의 주의', '복용 방법 주의')를 아코디언(기본 접힘)으로 표시 — 안전성 상세 결과 화면에서만 사용 */
  collapseAlerts?: boolean;
}) {
  return (
    <>
      {/* 1. 함께 복용할 때 (검사 대상 약 2개 이상) */}
      {showTogether && (
        <Section title="함께 복용할 때" desc="여러 약을 같이 먹을 때 확인해야 할 내용이에요.">
          {!r ? <PendingItems labels={['병용금기', '효능군 중복']} />
            : r.combo.length + r.duplicate.length === 0 ? <NoItems />
            : (
              <>
                {r.combo.map((c, i) => <ComboCard key={`combo-${i}`} combo={c} />)}
                {r.duplicate.map((d, i) => (
                  <WarningCard key={`dup-${i}`} type="효능군 중복">
                    <p className="text-[12px] text-[#6B7280]">
                      <span className="font-semibold text-[#222222]">{d.effect}</span>
                      {d.same_drug ? ' · 같은 약이 여러 번 처방되었어요' : ' · 같은 효능군의 약이 함께 있어요'}
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      {d.drugs.map((w, j) => <DrugChip key={`${w.name}-${j}`} drug={w} />)}
                    </div>
                  </WarningCard>
                ))}
              </>
            )}
        </Section>
      )}

      {/* 2. 이 약 자체의 주의 (약 1개여도 표시) */}
      <Section
        title="이 약 자체의 주의"
        note={collapseAlerts ? '해당하는 경우에만 확인하세요. 모두에게 적용되는 내용은 아니에요.' : undefined}
        desc="복용하는 사람의 상황에 따라 주의가 필요한 약이에요."
      >
        {!r ? <PendingItems labels={Object.values(SELF_TYPES)} />
          : <AlertCards alerts={r.alerts} labels={SELF_TYPES} collapsible={collapseAlerts} />}
      </Section>

      {/* 3. 복용 방법 주의 (약 1개여도 표시) */}
      <Section title="복용 방법 주의" desc="먹는 양이나 먹는 방법에 주의가 필요한 약이에요.">
        {!r ? <PendingItems labels={Object.values(USAGE_TYPES)} />
          : <AlertCards alerts={r.alerts} labels={USAGE_TYPES} collapsible={collapseAlerts} />}
      </Section>

      {/* 전문가 상담 안내 */}
      <div className="flex gap-2 bg-[#47795E]/5 rounded-2xl p-3">
        <InfoIcon size={15} className="text-[#47795E] flex-shrink-0 mt-0.5" />
        <p className="text-[12px] text-[#47795E] leading-snug">
          임의로 약 복용을 중단하지 말고 의사 또는 약사와 상담해주세요.
        </p>
      </div>

      {/* Disclaimer */}
      <div className="bg-[#F4F7F6] rounded-2xl p-4">
        <p className="text-[12px] text-[#6B7280] leading-snug text-center">
          이 결과는 의약품 정보를 바탕으로 제공되는 참고 정보입니다.<br/>
          복용 변경 전 반드시 의료 전문가와 상담해주세요.
        </p>
      </div>
    </>
  );
}
