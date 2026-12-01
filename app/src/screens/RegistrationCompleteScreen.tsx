import { useNav } from '../context/NavigationContext';
import StatusBar from '../components/StatusBar';
import QueryStatus from '../components/QueryStatus';
import SafetyResultSections from '../components/SafetyResultSections';
import { AlertTriangleIcon, CheckCircleIcon, InfoIcon, PillIcon } from '../components/Icons';
import { useGet } from '../api/useGet';
import { countTaking, formatRecordDate, recordDetailPath, recordsPath, safetyPath } from '../api/management';
import type { PrescriptionRecord, SafetyResult } from '../api/management';

/** GET /api/records/{id} 응답 중 이 화면에서 쓰는 값 (등록 시 백엔드가 재매칭해 저장한 결과) */
interface RegisteredRecord {
  hospital: string | null;
  doctor: string | null;
  issued_at: string | null;
  diagnosis: string | null;
  medicines: { id: number; name: string; product_code: string | null; matched: number | boolean | null; taking: boolean }[];
}

const isUnmatched = (medicine: RegisteredRecord['medicines'][number]) =>
  !medicine.matched || !medicine.product_code?.trim();

/**
 * 처방 등록 완료 + 등록 이후 안전성 검사 결과.
 * 순서: (이전 화면) POST /api/records 성공 → 이 화면에서 GET /api/records/{id}, GET /api/safety.
 * 안전성 결과만 실패하면 처방은 다시 등록하지 않고 검사 결과만 다시 조회한다.
 */
export default function RegistrationCompleteScreen() {
  const { navigate, params } = useNav();
  const { recordId } = params;
  const record = useGet<RegisteredRecord>(recordId === undefined ? null : recordDetailPath(recordId));
  const safety = useGet<SafetyResult>(recordId === undefined ? null : safetyPath);
  const taking = useGet<PrescriptionRecord[]>(recordId === undefined ? null : recordsPath('taking'));
  if (recordId === undefined) return null;

  const saved = record.result.status === 'success' ? record.result.data : undefined;
  const result = safety.result.status === 'success' ? safety.result.data : undefined;
  // 저장된 품목 연결 상태만 확인한다. 실제 검사 대상 목록은 응답에 없다.
  const unmatched = saved?.medicines.filter(isUnmatched) ?? [];
  const hasEnded = saved?.medicines.some(m => m.taking === false);
  const allEnded = hasEnded && saved?.medicines.every(m => m.taking === false);
  const hasWarnings = !!result && (result.combo.length > 0 || result.duplicate.length > 0
    || result.alerts.some(alert => alert.drugs.length > 0));
  const noTaking = taking.result.status === 'success' && countTaking(taking.result.data) === 0 && !hasWarnings;

  return (
    <div className="h-full flex flex-col bg-white">
      <StatusBar />
      <div className="flex-1 overflow-y-auto scrollbar-hide px-6 pb-8">
        {/* Success icon */}
        <div className="flex flex-col items-center pt-10 pb-6">
          <div className="w-24 h-24 rounded-full bg-[#47795E]/10 flex items-center justify-center mb-6 scale-in">
            <CheckCircleIcon size={52} className="text-[#47795E]" />
          </div>
          <h1 className="text-[26px] font-black text-[#222222] mb-2 text-center fade-in">처방을 등록했어요!</h1>
          <p className="text-[14px] text-[#6B7280] text-center leading-relaxed fade-in">
            {saved ? `등록된 약 ${saved.medicines.length}개` : '등록된 약을 확인하고 있어요.'}
          </p>
        </div>

        {/* Safety check after registration: GET /api/safety */}
        <section aria-label="안전성 검사 결과" className="mb-8 space-y-4">
          <h2 className="text-[16px] font-bold text-[#222222]">약품 안전성 검사</h2>
          {safety.result.status === 'error' ? (
            <QueryStatus message="처방은 등록됐지만 안전성 검사 결과를 불러오지 못했어요." retry={safety.retry} />
          ) : !result ? (
            <QueryStatus message="현재 복용 중인 약의 안전성을 확인하고 있어요." />
          ) : noTaking ? (
            <p className="rounded-3xl bg-[#F4F7F6] p-5 text-[14px] font-semibold text-[#222222]">현재 복용 중인 것으로 표시된 약이 없어요.</p>
          ) : (
            <>
              <p className="-mt-2 text-[12px] leading-snug text-[#6B7280]">현재 복용 중인 약을 기준으로 안전성 검사를 진행했어요.</p>
              {hasWarnings ? (
                <div className="bg-[#E07A5F] rounded-3xl p-5 shadow-md">
                  <div className="flex items-center gap-3 mb-2">
                    <div className="w-10 h-10 rounded-2xl bg-white/20 flex items-center justify-center flex-shrink-0">
                      <AlertTriangleIcon size={22} className="text-white" />
                    </div>
                    <p className="text-white font-bold text-[17px]">주의가 필요한 항목이 있어요</p>
                  </div>
                  <p className="text-white/85 text-[13px] leading-snug">항목별 안내를 확인하고 의사 또는 약사와 상담해 주세요.</p>
                </div>
              ) : (
                <div className="bg-[#F4F7F6] rounded-3xl p-5">
                  <p className="text-[#222222] font-bold text-[16px]">검사 범위 내에서 확인된 주의사항이 없어요.</p>
                  <p className="text-[#6B7280] text-[13px] leading-snug mt-1">
                    모든 약의 안전을 보장한다는 뜻은 아니에요. 의약품 정보에 연결되지 않은 약이나 검사 범위 밖의 주의 사항이 있을 수 있어요.
                  </p>
                </div>
              )}
              <SafetyResultSections result={result} showTogether collapseAlerts />
            </>
          )}
          {hasEnded && (
            <p className="text-[12px] leading-snug text-[#6B7280]">
              {allEnded ? '이번에 등록한 약은 모두 복용 기간이 지났어요. ' : ''}
              복용 기간이 지난 약은 안전성 검사 대상에 포함되지 않을 수 있어요.
            </p>
          )}
          {unmatched.length > 0 && (
            <div className="flex gap-2 rounded-2xl border border-[#E07A5F]/20 bg-[#FFF3F0] p-3.5">
              <InfoIcon size={15} className="mt-0.5 flex-shrink-0 text-[#E07A5F]" />
              <p className="text-[12px] leading-snug text-[#9C503C]">
                등록할 때 의약품 정보와 연결되지 않은 약이 있어요. {unmatched.map(m => m.name).join(', ')}.
                이 약은 안전성 검사 결과에 반영되지 않았을 수 있어요.
              </p>
            </div>
          )}
        </section>

        {/* Buttons: 주 동작 = 안전성 상세 결과 (safety-detail) */}
        <div className="space-y-3 mb-8">
          <button
            onClick={() => navigate('safety-detail')}
            className="w-full bg-[#47795E] rounded-2xl py-4 text-white text-[16px] font-bold shadow-md shadow-[#47795E]/25 active:scale-[0.98] transition-transform"
          >
            안전성 상세 결과 보기
          </button>
          <button
            onClick={() => navigate('prescription-detail', { recordId })}
            className="w-full bg-[#F4F7F6] rounded-2xl py-4 text-[#47795E] text-[16px] font-semibold active:bg-[#EBF0EE] transition-colors"
          >
            저장한 처방 보기
          </button>
          <button
            onClick={() => navigate('integrated-management', { showAllRecords: true })}
            className="w-full bg-[#F4F7F6] rounded-2xl py-4 text-[#47795E] text-[16px] font-semibold active:bg-[#EBF0EE] transition-colors"
          >
            통합 관리에서 보기
          </button>
          <button
            onClick={() => navigate('home')}
            className="w-full bg-[#F4F7F6] rounded-2xl py-4 text-[#222222] text-[16px] font-semibold active:bg-[#EBF0EE] transition-colors"
          >
            홈으로 돌아가기
          </button>
        </div>

        {/* Registered info (서버에 저장된 값) */}
        <div className="bg-[#F4F7F6] rounded-3xl p-5">
          <h2 className="text-[15px] font-bold text-[#222222] mb-4">등록한 처방 정보</h2>
          {record.result.status === 'error' ? <QueryStatus message="등록한 처방 정보를 불러오지 못했어요." retry={record.retry} />
            : !saved ? <QueryStatus message="등록한 처방 정보를 불러오고 있어요." />
            : (
              <>
                <div className="space-y-2.5 mb-4">
                  {[
                    { label: '병원', value: saved.hospital || '정보 없음' },
                    { label: '의사', value: saved.doctor || '정보 없음' },
                    { label: '처방일', value: saved.issued_at ? formatRecordDate(saved.issued_at) : '정보 없음' },
                    { label: '진단명', value: saved.diagnosis || '정보 없음' },
                  ].map(({ label, value }) => (
                    <div key={label} className="flex items-center justify-between gap-3">
                      <span className="text-[13px] text-[#6B7280] flex-shrink-0">{label}</span>
                      <span className="min-w-0 break-words text-right text-[13px] font-semibold text-[#222222]">{value}</span>
                    </div>
                  ))}
                </div>
                <div className="border-t border-[#E8EDEB] pt-4">
                  <p className="text-[13px] font-semibold text-[#222222] mb-3">등록된 약 {saved.medicines.length}개</p>
                  <div className="space-y-2">
                    {saved.medicines.map(m => (
                      <div key={m.id} className="flex items-center gap-2.5 bg-white rounded-2xl p-3">
                        <div className="w-8 h-8 rounded-xl bg-[#47795E]/10 flex items-center justify-center flex-shrink-0">
                          <PillIcon size={14} className="text-[#47795E]" />
                        </div>
                        <span className="min-w-0 flex-1 break-words text-[13px] font-medium text-[#222222]">{m.name}</span>
                        {isUnmatched(m) && <span className="flex-shrink-0 rounded-full bg-[#FFF3F0] px-2 py-0.5 text-[10px] font-semibold text-[#9C503C]">연결 안 됨</span>}
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}
        </div>
      </div>
    </div>
  );
}
