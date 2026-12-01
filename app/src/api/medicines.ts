import type { SafetyResult } from './management';

export interface MedicineLookup {
  code?: string;
  name?: string;
  medicineId?: number;
}

interface PrescriptionDosage {
  dose_once: string;
  times_per_day: string;
  usage: string;
  total_days: string;
  hospital: string;
  issued_at: string;
}

interface LabelDosage {
  usage?: string[];
  storage?: string[];
  valid_term?: string;
}

export interface MedicineDetail {
  item_seq: string;
  name: string;
  entp: string;
  etc_otc: string;
  atc: string;
  image: string | null;
  summary: string;
  summary_is_rule: boolean;
  basic: { efficacy?: string[]; material?: string[]; chart?: string };
  dosage: { label: LabelDosage } & (
    | { source: 'prescription'; prescription: PrescriptionDosage }
    | { source: 'label'; prescription: null }
  );
  caution: {
    personal: SafetyResult;
    label: Partial<Record<'warn' | 'contra' | 'adverse' | 'pregnancy' | 'child' | 'elderly', string[]>>;
  };
  source: string;
}

export function medicinePath({ code, name, medicineId }: MedicineLookup): string | null {
  const query = new URLSearchParams();
  if (!code && name) query.set('name', name);
  if (!code && !name) return null;
  if (medicineId !== undefined) query.set('medicine_id', String(medicineId));
  const path = code ? '/api/medicines/' + encodeURIComponent(code) : '/api/medicines';
  return query.size ? path + '?' + query : path;
}

export function matchesMedicineName(requested: string, actual: string): boolean {
  const normalize = (name: string) => name.normalize('NFKC').replace(/\s+/g, '').toLowerCase();
  return normalize(requested) === normalize(actual);
}
