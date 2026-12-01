import { useEffect, useState } from 'react';
import { useNav } from '../context/NavigationContext';
import BottomNav from '../components/BottomNav';
import StatusBar from '../components/StatusBar';
import {
  CameraIcon, ShieldCheckIcon, ChevronRightIcon,
  SearchIcon, PillIcon, LeafIcon, CalendarIcon, FileTextIcon,
} from '../components/Icons';
import { apiFetch } from '../api/apiFetch';
import { useGet } from '../api/useGet';
import { countTaking, formatRecordDate, recordDetailPath, recordsPath } from '../api/management';
import type { PrescriptionRecord } from '../api/management';

/** GET /api/records 목록 항목 (백엔드가 함께 주는 필드 포함) */
type HomeRecord = PrescriptionRecord & {
  source?: string | null;
  created_at?: string | null;
  medicine_count?: number;
  taking?: boolean;
};
/** GET /api/records/{id} 의 약 항목 중 홈에서 쓰는 필드 */
interface RecordDetailMedicine {
  id: number;
  name: string;
  product_code: string | null;
  dose_once: string | null;
  times_per_day: string | null;
  usage: string | null;
  taking: boolean;
}
type TakingMedicine = RecordDetailMedicine & { recordId: number };
type Load<T> = { status: 'loading' } | { status: 'error' } | { status: 'success'; data: T };

const MAX_MEDICINES = 3;
const MAX_RECENT = 3;

/** 처방 기준 복용 정보 한 줄. 단위가 없는 값은 단위를 추측하지 않고, 빈 값은 '직접 확인 필요'로 둔다. */
function doseLine(m: RecordDetailMedicine) {
  const dose = m.dose_once?.trim();
  const times = m.times_per_day?.trim();
  const usage = m.usage?.trim();
  const parts = [
    dose && `1회 복용량 ${dose}`,
    times && (/^\d+(\.\d+)?회?$/.test(times) ? `하루 ${times.replace(/회$/, '')}회` : times),
    usage,
  ].filter(Boolean);
  return parts.length ? parts.join(' · ') : '복용 정보 직접 확인 필요';
}

/**
 * 현재 복용 중인 약(최대 3개)의 처방 기준 복용 정보.
 * 복용 중 여부는 백엔드 판정(record.taking, medicine.taking)을 그대로 쓰고, 복용량은 GET /api/records/{id}에서 읽는다.
 */
function useTakingMedicines(records: HomeRecord[] | undefined) {
  const picked = (records ?? [])
    .filter(record => record.taking_count > 0)
    .flatMap(record => record.medicines.filter(m => m.taking).map(m => ({ recordId: record.id, id: m.id })))
    .slice(0, MAX_MEDICINES);
  const key = picked.map(p => `${p.recordId}:${p.id}`).join(',');
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<{ key: string; attempt: number; result: Load<TakingMedicine[]> }>();

  useEffect(() => {
    if (!records || !key) return;
    const controller = new AbortController();
    const wanted = key.split(',').map(pair => pair.split(':').map(Number) as [number, number]);
    const recordIds = [...new Set(wanted.map(([recordId]) => recordId))];
    Promise.all(recordIds.map(async recordId => {
      const response = await apiFetch(recordDetailPath(recordId), { signal: controller.signal });
      if (!response.ok) throw new Error('detail ' + response.status);
      const detail: { medicines: RecordDetailMedicine[] } = await response.json();
      return [recordId, detail.medicines] as const;
    })).then(details => {
      const byRecord = new Map(details);
      const data = wanted.map(([recordId, id]) => {
        const found = byRecord.get(recordId)?.find(m => m.id === id);
        if (!found) throw new Error('medicine missing');
        return { ...found, recordId };
      });
      if (!controller.signal.aborted) setState({ key, attempt, result: { status: 'success', data } });
    }).catch(() => {
      if (!controller.signal.aborted) setState({ key, attempt, result: { status: 'error' } });
    });
    return () => controller.abort();
  }, [records, key, attempt]);

  const result: Load<TakingMedicine[]> = !key
    ? { status: 'success', data: [] }
    : state && state.key === key && state.attempt === attempt ? state.result : { status: 'loading' };
  return { result, retry: () => setAttempt(value => value + 1) };
}

function CardStatus({ message, retry }: { message: string; retry?: () => void }) {
  return (
    <div className="rounded-2xl bg-[#F4F7F6] px-4 py-4 text-center">
      <p role={retry ? 'alert' : 'status'} className="text-[13px] text-[#6B7280]">{message}</p>
      {retry && <button onClick={retry} className="mt-2 text-[13px] font-semibold text-[#47795E]">다시 시도</button>}
    </div>
  );
}

const byNewest = (a: HomeRecord, b: HomeRecord) =>
  (b.created_at ?? '').localeCompare(a.created_at ?? '') || b.id - a.id;

export default function HomeScreen() {
  const { navigate } = useNav();
  // 홈에 들어올 때마다(재진입·새로고침·다른 화면에서 복귀) 다시 조회한다.
  const records = useGet<HomeRecord[]>(recordsPath('all'));
  const list = records.result.status === 'success' ? records.result.data : undefined;
  const medicines = useTakingMedicines(list);
  const recent = list ? [...list].sort(byNewest).slice(0, MAX_RECENT) : [];
  const takingTotal = list ? countTaking(list) : undefined;

  function openMedicine(m: TakingMedicine) {
    // 통합관리·처방 상세와 같은 진입 방식: 등록된 제품 코드 + medicine_id
    navigate('medication-detail', { medicine: { code: m.product_code || undefined, name: m.name, medicineId: m.id } });
  }

  return (
    <div className="h-full flex flex-col bg-[#F4F7F6]">
      <div className="bg-white">
        <StatusBar />
        <div className="px-5 pb-4">
          <h1 className="text-[30px] font-black text-[#47795E] tracking-tight leading-tight">인터메디</h1>
          <p className="text-[13px] text-[#6B7280] mt-0.5">오늘도 건강하게 관리해요</p>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto scrollbar-hide px-4 pb-4 space-y-4 pt-4">
        {/* Camera banner */}
        <button
          onClick={() => navigate('camera')}
          className="w-full rounded-3xl bg-[#E07A5F] p-5 text-left shadow-md active:scale-[0.98] transition-transform"
        >
          <div className="flex items-center gap-3 mb-3">
            <div className="w-11 h-11 rounded-2xl bg-white/20 flex items-center justify-center">
              <CameraIcon size={22} className="text-white" />
            </div>
            <div>
              <p className="text-white font-bold text-[17px] leading-tight">처방전 / 약봉투 사진 촬영</p>
            </div>
          </div>
          <p className="text-white/85 text-[13px] leading-snug">사진 한 장으로 처방 정보를 간편하게 확인하세요</p>
          <div className="mt-3 inline-flex items-center gap-1 bg-white/20 rounded-full px-3 py-1.5">
            <span className="text-white text-[12px] font-semibold">지금 촬영하기</span>
            <ChevronRightIcon size={14} className="text-white" />
          </div>
        </button>

        {/* Safety status */}
        <div className="rounded-3xl bg-[#47795E] p-5 shadow-md">
          <div className="flex items-start gap-3">
            <div className="w-11 h-11 rounded-2xl bg-white/20 flex items-center justify-center flex-shrink-0">
              <ShieldCheckIcon size={22} className="text-white" />
            </div>
            <div className="flex-1">
              <p className="text-white/75 text-[12px] font-medium mb-0.5">약 안전 상태</p>
              <p className="text-white font-bold text-[16px] leading-snug">복용 중인 약의 안전성 확인</p>
            </div>
          </div>
          <button
            onClick={() => navigate('safety-detail')}
            className="mt-4 w-full rounded-2xl bg-white/20 py-2.5 text-white text-[14px] font-semibold flex items-center justify-center gap-1"
          >
            자세히 보기 <ChevronRightIcon size={14} className="text-white" />
          </button>
        </div>

        {/* Current medications: GET /api/records + GET /api/records/{id} */}
        <section aria-label="현재 복용 중인 약" className="bg-white rounded-3xl p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-[16px] font-bold text-[#222222]">현재 복용 중인 약</h2>
            <button
              onClick={() => navigate('integrated-management')}
              className="text-[12px] text-[#47795E] font-semibold"
            >
              전체 보기
            </button>
          </div>
          <div className="flex gap-3 mb-4">
            <div className="flex-1 rounded-2xl bg-[#F4F7F6] p-3 text-center">
              <p className="text-[22px] font-black text-[#47795E]" aria-label={list ? undefined : '확인 중'}>{list ? list.length : '–'}</p>
              <p className="text-[11px] text-[#6B7280] mt-0.5">등록된 처방</p>
            </div>
            <div className="flex-1 rounded-2xl bg-[#F4F7F6] p-3 text-center">
              <p className="text-[22px] font-black text-[#E07A5F]" aria-label={takingTotal === undefined ? '확인 중' : undefined}>{takingTotal ?? '–'}</p>
              <p className="text-[11px] text-[#6B7280] mt-0.5">복용 중인 약</p>
            </div>
          </div>
          {records.result.status === 'error' ? <CardStatus message="처방 정보를 불러오지 못했어요." retry={records.retry} />
            : !list ? <CardStatus message="처방 정보를 불러오는 중이에요." />
            : list.length === 0 ? <CardStatus message="아직 등록된 처방이 없어요. 처방전이나 약봉투를 촬영해 등록해 보세요." />
            : takingTotal === 0 ? <CardStatus message="현재 복용 중인 약이 없어요." />
            : medicines.result.status === 'error' ? <CardStatus message="복용 중인 약 정보를 불러오지 못했어요." retry={medicines.retry} />
            : medicines.result.status === 'loading' ? <CardStatus message="복용 중인 약을 불러오는 중이에요." />
            : (
              <div className="space-y-2.5">
                {medicines.result.data.map(m => (
                  <button
                    key={`${m.recordId}-${m.id}`}
                    onClick={() => openMedicine(m)}
                    className="w-full flex items-center gap-3 p-3 rounded-2xl bg-[#F4F7F6] active:bg-[#EBF0EE] transition-colors text-left"
                  >
                    <div className="w-9 h-9 rounded-xl bg-[#47795E]/10 flex items-center justify-center flex-shrink-0">
                      <PillIcon size={16} className="text-[#47795E]" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-[13px] font-semibold text-[#222222] truncate">{m.name}</p>
                      <p className="text-[11px] text-[#6B7280] mt-0.5 break-words">{doseLine(m)}</p>
                    </div>
                    <ChevronRightIcon size={16} className="text-[#AEBFB7] flex-shrink-0" />
                  </button>
                ))}
                {takingTotal !== undefined && takingTotal > medicines.result.data.length && (
                  <p className="pt-1 text-center text-[12px] text-[#6B7280]">
                    외 {takingTotal - medicines.result.data.length}개는 전체 보기에서 확인할 수 있어요.
                  </p>
                )}
              </div>
            )}
        </section>

        {/* Quick menu */}
        <div className="bg-white rounded-3xl p-5 shadow-sm">
          <h2 className="text-[16px] font-bold text-[#222222] mb-4">빠른 메뉴</h2>
          <div className="grid grid-cols-4 gap-2">
            {[
              { label: '처방전 확인', icon: CalendarIcon, color: '#47795E', screen: 'integrated-management' as const },
              { label: '약 안전 확인', icon: ShieldCheckIcon, color: '#47795E', screen: 'safety-detail' as const },
              { label: '약 검색', icon: SearchIcon, color: '#E07A5F', screen: 'medication-search' as const },
              { label: '식별 검색', icon: PillIcon, color: '#47795E', screen: 'pill-appearance-search' as const },
              { label: '영양제 관리', icon: LeafIcon, color: '#E07A5F', screen: 'supplement-management' as const },
            ].map(({ label, icon: Icon, color, screen }) => (
              <button
                key={label}
                onClick={() => navigate(screen)}
                className="flex flex-col items-center gap-2"
              >
                <div
                  className="w-14 h-14 rounded-2xl flex items-center justify-center"
                  style={{ backgroundColor: color + '15' }}
                >
                  <Icon size={22} className={color === '#47795E' ? 'text-[#47795E]' : 'text-[#E07A5F]'} />
                </div>
                <span className="text-[11px] font-medium text-[#222222] text-center leading-tight">{label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Recent prescriptions: 등록 시각(created_at) 최신순 최대 3건 */}
        <section aria-label="최근 처방" className="bg-white rounded-3xl p-5 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-[16px] font-bold text-[#222222]">최근 처방</h2>
            <button onClick={() => navigate('integrated-management', { showAllRecords: true })} className="text-[12px] text-[#47795E] font-semibold">전체 보기</button>
          </div>
          {records.result.status === 'error' ? <CardStatus message="최근 처방을 불러오지 못했어요." retry={records.retry} />
            : !list ? <CardStatus message="최근 처방을 불러오는 중이에요." />
            : recent.length === 0 ? <CardStatus message="아직 등록된 처방이 없어요." />
            : (
              <div className="space-y-2.5">
                {recent.map(record => (
                  <button
                    key={record.id}
                    onClick={() => navigate('prescription-detail', { recordId: record.id })}
                    className="w-full flex items-center gap-4 p-4 rounded-2xl bg-[#F4F7F6] active:bg-[#EBF0EE] transition-colors text-left"
                  >
                    <div className="w-10 h-10 rounded-xl bg-[#47795E]/10 flex items-center justify-center flex-shrink-0"
                      role="img" aria-label={record.source === 'bag' ? '약봉투' : '처방전'}>
                      <FileTextIcon size={18} className="text-[#47795E]" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="min-w-0 truncate text-[14px] font-bold text-[#222222]">{record.hospital?.trim() || '병원 정보 없음'}</p>
                        {record.taking
                          ? <span className="flex-shrink-0 text-[10px] font-semibold text-[#47795E] bg-[#47795E]/10 px-1.5 py-0.5 rounded-full">복용 중</span>
                          : <span className="flex-shrink-0 text-[10px] font-semibold text-[#6B7280] bg-[#E8EDEB] px-1.5 py-0.5 rounded-full">복용 완료</span>}
                      </div>
                      <p className="text-[12px] text-[#6B7280] mt-0.5">
                        {record.issued_at ? formatRecordDate(record.issued_at) : '처방일 정보 없음'}
                        {' · '}{record.source === 'bag' ? '약봉투' : '처방전'}
                        {' · '}처방약 {record.medicine_count ?? record.medicines.length}개
                      </p>
                    </div>
                    <ChevronRightIcon size={16} className="text-[#AEBFB7] flex-shrink-0" />
                  </button>
                ))}
              </div>
            )}
        </section>
      </div>

      <BottomNav active="home" />
    </div>
  );
}
