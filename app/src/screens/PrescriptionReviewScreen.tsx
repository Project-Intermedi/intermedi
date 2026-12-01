import { useNav } from '../context/NavigationContext';
import StatusBar from '../components/StatusBar';
import { ArrowLeftIcon, EditIcon, PlusIcon, InfoIcon, CheckIcon } from '../components/Icons';
import { getSavedPrescriptionId, usePrescriptionRegistration } from '../hooks/usePrescriptionRegistration';
import { ensureMedicineKeys, hasProductCode } from '../api/draftMedicines';

export default function PrescriptionReviewScreen() {
  const { goBack, navigate, params } = useNav();
  const draft = params.draft;
  const meds = draft?.medicines ?? [];
  const savedId = getSavedPrescriptionId(draft);
  // 등록 중에는 편집으로 넘어가지 않는다(등록 요청과 화면의 약 목록이 어긋나지 않도록).
  const { save, saving, error: saveError } = usePrescriptionRegistration(draft);
  const editingDisabled = savedId !== undefined || saving;
  if (draft) ensureMedicineKeys(draft);
  /** 약 검색 선택 모드: 추가 또는 key 로 지정한 약 교체 */
  const pickMedicine = (pick: 'add' | 'replace', pickTarget?: string) => navigate('medication-search', { pick, pickTarget, draft });
  return (
    <div className="h-full flex flex-col bg-[#F4F7F6]">
      <div className="bg-white flex-shrink-0">
        <StatusBar />
        <div className="flex items-center gap-3 px-5 pb-4">
          <button onClick={goBack} className="w-9 h-9 rounded-full bg-[#F4F7F6] flex items-center justify-center">
            <ArrowLeftIcon size={20} className="text-[#222222]" />
          </button>
          <h1 className="text-[18px] font-bold text-[#222222]">인식 결과 확인</h1>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto scrollbar-hide px-4 pb-6 space-y-4 pt-4">
        {/* Instruction */}
        <div className="bg-[#47795E]/10 rounded-2xl p-4 flex gap-3">
          <InfoIcon size={18} className="text-[#47795E] flex-shrink-0 mt-0.5" />
          <p className="text-[13px] text-[#47795E] leading-snug font-medium">
            AI가 사진에서 아래 정보를 인식했어요.<br/>
            잘못 인식된 내용이 없는지 확인해주세요.
          </p>
        </div>

        {/* Hospital info */}
        <div className="bg-white rounded-3xl p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-[15px] font-bold text-[#222222]">병원 정보</h2>
            {/* Edit all hospital info at once */}
            <button
              onClick={() => navigate('prescription-edit', { draft })}
              disabled={editingDisabled}
              className="flex items-center gap-1.5 bg-[#47795E]/10 rounded-full px-3 py-1.5"
            >
              <EditIcon size={13} className="text-[#47795E]" />
              <span className="text-[12px] font-semibold text-[#47795E]">수정하기</span>
            </button>
          </div>
          <div className="space-y-3">
            {[
              { label: '병원명', value: draft?.hospital || '정보 없음' },
              { label: '의사명', value: draft?.doctor || '정보 없음' },
              { label: '처방일', value: draft?.date || '정보 없음' },
              { label: '진단명', value: draft?.diagnosis || '정보 없음' },
            ].map(({ label, value }) => (
              <div key={label} className="flex items-center justify-between py-2 border-b border-[#F4F7F6] last:border-0">
                <span className="text-[13px] text-[#6B7280] w-20 flex-shrink-0">{label}</span>
                <span className="flex-1 text-[14px] font-semibold text-[#222222] text-right">{value}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Medications */}
        <div className="bg-white rounded-3xl p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-[15px] font-bold text-[#222222]">등록할 약 {meds.length}개</h2>
            <button
              onClick={() => navigate('prescription-edit', { draft })}
              disabled={editingDisabled}
              className="flex items-center gap-1.5 bg-[#47795E]/10 rounded-full px-3 py-1.5"
            >
              <EditIcon size={13} className="text-[#47795E]" />
              <span className="text-[12px] font-semibold text-[#47795E]">수정하기</span>
            </button>
          </div>
          <div className="space-y-3">
            {!meds.length && <p role="status">분석 결과가 없어요. 사진을 선택해 다시 분석해주세요.</p>}
            {meds.map((m, idx) => (
              <div key={m.key ?? idx} className="rounded-2xl bg-[#F4F7F6] p-4">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-full bg-[#47795E] flex items-center justify-center flex-shrink-0">
                      <span className="text-white text-[11px] font-bold">{idx + 1}</span>
                    </div>
                    <span className="text-[14px] font-bold text-[#222222]">{m.name}</span>
                  </div>
                  <button
                    onClick={() => navigate('prescription-edit', { draft })}
                    disabled={editingDisabled}
                    className="w-7 h-7 rounded-lg bg-white flex items-center justify-center"
                  >
                    <EditIcon size={13} className="text-[#6B7280]" />
                  </button>
                </div>
                {hasProductCode(m) ? (
                  <p className="text-xs text-[#6B7280] mb-3">제품 코드: {m.product_code} · {m.match_stage === '검색 선택' ? '검색에서 선택' : '매칭됨'}</p>
                ) : (
                  <>
                    <div className="mb-2 flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-[#FFF3F0] px-2 py-0.5 text-[11px] font-semibold text-[#9C503C]">안전성 확인 불가</span>
                      {m.match_stage === '직접 입력' && <span className="text-[11px] text-[#6B7280]">직접 입력한 약</span>}
                    </div>
                    <div className="mb-3 flex gap-2 rounded-xl border border-[#E07A5F]/20 bg-[#FFF3F0] p-2.5">
                  <InfoIcon size={14} className="mt-0.5 flex-shrink-0 text-[#E07A5F]" />
                  <p className="text-[11px] leading-snug text-[#9C503C]">정확한 제품 정보가 확인되지 않아 안전성 검사에서 제외될 수 있어요.</p>
                </div>
                    <button onClick={() => pickMedicine('replace', m.key)} disabled={editingDisabled}
                      className="mb-3 w-full rounded-xl bg-white py-2.5 text-[12px] font-semibold text-[#47795E] disabled:opacity-50">
                      검색해서 약 선택하기
                    </button>
                  </>
                )}
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { label: '1회 투여량', value: m.dose },
                    { label: '하루 투여횟수', value: m.freq },
                    { label: '총 투여일수', value: m.days },
                    { label: '복용방법', value: m.usage },
                  ].map(({ label, value }) => (
                    <div key={label} className="bg-white rounded-xl p-2.5">
                      <p className="text-[11px] text-[#6B7280]">{label}</p>
                      <p className="text-[13px] font-semibold text-[#222222] mt-0.5">{value || '직접 확인 필요'}</p>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>

          {/* Add medication: 약 검색에서 정확한 제품 선택 */}
          <button
            onClick={() => pickMedicine('add')}
            disabled={editingDisabled}
            className="mt-3 w-full flex items-center justify-center gap-2 py-3 rounded-2xl border-2 border-dashed border-[#47795E]/50 bg-[#47795E]/5 text-[#47795E] disabled:opacity-50"
          >
            <PlusIcon size={16} />
            <span className="text-[13px] font-semibold">약 추가</span>
          </button>
        </div>

        {/* Warning */}
        <div className="bg-[#FFF3F0] rounded-2xl p-4 flex gap-3 border border-[#E07A5F]/20">
          <InfoIcon size={16} className="text-[#E07A5F] flex-shrink-0 mt-0.5" />
          <p className="text-[12px] text-[#E07A5F] leading-snug">
            AI가 인식한 결과이므로 원본과 일치하는지 반드시 확인해주세요.
          </p>
        </div>

        {savedId === undefined && (
          <p className="px-1 text-[12px] leading-snug text-[#6B7280]">
            등록하면 현재 복용 중인 약과 함께 안전성 검사를 진행해요.
          </p>
        )}
        {saveError && <p role="alert" className="px-1 text-center text-[13px] text-[#9C503C]">{saveError}</p>}
        <button
          disabled={!meds.length || saving}
          onClick={() => savedId === undefined
            ? void save()
            : navigate('prescription-detail', { recordId: savedId })}
          className="w-full bg-[#E07A5F] rounded-2xl py-4 flex items-center justify-center gap-2 shadow-md shadow-[#E07A5F]/30 active:scale-[0.98] transition-transform disabled:opacity-60"
        >
          <CheckIcon size={18} className="text-white" strokeWidth={3} />
          <span className="text-white text-[16px] font-bold">
            {savedId !== undefined ? '저장한 처방 보기' : saving ? '처방 등록 중…' : saveError ? '다시 등록하기' : '처방 등록하기'}
          </span>
        </button>
      </div>
    </div>
  );
}
