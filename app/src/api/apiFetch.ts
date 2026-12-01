export function apiFetch(path: string, options?: RequestInit): Promise<Response> {
  // A browser may have cached an Access redirect before the user signed in.
  return fetch(path, { ...options, cache: 'no-store', credentials: 'same-origin' });
}
