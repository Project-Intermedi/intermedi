import { useRef, useState } from 'react';
import { useNav } from '../context/NavigationContext';
import StatusBar from '../components/StatusBar';
import QueryStatus from '../components/QueryStatus';
import { ArrowLeftIcon, ChevronRightIcon, ShieldCheckIcon, PillIcon, CalendarIcon, InfoIcon } from '../components/Icons';
import { DeleteResultUnknownError, deletePrescriptionRecord, formatRecordDate, recordDetailPath, recordExists } from '../api/management';
import type { PrescriptionDetail } from '../api/management';
import { useGet } from '../api/useGet';

function TakingBadge({ taking }: { taking: boolean }) {
  return taking
    ? <span className="flex-shrink-0 text-[10px] font-semibold text-[#47795E] bg-[#47795E]/10 px-1.5 py-0.5 rounded-full">복용 중</span>
    : <span className="flex-shrink-0 text-[10px] font-semibold text-[#6B7280] bg-[#E8EDEB] px-1.5 py-0.5 rounded-full">복용 완료</span>;
}

/** 처방 기록 삭제 확인 시트 (기존 처방일 변경 시트와 같은 디자인) */
function DeleteRecordSheet({ record, deleting, error, notFound, onCancel, onConfirm, onOpenList }: {
  record: PrescriptionDetail; deleting: boolean; error: string; notFound: boolean;
  onCancel: () => void; onConfirm: () => void; onOpenList: () => void;
}) {
  return (
    <div className="absolute inset-0 z-50 flex flex-col justify-end" style={{ background: 'rgba(0,0,0,0.45)' }}
      onClick={() => { if (!deleting) onCancel(); }}>
      <div role="dialog" aria-modal="true" aria-labelledby="delete-record-title"
        className="bg-white rounded-t-[28px] px-5 pt-5 pb-[calc(2rem+env(safe-area-inset-bottom,0px))] scale-in"
        onClick={e => e.stopPropagation()}>
        <div className="w-10 h-1 bg-[#E8EDEB] rounded-full mx-auto mb-5" />
        <p id="delete-record-title" className="text-[17px] font-bold text-[#222222] mb-2 text-center">처방 기록을 삭제할까요?</p>
        <p className="text-[13px] text-[#6B7280] leading-snug text-center mb-4 [word-break:keep-all]">
          이 처방에 포함된 모든 약품 정보가 함께 삭제되며, 삭제한 기록은 복구할 수 없어요.
        </p>
        <div className="rounded-2xl bg-[#F4F7F6] px-4 py-3 mb-4 space-y-1.5">
          {[
            ['병원', record.hospital || '병원명 미입력'],
            ['처방일', record.issued_at ? formatRecordDate(record.issued_at) : '정보 없음'],
            ['포함된 약품', `${record.medicines.length}개`],
          ].map(([label, value]) => (
            <div key={label} className="flex items-center justify-between gap-3 text-[13px]">
              <span className="flex-shrink-0 text-[#6B7280]">{label}</span>
              <span className="min-w-0 break-words text-right font-semibold text-[#222222]">{value}</span>
            </div>
          ))}
        </div>
        {notFound && (
          <div role="status" className="mb-4 flex gap-2 rounded-2xl border border-[#E07A5F]/20 bg-[#FFF3F0] p-3">
            <InfoIcon size={15} className="mt-0.5 flex-shrink-0 text-[#E07A5F]" />
            <p className="text-[12px] leading-snug text-[#9C503C]">이미 삭제되었거나 존재하지 않는 기록이에요. 최신 목록을 확인해 주세요.</p>
          </div>
        )}
        {error && <p role="alert" className="mb-3 text-center text-[13px] text-[#9C503C]">{error}</p>}
        <div className="flex gap-3">
          <button onClick={onCancel} disabled={deleting}
            className="flex-1 py-3.5 rounded-2xl bg-[#F4F7F6] text-[14px] font-semibold text-[#6B7280] disabled:opacity-60">
            취소
          </button>
          {notFound ? (
            <button onClick={onOpenList}
              className="flex-1 py-3.5 rounded-2xl bg-[#47795E] text-[14px] font-bold text-white shadow-sm">
              목록 보기
            </button>
          ) : (
            <button onClick={onConfirm} disabled={deleting}
              className="flex-1 py-3.5 rounded-2xl bg-[#E07A5F] text-[14px] font-bold text-white shadow-sm disabled:bg-[#E8B5A8] disabled:shadow-none">
              {deleting ? '삭제 중…' : '삭제하기'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export default function PrescriptionDetailScreen() {
  const { goBack, navigate, params } = useNav();
  const { recordId } = params;
  const { result, retry } = useGet<PrescriptionDetail>(recordId === undefined ? null : recordDetailPath(recordId));
  const record = result.status === 'success' ? result.data : null;
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const [notFound, setNotFound] = useState(false);
  const deletingRef = useRef(false);

  const openList = () => navigate('integrated-management', { showAllRecords: true });

  /** 서버가 삭제를 확인한 뒤에만 이동한다. 목록·홈·안전성 화면은 진입할 때마다 다시 조회한다. */
  async function confirmDelete() {
    if (recordId === undefined || deletingRef.current) return; // 진행 중 중복 클릭 방지
    deletingRef.current = true;
    setDeleting(true);
    setDeleteError('');
    try {
      const outcome = await deletePrescriptionRecord(recordId);
      if (outcome === 'deleted') { openList(); return; }
      setNotFound(true); // 404: 이미 삭제됐거나 없는 기록 → 최신 목록 확인 안내
    } catch (cause) {
      if (cause instanceof DeleteResultUnknownError) {
        // 삭제 결과가 불확실하면 기록을 다시 조회한다.
        const exists = await recordExists(recordId);
        if (exists === false) { openList(); return; }
        setDeleteError(exists === true
          ? '다시 확인한 결과 기록이 남아 있어요. 삭제를 다시 시도할 수 있어요.'
          : '삭제 결과를 확인하지 못했어요. 통합 관리에서 기록이 남아 있는지 확인해 주세요.');
      } else {
        setDeleteError(cause instanceof Error ? cause.message : '삭제 결과를 확인하지 못했어요.');
      }
    }
    deletingRef.current = false;
    setDeleting(false);
  }

  return (
    <div className="h-full flex flex-col bg-[#F4F7F6] relative">
      <div className="bg-white flex-shrink-0">
        <StatusBar />
        <div className="flex items-center gap-3 px-5 pb-4">
          <button onClick={goBack} className="w-9 h-9 rounded-full bg-[#F4F7F6] flex items-center justify-center">
            <ArrowLeftIcon size={20} className="text-[#222222]" />
          </button>
          <h1 className="text-[18px] font-bold text-[#222222]">처방 상세</h1>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto scrollbar-hide px-4 pb-6 space-y-4 pt-4">
        {result.status === 'idle' && <QueryStatus message="조회할 처방을 선택해 주세요." />}
        {result.status === 'loading' && <QueryStatus message="처방을 불러오는 중이에요." />}
        {result.status === 'error' && (result.httpStatus === 404
          ? <QueryStatus message="선택한 처방을 찾을 수 없어요. 삭제된 기록일 수 있어요." />
          : <QueryStatus message="처방을 불러오지 못했어요." retry={retry} />)}
        {record && <>
        {/* Hospital card */}
        <div className="bg-[#47795E] rounded-3xl p-5 shadow-md">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-white/75 text-[12px] font-medium mb-1">처방 병원</p>
              <h2 className="text-white text-[22px] font-black mb-1">{record.hospital || '병원명 미입력'}</h2>
              {record.doctor && <p className="text-white/80 text-[14px] font-medium">{record.doctor}</p>}
            </div>
            <div className="bg-white/20 rounded-2xl p-2.5" aria-hidden="true">
              <CalendarIcon size={22} className="text-white" />
            </div>
          </div>
          <div className="mt-4 pt-4 border-t border-white/20 grid grid-cols-2 gap-3">
            <div>
              <p className="text-white/60 text-[11px]">처방일</p>
              <p className="text-white text-[13px] font-semibold mt-0.5">
                {record.issued_at ? formatRecordDate(record.issued_at) : '입력된 처방일이 없어요.'}
              </p>
            </div>
            <div className="min-w-0">
              <p className="text-white/60 text-[11px]">진단명</p>
              {record.diagnosis?.trim()
                ? <p className="text-white text-[13px] font-semibold mt-0.5 break-words">{record.diagnosis}</p>
                : <p className="text-white/60 text-[12px] mt-0.5">입력된 진단명이 없어요.</p>}
            </div>
            {record.ends_on && (
              <div className="col-span-2">
                <p className="text-white/60 text-[11px]">복용 종료 예정일</p>
                <p className="text-white text-[13px] font-semibold mt-0.5">{formatRecordDate(record.ends_on)}</p>
              </div>
            )}
          </div>
        </div>

        {/* Medications */}
        <div className="bg-white rounded-3xl p-5 shadow-sm">
          <h2 className="text-[15px] font-bold text-[#222222] mb-4">처방 약 {record.medicines.length}개</h2>
          <div className="space-y-3">
            {record.medicines.map(m => (
              <button type="button" key={m.id} className="flex w-full items-start gap-3 rounded-2xl bg-[#F4F7F6] p-4 text-left"
                onClick={() => navigate('medication-detail', { medicine: { code: m.product_code || undefined, name: m.name, medicineId: m.id } })}>
                <div className="w-12 h-12 rounded-2xl bg-white flex items-center justify-center flex-shrink-0 shadow-sm">
                  <PillIcon size={24} className="text-[#47795E]" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <p className="text-[14px] font-bold text-[#222222] truncate min-w-0">{m.name}</p>
                    <TakingBadge taking={m.taking} />
                  </div>
                  {m.spec && <p className="text-[12px] text-[#6B7280] mt-0.5 truncate">{m.spec}</p>}
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Safety CTA */}
        <button
          onClick={() => navigate('safety-detail')}
          className="w-full flex items-center gap-3 bg-white rounded-2xl p-4 shadow-sm active:bg-[#F4F7F6] transition-colors"
        >
          <div className="w-10 h-10 rounded-2xl bg-[#47795E]/10 flex items-center justify-center flex-shrink-0">
            <ShieldCheckIcon size={20} className="text-[#47795E]" />
          </div>
          <div className="flex-1 text-left">
            <p className="text-[14px] font-bold text-[#222222]">약 안전 확인</p>
            <p className="text-[12px] text-[#6B7280]">복용 중인 약의 안전성을 확인해요</p>
          </div>
          <ChevronRightIcon size={16} className="text-[#AEBFB7]" />
        </button>

        {/* Danger zone: 일반 버튼과 떨어진 맨 아래, 위험 작업 스타일 */}
        <div className="pt-6">
          <div className="border-t border-[#E8EDEB] pt-5">
            <button
              onClick={() => { setDeleteError(''); setNotFound(false); setConfirming(true); }}
              className="w-full rounded-2xl border border-[#E07A5F]/40 bg-white py-3.5 text-[14px] font-semibold text-[#B4472E] active:bg-[#FFF3F0] transition-colors"
            >
              처방 기록 삭제
            </button>
          </div>
        </div>
        </>}
      </div>

      {confirming && record && (
        <DeleteRecordSheet record={record} deleting={deleting} error={deleteError} notFound={notFound}
          onCancel={() => setConfirming(false)} onConfirm={() => void confirmDelete()} onOpenList={openList} />
      )}
    </div>
  );
}
