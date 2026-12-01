import { useEffect, useState } from 'react';
import { useNav } from '../context/NavigationContext';
import QueryStatus from '../components/QueryStatus';
import { useGet } from '../api/useGet';
import type { PillSearchItem, PillSearchResponse } from '../api/pills';
import { INITIAL_PILL_SEARCH_PARAMS } from '../features/pill-search/types/pill';
import StatusBar from '../components/StatusBar';
import BottomNav from '../components/BottomNav';
import { SearchIcon, XIcon, ChevronRightIcon, PillIcon } from '../components/Icons';

// v2: 예전 하드코딩 기본 검색어가 저장돼 있을 수 있어 새 키로 시작한다.
const RECENT_STORAGE_KEY = 'intermedi:recent-searches:v2';
const RECENT_MAX = 10;
// 백엔드 GET /api/pills/search 의 category 값과 동일 (분류 기준은 백엔드 pill.CATEGORY)
const categories = ['감기약', '소화제', '진통제', '알레르기약', '항생제', '혈압약'];
// 한 번에 받는 건수. 검색 API에 페이지 이동(offset)이 없고 모바일 프록시 상한이 50건이다.
const RESULT_LIMIT = 50;

/** 대표 의약품: 화면 표시명(label)과 조회용 식별값(target)을 분리한다. */
type Representative = {
  label: string;
  category: string;
  color: string;
  target: { kind: 'detail'; itemSeq: string; name: string } | { kind: 'search'; query: string };
};
const representatives: Representative[] = [
  // 같은 이름의 제네릭이 여러 제조사에 있어 한 제품으로 특정할 수 없음 → 약품명 검색 결과로 연결
  { label: '아목시실린캡슐 500mg', category: '항생제', color: '#E07A5F', target: { kind: 'search', query: '아목시실린' } },
  { label: '타이레놀정 500mg', category: '진통제', color: '#47795E', target: { kind: 'detail', itemSeq: '202106092', name: '타이레놀정500밀리그람(아세트아미노펜)' } },
  { label: '세티리진정 10mg', category: '알레르기약', color: '#6B7280', target: { kind: 'search', query: '세티리진' } },
  { label: '판콜에이내복액', category: '감기약', color: '#47795E', target: { kind: 'detail', itemSeq: '196800036', name: '판콜에이내복액' } },
];

const normalizeTerm = (value: string) => value.normalize('NFKC').trim().replace(/\s+/g, ' ');

function loadRecent(): string[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(RECENT_STORAGE_KEY) ?? '[]');
    return Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === 'string').slice(0, RECENT_MAX) : [];
  } catch {
    return [];
  }
}

function saveRecent(list: string[]) {
  try {
    localStorage.setItem(RECENT_STORAGE_KEY, JSON.stringify(list));
  } catch {
    // 저장소를 사용할 수 없는 환경에서는 화면 내 상태만 유지합니다.
  }
}

function SearchImage({ image }: { image: string }) {
  const [failed, setFailed] = useState(false);
  return (
    <span className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[#47795E]/10">
      {image && !failed ? <img src={image} alt="" className="size-full object-contain" onError={() => setFailed(true)} />
        : <PillIcon size={18} className="text-[#47795E]" />}
    </span>
  );
}

/** 약품명 검색·카테고리 검색이 함께 쓰는 결과 목록 */
function ResultItems({ items, onOpen }: { items: PillSearchItem[]; onOpen: (item: PillSearchItem) => void }) {
  return (
    <>
      {items.map(item => (
        <button type="button" key={item.item_seq} onClick={() => onOpen(item)}
          className="flex w-full items-center gap-3 rounded-2xl bg-white p-4 text-left shadow-sm">
          <SearchImage key={item.image || item.item_seq} image={item.image} />
          <span className="min-w-0 flex-1">
            <span className="block break-words text-[14px] font-bold text-[#222222]">{item.name}</span>
            {item.entp && <span className="block text-[12px] text-[#6B7280]">{item.entp}</span>}
          </span>
          <ChevronRightIcon size={16} className="shrink-0 text-[#AEBFB7]" />
        </button>
      ))}
    </>
  );
}

export default function MedicationSearchScreen() {
  const { navigate, params } = useNav();
  const [query, setQuery] = useState(params.medicationSearchQuery ?? '');
  const [category, setCategory] = useState(params.medicationSearchCategory ?? '');
  const term = query.trim();
  const [submitted, setSubmitted] = useState(term);
  useEffect(() => {
    const timer = window.setTimeout(() => setSubmitted(term), 250);
    return () => window.clearTimeout(timer);
  }, [term]);
  const search = useGet<PillSearchResponse>(term && submitted === term
    ? '/api/pills/search?' + new URLSearchParams({ name: term, limit: '30' }) : null);
  const categorySearch = useGet<PillSearchResponse>(!term && category
    ? '/api/pills/search?' + new URLSearchParams({ category, limit: String(RESULT_LIMIT) }) : null);
  const [recent, setRecent] = useState<string[]>(loadRecent);

  // 결과를 고르면 곧바로 다른 화면으로 이동해 이 화면이 사라지므로, 상태 갱신을 기다리지 않고 바로 저장한다.
  const updateRecent = (change: (prev: string[]) => string[]) => {
    const next = change(loadRecent());
    saveRecent(next);
    setRecent(next);
  };
  /** 검색 의도가 확정된 시점(결과 선택·키보드 검색)에만 저장: 입력 중 글자는 쌓지 않는다. */
  const addRecent = (value: string) => {
    const normalized = normalizeTerm(value);
    if (!normalized) return;
    updateRecent(prev => [normalized, ...prev.filter(r => normalizeTerm(r) !== normalized)].slice(0, RECENT_MAX));
  };
  const removeRecent = (value: string) => updateRecent(prev => prev.filter(r => r !== value));
  const clearRecent = () => updateRecent(() => []);

  function changeQuery(value: string) {
    setQuery(value);
    if (value.trim()) setCategory('');
  }
  // 다른 화면에서 돌아왔을 때 같은 검색 상태를 복원한다.
  function keepSearchState() {
    params.medicationSearchQuery = query;
    params.medicationSearchCategory = category;
  }
  function openMedicine(name: string, code: string, fromTextSearch = false) {
    if (fromTextSearch) addRecent(term);
    keepSearchState();
    navigate('medication-detail', { medicine: { code, name }, expectedItemSeq: code });
  }
  function openRepresentative(item: Representative) {
    if (item.target.kind === 'detail') openMedicine(item.target.name, item.target.itemSeq);
    else changeQuery(item.target.query);
  }

  return (
    <div className="h-full flex flex-col bg-[#F4F7F6]">
      <div className="bg-white flex-shrink-0 border-b border-[#E8EDEB]">
        <StatusBar />
        <div className="px-5 pb-5">
          <h1 className="text-[22px] font-black text-[#222222] mb-4">약 검색</h1>
          {/* Search bar */}
          <form
            role="search"
            className="relative mb-2"
            onSubmit={event => {
              event.preventDefault();
              addRecent(term);
              (document.activeElement as HTMLElement | null)?.blur();
            }}
          >
            <SearchIcon size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-[#AEBFB7]" />
            <input
              type="search"
              enterKeyHint="search"
              value={query}
              onChange={e => changeQuery(e.target.value)}
              placeholder="약 이름을 입력하세요"
              aria-label="약 이름 검색"
              className="w-full bg-[#F4F7F6] rounded-2xl pl-11 pr-10 py-3.5 text-[14px] text-[#222222] placeholder:text-[#AEBFB7] outline-none font-medium [&::-webkit-search-cancel-button]:hidden"
            />
            {query && (
              <button type="button" onClick={() => setQuery('')} aria-label="검색어 지우기" className="absolute right-4 top-1/2 -translate-y-1/2">
                <XIcon size={16} className="text-[#AEBFB7]" />
              </button>
            )}
          </form>
          <p className="text-[11px] text-[#AEBFB7] pl-1 mb-4">예: 아목시실린, 타이레놀</p>

          {/* Pill identification entry card */}
          <button
            onClick={() => navigate('pill-appearance-search')}
            className="w-full flex items-center gap-3 bg-[#47795E]/10 border border-[#47795E]/15 rounded-2xl px-4 py-3.5 text-left active:bg-[#47795E]/15 transition-colors"
          >
            <div className="w-10 h-10 rounded-xl bg-white flex items-center justify-center flex-shrink-0 shadow-sm">
              <PillIcon size={18} className="text-[#47795E]" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[14px] font-bold text-[#222222]">이름을 모를 때</p>
              <p className="text-[12px] text-[#6B7280] mt-0.5">모양 · 색 · 각인으로 찾기</p>
            </div>
            <ChevronRightIcon size={16} className="text-[#47795E] flex-shrink-0" />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto scrollbar-hide px-4 pb-4 space-y-5 pt-4">
        {term ? (
          <section className="space-y-2" aria-label="약품명 검색 결과">
            <h2 className="mb-3 text-[14px] font-bold text-[#222222]">검색 결과</h2>
            {search.result.status === 'error' ? <QueryStatus message="약품 목록을 불러오지 못했어요." retry={search.retry} />
              : search.result.status !== 'success' ? <QueryStatus message="약품을 검색하고 있어요." />
              : search.result.data.items.length === 0 ? <QueryStatus message="검색 결과가 없어요." />
              : <ResultItems items={search.result.data.items} onOpen={item => openMedicine(item.name, item.item_seq, true)} />}
          </section>
        ) : category ? (
          <section className="space-y-2" aria-label={`${category} 카테고리 검색 결과`}>
            <div className="flex items-center justify-between gap-3">
              <h2 className="min-w-0 text-[14px] font-bold text-[#222222]">카테고리 · {category}</h2>
              <button type="button" onClick={() => setCategory('')}
                className="flex shrink-0 items-center gap-1 rounded-full bg-white px-3 py-1.5 text-[12px] font-semibold text-[#6B7280] shadow-sm active:bg-[#F4F7F6]">
                닫기 <XIcon size={12} className="text-[#AEBFB7]" />
              </button>
            </div>
            <p className="rounded-2xl bg-[#47795E]/5 px-3.5 py-2.5 text-[12px] leading-snug text-[#47795E]">
              낱알 식별 데이터(정제·캡슐) 기준 분류예요. 시럽·연고 등은 포함되지 않아요.
            </p>
            {categorySearch.result.status === 'error' ? <QueryStatus message="카테고리 약품 목록을 불러오지 못했어요." retry={categorySearch.retry} />
              : categorySearch.result.status !== 'success' ? <QueryStatus message="카테고리 약품을 불러오고 있어요." />
              : categorySearch.result.data.items.length === 0 ? <QueryStatus message="이 카테고리에 해당하는 약품이 없어요." />
              : <>
                <p className="px-1 text-[12px] text-[#6B7280]">
                  총 {categorySearch.result.data.total.toLocaleString('ko-KR')}건
                  {categorySearch.result.data.total > categorySearch.result.data.items.length
                    && ` · 상위 ${categorySearch.result.data.items.length}건 표시`}
                </p>
                <ResultItems items={categorySearch.result.data.items} onOpen={item => openMedicine(item.name, item.item_seq)} />
                {categorySearch.result.data.total > categorySearch.result.data.items.length && (
                  <button type="button"
                    onClick={() => { keepSearchState(); navigate('pill-appearance-search', { pillSearch: { ...INITIAL_PILL_SEARCH_PARAMS, category } }); }}
                    className="w-full rounded-2xl border border-[#47795E]/20 bg-white px-4 py-3.5 text-left shadow-sm active:bg-[#F4F7F6]">
                    <span className="block text-[13px] font-bold text-[#47795E]">조건을 더해 찾기</span>
                    <span className="mt-0.5 block text-[12px] leading-snug text-[#6B7280]">
                      결과가 많아 일부만 보여 드려요. 낱알 식별 검색에서 {category}에 모양·색·각인 조건을 더할 수 있어요.
                    </span>
                  </button>
                )}
              </>}
          </section>
        ) : <>
        {/* Recent searches */}
        <div>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-[14px] font-bold text-[#222222]">최근 검색어</h2>
            {recent.length > 0 && (
              <button type="button" onClick={clearRecent} className="px-1 py-1 text-[12px] font-semibold text-[#6B7280] active:text-[#222222]">
                전체 삭제
              </button>
            )}
          </div>
          {recent.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {recent.map(r => (
                <div
                  key={r}
                  className="flex max-w-full items-center bg-white rounded-full shadow-sm"
                >
                  <button
                    onClick={() => changeQuery(r)}
                    className="min-w-0 truncate pl-4 pr-1.5 py-2 text-[13px] font-medium text-[#222222] rounded-l-full active:bg-[#F4F7F6] transition-colors"
                  >
                    {r}
                  </button>
                  <button
                    onClick={() => removeRecent(r)}
                    aria-label={`${r} 삭제`}
                    className="shrink-0 pl-1 pr-3 py-2 rounded-r-full active:bg-[#F4F7F6] transition-colors"
                  >
                    <XIcon size={12} className="text-[#AEBFB7]" />
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <p className="bg-white rounded-2xl py-4 text-center text-[12px] text-[#AEBFB7] shadow-sm">
              최근 검색어가 없습니다
            </p>
          )}
        </div>

        {/* Categories: GET /api/pills/search?category= */}
        <div>
          <h2 className="text-[14px] font-bold text-[#222222] mb-3">카테고리</h2>
          <div className="grid grid-cols-3 gap-2">
            {categories.map(c => (
              <button
                key={c}
                type="button"
                onClick={() => setCategory(c)}
                className="bg-white rounded-2xl py-3 text-[13px] font-semibold text-[#222222] shadow-sm active:bg-[#F4F7F6] transition-colors"
              >
                {c}
              </button>
            ))}
          </div>
        </div>

        {/* Representative medicines (고정 목록: 실제 검색 횟수 집계 아님) */}
        <div>
          <h2 className="text-[14px] font-bold text-[#222222] mb-3">대표 의약품</h2>
          <div className="space-y-2">
            {representatives.map(m => (
              <button
                key={m.label}
                onClick={() => openRepresentative(m)}
                className="w-full flex items-center gap-3 bg-white rounded-2xl p-4 shadow-sm active:bg-[#F4F7F6] transition-colors text-left"
              >
                <div className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0" style={{ backgroundColor: m.color + '15' }}>
                  <PillIcon size={16} style={{ color: m.color }} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[13px] font-semibold text-[#222222] truncate">{m.label}</p>
                  <p className="text-[11px] text-[#6B7280] mt-0.5">
                    {m.category}{m.target.kind === 'search' ? ' · 제조사별 제품 검색' : ''}
                  </p>
                </div>
                <ChevronRightIcon size={14} className="text-[#AEBFB7] flex-shrink-0" />
              </button>
            ))}
          </div>
        </div>
        </>}
      </div>

      <BottomNav active="medication-search" />
    </div>
  );
}
