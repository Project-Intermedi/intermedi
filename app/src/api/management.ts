import { apiFetch } from './apiFetch';

export type RecordsStatus = 'taking' | 'done' | 'all';

export interface RecordMedicine {
  id: number;
  name: string;
  spec: string | null;
  taking: boolean;
}

export interface PrescriptionRecord {
  id: number;
  hospital: string | null;
  doctor: string | null;
  issued_at: string | null;
  diagnosis: string | null;
  ends_on: string | null;
  taking_count: number;
  medicines: RecordMedicine[];
}

export interface PrescriptionDetail extends PrescriptionRecord {
  medicines: (RecordMedicine & { product_code: string | null })[];
}

export const recordDetailPath = (id: number) => '/api/records/' + id;

/** 처방 기록 삭제 결과. 서버가 삭제를 확인했을 때만 'deleted'. */
export type DeleteRecordResult = 'deleted' | 'not-found';

/** 삭제 결과가 불확실할 때 호출부가 기록을 다시 조회하도록 한다. */
export class DeleteResultUnknownError extends Error {}

const recordRequestTimeout = 30_000;

async function readRecordJson(response: Response) {
  // 프록시의 빈 404나 인증 화면은 백엔드의 기록 응답이 아니다.
  if (response.redirected || !/^application\/json\b/i.test(response.headers.get('content-type') ?? '')) return null;
  return response.json().catch(() => null);
}

/**
 * 처방 기록 1건 삭제(포함된 약 전체 함께 삭제). 백엔드: DELETE /api/records/{id} → 204 성공, 404 없음.
 * 204는 본문이 없으므로 JSON을 읽지 않는다. 그 밖의 응답·네트워크 오류는 성공으로 처리하지 않는다.
 */
export async function deletePrescriptionRecord(id: number): Promise<DeleteRecordResult> {
  let response: Response;
  try {
    response = await apiFetch(recordDetailPath(id), {
      method: 'DELETE',
      signal: AbortSignal.timeout(recordRequestTimeout),
    });
  } catch {
    throw new DeleteResultUnknownError('삭제 결과를 확인하지 못했어요.');
  }
  if (!response.redirected && response.status === 204) return 'deleted';
  if (response.status === 401) throw new Error('인증이 필요해요. 다시 로그인한 뒤 시도해 주세요.');
  if (response.status === 403) throw new Error('이 처방 기록을 삭제할 권한이 없어요.');
  if (response.status === 404 && (await readRecordJson(response))?.detail === '처방을 찾을 수 없습니다') {
    return 'not-found';
  }
  throw new DeleteResultUnknownError('삭제 결과를 확인하지 못했어요.');
}

/** 기록 존재 여부 재조회: true 있음 · false 없음(404) · null 확인 불가 */
export async function recordExists(id: number): Promise<boolean | null> {
  try {
    const response = await apiFetch(recordDetailPath(id), { signal: AbortSignal.timeout(recordRequestTimeout) });
    if (response.status === 404) {
      return (await readRecordJson(response))?.detail === '없는 기록입니다' ? false : null;
    }
    if (response.status === 200 && (await readRecordJson(response))?.id === id) return true;
    return null;
  } catch {
    return null;
  }
}

export interface SafetyWho { name: string; spec: string; hospital: string }
interface SafetyCombo { a: SafetyWho; b: SafetyWho; plain: string }
interface SafetyDuplicate { effect: string; same_drug: boolean; drugs: SafetyWho[] }
interface SafetyFlagDrug extends SafetyWho { note: string }
export interface SafetyAlert { type: string; guide: string; drugs: SafetyFlagDrug[] }
export interface SafetyResult { combo: SafetyCombo[]; duplicate: SafetyDuplicate[]; alerts: SafetyAlert[] }

export const recordsPath = (status: RecordsStatus) => `/api/records?status=${status}`;
export const safetyPath = '/api/safety';

export function countTaking(records: PrescriptionRecord[]): number {
  return records.reduce((count, record) => count + record.taking_count, 0);
}

export function formatRecordDate(iso: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  return match ? `${match[1]}년 ${Number(match[2])}월 ${Number(match[3])}일` : iso;
}
