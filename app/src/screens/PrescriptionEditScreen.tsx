import { useState } from 'react';
import { useNav } from '../context/NavigationContext';
import StatusBar from '../components/StatusBar';
import DatePickerModal from '../components/DatePickerModal';
import UsageSelector from '../components/UsageSelector';
import { formatRecordDate } from '../api/management';
import { getSavedPrescriptionId } from '../hooks/usePrescriptionRegistration';
import { ensureMedicineKeys, hasProductCode } from '../api/draftMedicines';
import {
  ArrowLeftIcon, CalendarIcon, CheckIcon, PlusIcon, XIcon, EditIcon, InfoIcon,
} from '../components/Icons';

import type { AnalysisMedicine as Med } from '../api/analyze';


export default function PrescriptionEditScreen() {
  const { goBack, navigate, params } = useNav();
  const draft = params.draft;
  const savedId = getSavedPrescriptionId(draft);

  const [hospital,   setHospital]   = useState(draft?.hospital ?? '');
  const [doctor,     setDoctor]     = useState(draft?.doctor ?? '');
  const [date,       setDate]       = useState(draft?.date ?? '');
  const [diagnosis,  setDiagnosis]  = useState(draft?.diagnosis ?? '');
  const [showDate,   setShowDate]   = useState(false);

  const [meds, setMeds] = useState<Med[]>(() => {
    if (draft) ensureMedicineKeys(draft);
    return draft?.medicines.map(m => ({ ...m })) ?? [];
  });

  const updateMed = (idx: number, field: keyof Med, val: string) =>
    setMeds(prev => prev.map((m, i) => {
      if (i !== idx) return m;
      const identityChanged = field === 'name' && m.name.trim() !== val.trim();
      return {
        ...m,
        [field]: val,
        ...(identityChanged ? { matched: null, product_code: null, item_seq: null, match_stage: m.match_stage === '직접 입력' ? '직접 입력' : null, distance: null } : {}),
      };
    }));

  const removeMed = (idx: number) =>
    setMeds(prev => prev.filter((_, i) => i !== idx));

  /** 약 검색 선택 모드로 이동하기 전에 지금까지의 편집 내용을 초안에 저장한다(돌아오면 그대로 복원). */
  const pickMedicine = (pick: 'add' | 'replace', pickTarget?: string) => {
    if (!draft || savedId !== undefined) return;
    keepEdits();
    navigate('medication-search', { pick, pickTarget, draft });
  };

  function keepEdits() {
    if (draft && savedId === undefined) {
      // Keep the same draft in the navigation stack so Back restores these edits.
      // 배열은 복사해 둔다: 선택 모드가 초안 목록을 바꿔도 이 화면의 state 배열은 건드리지 않게.
      Object.assign(draft, { medicines: [...meds], hospital, doctor, date, diagnosis });
    }
  }

  // 수정 완료: 편집 내용을 초안에 반영하고 인식 결과 확인 화면으로 돌아가 최종 목록을 확인한 뒤 등록한다.
  const handleDone = () => {
    if (!draft) return;
    if (savedId !== undefined) {
      navigate('prescription-detail', { recordId: savedId });
      return;
    }
    keepEdits();
    goBack();
  };

  return (
    <div className="h-full flex flex-col bg-[#F4F7F6] relative">
      {/* Header */}
      <div className="bg-white flex-shrink-0">
        <StatusBar />
        <div className="flex items-center gap-3 px-5 pb-4">
          <button
            onClick={() => { keepEdits(); goBack(); }}
            aria-label="처방 확인으로 돌아가기"
            className="w-9 h-9 rounded-full bg-[#F4F7F6] flex items-center justify-center"
          >
            <ArrowLeftIcon size={20} className="text-[#222222]" />
          </button>
          <h1 className="text-[18px] font-bold text-[#222222]">처방 정보 수정</h1>
        </div>
      </div>

      {/* Scrollable body */}
      <div className="flex-1 overflow-y-auto scrollbar-hide px-4 pt-4 pb-6 space-y-4">
        <fieldset disabled={savedId !== undefined} className="min-w-0 space-y-4">

        {/* Hospital section */}
        <div className="bg-white rounded-3xl p-5 shadow-sm">
          <div className="flex items-center gap-2 mb-4">
            <div className="w-1.5 h-5 rounded-full bg-[#47795E]" />
            <h2 className="text-[15px] font-bold text-[#222222]">병원 정보</h2>
          </div>

          <div className="space-y-3">
            {/* 병원명 */}
            <div>
              <label className="text-[12px] font-semibold text-[#6B7280] mb-1.5 block">병원명</label>
              <input
                value={hospital}
                onChange={e => setHospital(e.target.value)}
                className="w-full bg-[#F4F7F6] rounded-2xl px-4 py-3 text-[14px] font-medium text-[#222222] outline-none focus:ring-2 focus:ring-[#47795E]/30"
                placeholder="병원 이름을 입력하세요"
              />
            </div>

            {/* 의사명 */}
            <div>
              <label className="text-[12px] font-semibold text-[#6B7280] mb-1.5 block">의사명</label>
              <input
                value={doctor}
                onChange={e => setDoctor(e.target.value)}
                className="w-full bg-[#F4F7F6] rounded-2xl px-4 py-3 text-[14px] font-medium text-[#222222] outline-none focus:ring-2 focus:ring-[#47795E]/30"
                placeholder="의사 이름을 입력하세요"
              />
            </div>

            {/* 처방일 — date picker trigger */}
            <div>
              <label className="text-[12px] font-semibold text-[#6B7280] mb-1.5 block">처방일</label>
              <button
                onClick={() => setShowDate(true)}
                className="w-full bg-[#F4F7F6] rounded-2xl px-4 py-3 flex items-center justify-between focus:ring-2 focus:ring-[#47795E]/30"
              >
                <span className="text-[14px] font-medium text-[#222222]">{date ? formatRecordDate(date) : '정보 없음'}</span>
                <CalendarIcon size={18} className="text-[#47795E]" />
              </button>
              {date && <button onClick={() => setDate('')} className="mt-1.5 text-[12px] text-[#47795E]">처방일 비우기</button>}
            </div>

            {/* 진단명 */}
            <div>
              <label className="text-[12px] font-semibold text-[#6B7280] mb-1.5 block">진단명</label>
              <input
                value={diagnosis}
                onChange={e => setDiagnosis(e.target.value)}
                className="w-full bg-[#F4F7F6] rounded-2xl px-4 py-3 text-[14px] font-medium text-[#222222] outline-none focus:ring-2 focus:ring-[#47795E]/30"
                placeholder="진단명을 입력하세요"
              />
            </div>
          </div>
        </div>

        {/* Medications section */}
        <div className="bg-white rounded-3xl p-5 shadow-sm">
          <div className="flex items-center gap-2 mb-4">
            <div className="w-1.5 h-5 rounded-full bg-[#E07A5F]" />
            <h2 className="text-[15px] font-bold text-[#222222]">처방 약 {meds.length}개</h2>
          </div>

          <div className="space-y-4">
            {meds.map((m, idx) => (
              <div key={m.key ?? idx} className="rounded-2xl bg-[#F4F7F6] p-4">
                {/* Med header */}
                <div className="flex items-center gap-2 mb-3">
                  <div className="w-6 h-6 rounded-full bg-[#47795E] flex items-center justify-center flex-shrink-0">
                    <span className="text-white text-[11px] font-bold">{idx + 1}</span>
                  </div>
                  <div className="flex-1 min-w-0">
                    {hasProductCode(m) ? (
                      // 제품이 확인된 약: 이름·코드가 어긋나지 않도록 이름은 읽기 전용, 교체는 검색으로만
                      <p className="w-full break-words bg-white rounded-xl px-3 py-2 text-[13px] font-bold text-[#222222]" aria-label="약 이름">{m.name}</p>
                    ) : (
                      // 제품 코드가 없는 약(직접 입력·미매칭): 이름만 수정 가능, 코드는 부여하지 않음
                      <input
                        value={m.name}
                        onChange={e => updateMed(idx, 'name', e.target.value)}
                        className="w-full bg-white rounded-xl px-3 py-2 text-[13px] font-bold text-[#222222] outline-none focus:ring-2 focus:ring-[#47795E]/30"
                        placeholder="약 이름 (예: 아목시실린캡슐 500mg)"
                      />
                    )}
                  </div>
                  <button
                    onClick={() => removeMed(idx)}
                    className="w-7 h-7 rounded-full bg-[#E07A5F]/10 flex items-center justify-center flex-shrink-0"
                  >
                    <XIcon size={13} className="text-[#E07A5F]" />
                  </button>
                </div>

                {hasProductCode(m) ? (
                  <button type="button" onClick={() => pickMedicine('replace', m.key)}
                    className="mb-3 w-full rounded-xl bg-white py-2.5 text-[12px] font-semibold text-[#47795E] active:bg-[#EBF0EE]">
                    다른 약으로 교체
                  </button>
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
                    <button type="button" onClick={() => pickMedicine('replace', m.key)}
                      className="mb-3 w-full rounded-xl bg-white py-2.5 text-[12px] font-semibold text-[#47795E] active:bg-[#EBF0EE]">
                      검색해서 약 선택하기
                    </button>
                  </>
                )}

                {/* Med fields grid */}
                <div className="grid grid-cols-2 gap-2">
                  {/* 1회 투여량 */}
                  <div className="bg-white rounded-xl p-3">
                    <p className="text-[11px] text-[#6B7280] mb-1">1회 투여량</p>
                    <input
                      value={m.dose}
                      onChange={e => updateMed(idx, 'dose', e.target.value)}
                      className="w-full text-[13px] font-semibold text-[#222222] outline-none bg-transparent"
                      placeholder="예: 1정"
                    />
                  </div>

                  {/* 하루 횟수 */}
                  <div className="bg-white rounded-xl p-3">
                    <p className="text-[11px] text-[#6B7280] mb-1">하루 횟수</p>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => updateMed(idx, 'freq', String(Math.max(1, +m.freq - 1)))}
                        className="w-6 h-6 rounded-full bg-[#F4F7F6] flex items-center justify-center text-[#47795E] font-bold text-[14px]"
                      >−</button>
                      <span className="flex-1 text-center text-[13px] font-bold text-[#222222]">{m.freq ? `${m.freq}회` : '직접 확인 필요'}</span>
                      <button
                        onClick={() => updateMed(idx, 'freq', String(Math.min(10, +m.freq + 1)))}
                        className="w-6 h-6 rounded-full bg-[#F4F7F6] flex items-center justify-center text-[#47795E] font-bold text-[14px]"
                      >+</button>
                    </div>
                  </div>

                  {/* 투여 기간 */}
                  <div className="bg-white rounded-xl p-3">
                    <p className="text-[11px] text-[#6B7280] mb-1">투여 기간</p>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => updateMed(idx, 'days', String(Math.max(1, +m.days - 1)))}
                        className="w-6 h-6 rounded-full bg-[#F4F7F6] flex items-center justify-center text-[#47795E] font-bold text-[14px]"
                      >−</button>
                      <span className="flex-1 text-center text-[13px] font-bold text-[#222222]">{m.days ? `${m.days}일` : '직접 확인 필요'}</span>
                      <button
                        onClick={() => updateMed(idx, 'days', String(Math.min(365, +m.days + 1)))}
                        className="w-6 h-6 rounded-full bg-[#F4F7F6] flex items-center justify-center text-[#47795E] font-bold text-[14px]"
                      >+</button>
                    </div>
                  </div>

                  {/* 복용 방법 */}
                  <div className="bg-white rounded-xl p-3">
                    <p className="text-[11px] text-[#6B7280] mb-2">복용 방법</p>
                    <UsageSelector
                      value={m.usage}
                      timesPerDay={m.freq}
                      onChange={usage => updateMed(idx, 'usage', usage)}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Add medication: 약 검색에서 정확한 제품 선택 */}
          <button
            onClick={() => pickMedicine('add')}
            className="mt-3 w-full flex items-center justify-center gap-2 py-3.5 rounded-2xl border-2 border-dashed border-[#AEBFB7] active:bg-[#F4F7F6] transition-colors"
          >
            <PlusIcon size={16} className="text-[#47795E]" />
            <span className="text-[13px] text-[#47795E] font-semibold">약 추가하기</span>
          </button>
        </div>

        {/* Guide */}
        <div className="bg-[#47795E]/8 rounded-2xl p-4 flex gap-3">
          <EditIcon size={15} className="text-[#47795E] flex-shrink-0 mt-0.5" />
          <p className="text-[12px] text-[#47795E] leading-snug">
            실제 처방전과 동일하게 입력해 주세요. 수정을 마치면 인식 결과 확인 화면에서 처방을 등록할 수 있어요.
          </p>
        </div>
        </fieldset>

        <button
          onClick={handleDone}
          disabled={!draft || (!meds.length && savedId === undefined)}
          className="w-full bg-[#47795E] rounded-2xl py-4 flex items-center justify-center gap-2 shadow-md shadow-[#47795E]/25 active:scale-[0.98] transition-transform disabled:opacity-60"
        >
          <CheckIcon size={18} className="text-white" strokeWidth={3} />
          <span className="text-white text-[16px] font-bold">
            {savedId !== undefined ? '저장한 처방 보기' : '수정 완료'}
          </span>
        </button>
      </div>

      {/* Date picker modal */}
      {showDate && (
        <DatePickerModal
          value={formatRecordDate(date)}
          onConfirm={setDate}
          onClose={() => setShowDate(false)}
        />
      )}
    </div>
  );
}
