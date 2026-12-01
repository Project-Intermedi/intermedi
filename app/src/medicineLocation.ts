import type { MedicineLookup } from './api/medicines';

export function medicineLocation({ code, name, medicineId }: MedicineLookup) {
  const query = new URLSearchParams();
  if (!code && name) query.set('name', name);
  if (medicineId !== undefined) query.set('medicine_id', String(medicineId));
  const path = '/medicine/' + (code ? encodeURIComponent(code) : 'by-name');
  return query.size ? path + '?' + query : path;
}

export function readMedicineLocation({ pathname, search }: Location) {
  if (pathname !== '/medicine' && !pathname.startsWith('/medicine/')) return undefined;
  const match = /^\/medicine\/([^/]+)$/.exec(pathname);
  if (!match) return { invalidMedicineLocation: true };
  const query = new URLSearchParams(search);
  const rawId = query.get('medicine_id');
  const medicineId = rawId === null ? undefined : Number(rawId);
  if (rawId !== null && (!/^[1-9]\d*$/.test(rawId) || !Number.isSafeInteger(medicineId)
    || query.getAll('medicine_id').length !== 1)) return { invalidMedicineLocation: true };

  try {
    const code = decodeURIComponent(match[1]);
    if (code === 'by-name') {
      const name = query.get('name')?.trim();
      if (!name || query.getAll('name').length !== 1) return { invalidMedicineLocation: true };
      return { medicine: { name, medicineId } };
    }
    if (!validMedicineCode(code)) return { invalidMedicineLocation: true };
    return { medicine: { code, medicineId } };
  } catch {
    return { invalidMedicineLocation: true };
  }
}

export function validMedicineCode(code: string) {
  return /^[A-Za-z0-9_-]+$/.test(code) && code !== 'by-name';
}
