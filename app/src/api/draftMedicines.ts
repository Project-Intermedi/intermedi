import type { AnalysisDraft, AnalysisMedicine } from './analyze';
import type { PillSearchItem } from './pills';

/** 약 검색 선택 모드: 새 약 추가 또는 기존 약(key) 교체 */
export type MedicinePickMode = 'add' | 'replace';
export type PickOutcome = 'added' | 'replaced' | 'duplicate' | 'missing';

const newKey = () => (typeof crypto !== 'undefined' && 'randomUUID' in crypto)
  ? crypto.randomUUID()
  : `m-${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;

/** 초안 안에서 약을 순서와 무관하게 식별하기 위한 화면 전용 키(등록 요청에는 포함되지 않음) */
export function ensureMedicineKeys(draft: AnalysisDraft) {
  for (const medicine of draft.medicines) if (!medicine.key) medicine.key = newKey();
}

/** 서버가 확인한 제품 코드가 있는지. 코드가 없으면 '안전성 확인 불가'로 안내한다. */
export const hasProductCode = (medicine: Pick<AnalysisMedicine, 'product_code'>) => !!medicine.product_code?.trim();

/** 복용 정보는 사용자가 직접 입력한다(자동으로 채우지 않음). */
const emptyDosage = { dose: '', freq: '', days: '', usage: null } as const;

/**
 * 검색 결과(낱알식별 기반 GET /api/pills/search)를 초안 약으로 변환.
 * 서버가 주는 코드는 품목기준코드 item_seq 이므로 문자열 그대로(앞자리 0 보존) product_code 로 보낸다.
 */
export function medicineFromSearch(item: PillSearchItem): AnalysisMedicine {
  const code = typeof item.item_seq === 'string' ? item.item_seq.trim() : '';
  return {
    key: newKey(), name: item.name, product_code: code || null, item_seq: code || null, matched: code ? true : null,
    raw_text: null, match_stage: code ? '검색 선택' : null, distance: null, ...emptyDosage,
  };
}

/** 검색 결과에 없는 약: 이름만 저장하고 제품 코드는 비워 둔다(임의 부여 금지). */
export function medicineFromDirectInput(name: string): AnalysisMedicine {
  return { key: newKey(), name: name.trim(), product_code: null, item_seq: null, matched: false, raw_text: null, match_stage: '직접 입력', distance: null, ...emptyDosage };
}

/**
 * 선택한 약을 초안에 반영한다.
 * - add: 품목기준코드로 비교하고, 확인되지 않은 경우 기존 제품 코드의 정확한 일치만 확인한다.
 * - replace: key 로 찾은 약의 이름·코드를 바꾸고, 복용 정보는 비워 사용자가 다시 입력하게 한다(다른 제품의 복용 정보를 그대로 확정하지 않음).
 */
export function applyPickedMedicine(draft: AnalysisDraft, mode: MedicinePickMode, targetKey: string | undefined, picked: AnalysisMedicine): PickOutcome {
  ensureMedicineKeys(draft);
  const seq = picked.item_seq?.trim();
  const code = picked.product_code?.trim();
  const sameProduct = (m: AnalysisMedicine) => {
    const existingSeq = m.item_seq?.trim();
    if (seq && existingSeq) return seq === existingSeq;
    return !!code && m.product_code?.trim() === code;
  };
  if (mode === 'add') {
    if (draft.medicines.some(sameProduct)) return 'duplicate';
    draft.medicines.push(picked);
    return 'added';
  }
  const index = draft.medicines.findIndex(m => m.key === targetKey);
  if (index < 0) return 'missing';
  if (draft.medicines.some((m, i) => i !== index && sameProduct(m))) return 'duplicate';
  const target = draft.medicines[index];
  draft.medicines[index] = { ...picked, key: target.key, raw_text: target.raw_text };
  return 'replaced';
}
