import type { MedicineLookup } from './api/medicines';
import type { AnalysisDraft } from './api/analyze';
import type { PillDetail, PillSearchParams } from './features/pill-search/types/pill';
export type ScreenName =
  | 'home'
  | 'camera'
  | 'ai-analysis'
  | 'prescription-review'
  | 'registration-complete'
  | 'integrated-management'
  | 'safety-detail'
  | 'prescription-detail'
  | 'medication-detail'
  | 'medication-search'
  | 'pill-appearance-search'
  | 'pill-search-results'
  | 'pill-search-detail'
  | 'help'
  | 'prescription-edit';

/** Original File can later be appended to FormData; no upload is performed. */
export interface CapturedImage {
  analysisDraft?: AnalysisDraft;
  file: File;
  source: 'camera' | 'gallery';
  width: number;
  height: number;
  createdAt: string;
}

export interface NavParams {
  recordId?: number;
  showAllRecords?: boolean;
  pillSearch?: PillSearchParams;
  pill?: PillDetail;
  capturedImage?: CapturedImage;
  draft?: AnalysisDraft;
  medicine?: MedicineLookup;
  expectedItemSeq?: string;
  invalidMedicineLocation?: boolean;
  medicationSearchQuery?: string;
  medicationSearchCategory?: string;
  /** 약 검색 선택 모드: 처방 초안(draft)에 약을 추가하거나 key 로 지정한 약을 교체 */
  pick?: 'add' | 'replace';
  pickTarget?: string;
  [key: string]: unknown;
}

export interface StackEntry {
  screen: ScreenName;
  params?: NavParams;
}
