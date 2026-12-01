import { useEffect, useState } from 'react';
import { useNav } from '../context/NavigationContext';
import StatusBar from '../components/StatusBar';
import QueryStatus from '../components/QueryStatus';
import { ArrowLeftIcon, ChevronRightIcon, PillIcon } from '../components/Icons';
import { AlertAccordion, ComboCard, DrugChip, WarningCard, alertLabel } from '../components/SafetyResultSections';
import { medicinePath, matchesMedicineName, type MedicineDetail } from '../api/medicines';
import { useGet } from '../api/useGet';
import { medicineLocation, validMedicineCode } from '../medicineLocation';
import { formatRecordDate, type SafetyResult } from '../api/management';

const TABS = ['기본 정보', '복용법', '주의사항'] as const;
/** 허가정보 주의사항 (화면 표시명만 지정, 원문은 그대로). 세 번째 값: 주황색 계열 강조 여부 */
const LABELS = [
  ['warn', '경고', true], ['contra', '복용하지 말 것', true], ['adverse', '이상반응', false],
  ['pregnancy', '임부·수유부', false], ['child', '소아', false], ['elderly', '고령자', false],
] as const;

/** 섹션 사이 얇은 구분선 + 여백 (빈 섹션은 렌더링되지 않으므로 구분선도 생기지 않음) */
const SECTION_CARD = 'rounded-3xl bg-white p-5 shadow-sm divide-y divide-[#EEF2F0] [&>*]:py-4 [&>*:first-child]:pt-0 [&>*:last-child]:pb-0';

const hasText = (lines?: string[]): lines is string[] => !!lines?.some(line => line.trim());

/** 원문 줄을 그대로 문단으로 표시 (빈 줄만 생략, 내용은 변경하지 않음) */
function Paragraphs({ lines, className = '' }: { lines: string[]; className?: string }) {
  return (
    <div className={'space-y-2 ' + className}>
      {lines.filter(line => line.trim()).map((line, i) => (
        <p key={i} className="whitespace-pre-wrap break-words text-[14px] leading-[1.7] text-[#35433C]">{line}</p>
      ))}
    </div>
  );
}

function TextBlock({ title, lines }: { title: string; lines?: string[] }) {
  if (!hasText(lines)) return null;
  return (
    <div className="space-y-2">
      <h3 className="text-[13px] font-bold text-[#222222]">{title}</h3>
      <Paragraphs lines={lines} />
    </div>
  );
}

function Disclosure({ title, lines, warning = false }: { title: string; lines?: string[]; warning?: boolean }) {
  if (!hasText(lines)) return null;
  return (
    <details className={'group rounded-2xl px-4 ' + (warning ? 'border border-[#E07A5F]/20 bg-[#FFF3F0]' : 'bg-[#F4F7F6]')}>
      <summary className={'flex min-h-12 cursor-pointer list-none items-center gap-2 text-[13px] font-bold [&::-webkit-details-marker]:hidden '
        + (warning ? 'text-[#9C503C]' : 'text-[#47795E]')}>
        <span className={'size-2 shrink-0 rounded-full ' + (warning ? 'bg-[#E07A5F]' : 'bg-[#47795E]')} />
        <span className="min-w-0 flex-1 break-words">{title}</span>
        <ChevronRightIcon size={16} className="shrink-0 transition-transform group-open:rotate-90" />
      </summary>
      <Paragraphs lines={lines} className={'border-t pb-4 pt-3 ' + (warning ? 'border-[#E07A5F]/15' : 'border-[#E3EAE6]')} />
    </details>
  );
}

/** 사진 원본 비율 유지(가로 고정·세로 자동) → 위아래 빈 공간 없이 표시, 잘림·왜곡 없음 */
function MedicineImage({ image, name }: Pick<MedicineDetail, 'image' | 'name'>) {
  const [failed, setFailed] = useState(false);
  if (image && !failed) {
    return (
      <div className="w-32 shrink-0 overflow-hidden rounded-2xl bg-[#47795E]/10">
        <img src={image} alt={name + ' 사진'} className="block h-auto max-h-36 w-full object-contain" onError={() => setFailed(true)} />
      </div>
    );
  }
  return (
    <div className="flex size-24 shrink-0 items-center justify-center overflow-hidden rounded-3xl bg-[#47795E]/10">
      <span role="img" aria-label="약품 사진 없음"><PillIcon size={40} className="text-[#47795E]" /></span>
    </div>
  );
}

/** '에어탈정(아세클로페낙)' → ['에어탈정', '(아세클로페낙)']. 끝의 괄호 묶음(중첩 포함)만 분리하며 문자는 누락하지 않음 */
function splitMedicineName(name: string): [string, string] {
  const trimmed = name.trimEnd();
  if (!trimmed.endsWith(')')) return [name, ''];
  let depth = 0;
  for (let i = trimmed.length - 1; i >= 0; i--) {
    if (trimmed[i] === ')') depth++;
    else if (trimmed[i] === '(' && --depth === 0) {
      return i > 0 ? [trimmed.slice(0, i), trimmed.slice(i)] : [name, ''];
    }
  }
  return [name, ''];
}

/* 처방 복용법 표시 형식: 단순 숫자일 때만 단위를 붙이고, 이미 단위가 있으면 그대로 */
const isPlainNumber = (value: string) => /^\d+(\.\d+)?$/.test(value.trim());
const formatTimes = (value: string) => isPlainNumber(value) ? `1일 ${value.trim()}회` : value;
const formatDays = (value: string) => isPlainNumber(value) ? `${value.trim()}일분` : value;

function PersonalWarnings({ result }: { result: SafetyResult }) {
  // 서버 배열 순서 유지, 약이 없는 항목은 표시하지 않음
  const alerts = result.alerts.filter(warning => warning.drugs.length > 0);
  return (
    <section className="space-y-3">
      <h3 className="px-1 text-[15px] font-bold text-[#222222]">내 복용 약 안전성 확인</h3>
      {/* 함께 복용할 때: 항상 펼침 */}
      {result.combo.map((warning, index) => <ComboCard key={'combo-' + index} combo={warning} stacked />)}
      {result.duplicate.map((warning, index) => (
        <WarningCard key={'duplicate-' + index} type="효능군 중복">
          <p className="break-words text-[13px] text-[#35433C]">{warning.effect}</p>
          <div className="grid grid-cols-1 gap-2">
            {warning.drugs.map((drug, i) => <DrugChip key={i} drug={drug} wrap />)}
          </div>
        </WarningCard>
      ))}
      {/* 조건부 경고: 기본 접힘 + 건수 */}
      {alerts.length > 0 && (
        <>
          <p className="px-1 pt-1 text-[12px] font-semibold text-[#9C503C]">해당하는 경우에만 확인하세요. 모두에게 적용되는 내용은 아니에요.</p>
          {alerts.map((warning, index) => (
            <AlertAccordion key={warning.type + '-' + index} alert={warning} title={alertLabel(warning.type)} allNotes wrap />
          ))}
        </>
      )}
    </section>
  );
}

export default function MedicationDetailScreen() {
  const { goBack, params } = useNav();
  const [tab, setTab] = useState<(typeof TABS)[number]>('기본 정보');
  const lookup = params.medicine;
  const path = lookup && !params.invalidMedicineLocation ? medicinePath(lookup) : null;
  // The API gives the registered drug precedence over the supplied code or name.
  // Verify the public identity before rendering any prescription-specific data.
  const identity = useGet<MedicineDetail>(lookup?.medicineId !== undefined && path
    ? medicinePath({ code: lookup.code, name: lookup.name }) : null);
  const request = useGet<MedicineDetail>(path);
  const data = request.result.status === 'success' ? request.result.data : undefined;
  const publicItem = identity.result.status === 'success' ? identity.result.data : undefined;
  const exactName = (item: MedicineDetail) => !lookup?.name || lookup.code
    || matchesMedicineName(lookup.name, item.name);
  const identityMatches = lookup?.medicineId === undefined
    || (publicItem && publicItem.item_seq === data?.item_seq && exactName(publicItem));
  const expectedItemMatches = !params.expectedItemSeq || data?.item_seq === params.expectedItemSeq;
  const medicine = data && identityMatches && exactName(data) && expectedItemMatches ? data : undefined;
  const pill = params.pill?.id === medicine?.item_seq ? params.pill : undefined;

  useEffect(() => {
    if (!lookup?.code && medicine && validMedicineCode(medicine.item_seq)) {
      window.history.replaceState(window.history.state, '', medicineLocation({
        code: medicine.item_seq, medicineId: lookup?.medicineId,
      }));
    }
  }, [lookup, medicine]);

  const prescription = lookup?.medicineId !== undefined && medicine?.dosage.source === 'prescription'
    ? medicine.dosage.prescription : null;
  const personal = prescription ? medicine?.caution.personal : undefined;
  const hasPersonal = personal && (personal.combo.length || personal.duplicate.length
    || personal.alerts.some(alert => alert.drugs.length > 0));
  const label = medicine?.dosage.label;
  const [mainName, ingredientName] = medicine ? splitMedicineName(medicine.name) : ['', ''];
  const requestError = request.result.status === 'error' ? request.result : undefined;
  const identityError = identity.result.status === 'error' ? identity.result : undefined;
  const failed = requestError ?? identityError;
  const waiting = request.result.status === 'loading' || identity.result.status === 'loading';
  const status = !path ? '약품 식별자가 올바르지 않아요.'
    : failed?.httpStatus === 404 ? '약 상세 정보를 찾을 수 없어요.'
    : failed ? '약 상세 정보를 불러오지 못했어요.'
    : waiting ? '약 상세 정보를 불러오고 있어요.'
    : !medicine ? '요청한 약과 조회된 품목이 일치하는지 확인할 수 없어요. 검색 결과에서 정확한 약을 선택해 주세요.'
    : '';

  return (
    <div className="flex h-full flex-col bg-[#F4F7F6]">
      <div className="shrink-0 bg-white">
        <StatusBar />
        <div className="flex items-center gap-3 px-5 pb-3">
          <button type="button" onClick={goBack} aria-label="뒤로가기" className="flex size-9 items-center justify-center rounded-full bg-[#F4F7F6]">
            <ArrowLeftIcon size={20} className="text-[#222222]" />
          </button>
          <h1 className="text-[18px] font-bold text-[#222222]">약 상세 정보</h1>
        </div>
      </div>
      {status || !medicine ? (
        <div className="p-4">
          <QueryStatus message={status} retry={failed && failed.httpStatus !== 404
            ? () => { request.retry(); identity.retry(); } : undefined} />
        </div>
      ) : (
        <>
          <div className="shrink-0 bg-white px-5 pb-5">
            <div className="mb-4 flex items-center gap-4">
              <MedicineImage key={medicine.image ?? medicine.item_seq} image={medicine.image} name={medicine.name} />
              <div className="min-w-0 flex-1 break-words">
                {medicine.etc_otc && (
                  <span className="mb-1.5 inline-block rounded-full bg-[#47795E]/10 px-2 py-0.5 text-[11px] font-semibold text-[#47795E]">{medicine.etc_otc}</span>
                )}
                <h2 className="break-words text-[18px] font-black leading-snug text-[#222222]">
                  {mainName}
                  {ingredientName && <span className="mt-0.5 block text-[13px] font-semibold leading-snug text-[#6B7280]">{ingredientName}</span>}
                </h2>
                {medicine.entp && <p className="mt-1 break-words text-[12px] text-[#6B7280]">{medicine.entp}</p>}
              </div>
            </div>
            <div className="flex gap-1">
              {TABS.map(item => (
                <button type="button" key={item} onClick={() => setTab(item)} aria-pressed={tab === item}
                  className={'flex-1 rounded-xl py-2.5 text-[13px] font-semibold ' + (tab === item ? 'bg-[#47795E] text-white shadow-sm' : 'bg-[#F4F7F6] text-[#6B7280]')}>
                  {item}
                </button>
              ))}
            </div>
          </div>
          <div className="min-h-0 flex-1 space-y-3 overflow-y-auto px-4 pb-6 pt-4">
            {tab === '기본 정보' && (
              <div className={SECTION_CARD}>
                <div className="space-y-3">
                  <TextBlock title={medicine.summary_is_rule ? '어떤 약인가요?' : '허가사항 원문 발췌'} lines={[medicine.summary]} />
                  <Disclosure title="효능·효과 원문 보기" lines={medicine.basic.efficacy} />
                </div>
                <TextBlock title="주요 성분" lines={medicine.basic.material} />
                <TextBlock title="낱알 성상" lines={medicine.basic.chart ? [medicine.basic.chart] : undefined} />
                {pill && <TextBlock title="낱알 식별 정보" lines={[
                  pill.classification && '분류명: ' + pill.classification,
                  pill.shape && '모양: ' + pill.shape,
                  pill.color && '색상: ' + pill.color,
                  pill.dosageForm && '제형: ' + pill.dosageForm,
                  pill.scoreLine && '분할선: ' + pill.scoreLine,
                  pill.frontImprint && '앞면 각인: ' + pill.frontImprint,
                  pill.backImprint && '뒷면 각인: ' + pill.backImprint,
                ].filter((value): value is string => Boolean(value))} />}
              </div>
            )}
            {tab === '복용법' && (
              <div className={SECTION_CARD}>
                {lookup?.medicineId !== undefined && !prescription && (
                  <p className="text-[13px] text-[#4B5563]">연결된 처방 복용법을 확인할 수 없어 허가정보를 표시합니다.</p>
                )}
                {prescription ? (
                  <section className="space-y-3">
                    <h3 className="text-[13px] font-bold text-[#222222]">기록된 처방 복용법</h3>
                    <div className="grid grid-cols-2 gap-2">
                      {[
                        ['1회 복용량', prescription.dose_once], ['하루 복용 횟수', formatTimes(prescription.times_per_day)],
                        ['복용 방법', prescription.usage], ['복용 기간', formatDays(prescription.total_days)],
                      ].filter(([, value]) => value.trim()).map(([title, value]) => (
                        <div key={title} className="min-w-0 rounded-2xl bg-[#F4F7F6] p-3">
                          <p className="text-[11px] text-[#4B5563]">{title}</p>
                          <p className="mt-1 whitespace-pre-wrap break-words text-[14px] font-bold text-[#47795E]">{value}</p>
                        </div>
                      ))}
                    </div>
                    {/* 처방 정보: 복용 정보와 구분되는 보조 정보 */}
                    {[prescription.hospital, prescription.issued_at].some(value => value.trim()) && (
                      <dl className="space-y-2 rounded-2xl border border-[#E3EAE6] px-3.5 py-3">
                        {[
                          ['처방 병원', prescription.hospital], ['처방일', formatRecordDate(prescription.issued_at.trim())],
                        ].filter(([, value]) => value.trim()).map(([title, value]) => (
                          <div key={title} className="flex items-start justify-between gap-3">
                            <dt className="shrink-0 text-[12px] text-[#6B7280]">{title}</dt>
                            <dd className="min-w-0 break-words text-right text-[13px] font-semibold text-[#35433C]">{value}</dd>
                          </div>
                        ))}
                      </dl>
                    )}
                  </section>
                ) : <TextBlock title="허가 용법·용량" lines={label?.usage} />}
                <TextBlock title="보관 방법" lines={label?.storage} />
                <TextBlock title="유효기간" lines={label?.valid_term ? [label.valid_term] : undefined} />
              </div>
            )}
            {tab === '주의사항' && (
              <>
                {hasPersonal && personal ? <PersonalWarnings result={personal} /> : null}
                {LABELS.some(([key]) => hasText(medicine.caution.label[key])) && (
                  <div className="space-y-3 rounded-3xl bg-white p-5 shadow-sm">
                    <h3 className="text-[15px] font-bold text-[#222222]">허가정보 주의사항</h3>
                    <p className="text-[12px] leading-snug text-[#4B5563]">품목 허가정보에서 제공되는 일부 항목입니다. 전체 허가사항은 제품 설명서를 확인해 주세요.</p>
                    {LABELS.map(([key, title, warning]) => (
                      <Disclosure key={key} title={title} lines={medicine.caution.label[key]} warning={warning} />
                    ))}
                  </div>
                )}
              </>
            )}
            {medicine.source && <p className="px-1 text-[11px] text-[#6B7280]">출처: {medicine.source}</p>}
          </div>
        </>
      )}
    </div>
  );
}
