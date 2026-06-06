/** Error amigable cuando localStorage / sessionStorage no cabe (típico en APK con muchas fotos). */
export class StorageQuotaError extends Error {
  constructor(message = 'No hay espacio en el dispositivo para guardar más fotos. Quita el video o reduce fotos de órdenes anteriores.') {
    super(message);
    this.name = 'StorageQuotaError';
  }
}

function isQuotaExceeded(err: unknown): boolean {
  if (err instanceof DOMException) {
    return err.name === 'QuotaExceededError' || err.code === 22;
  }
  if (err instanceof Error) {
    return /quota|setitem on storage/i.test(err.message);
  }
  return false;
}

/** Fusiona un patch en un objeto JSON guardado en localStorage. */
export function mergeLocalStorageJson(key: string, patch: Record<string, unknown>): void {
  try {
    const raw = localStorage.getItem(key);
    const base = raw ? (JSON.parse(raw) as Record<string, unknown>) : {};
    localStorage.setItem(key, JSON.stringify({ ...base, ...patch }));
  } catch (err) {
    if (isQuotaExceeded(err)) throw new StorageQuotaError();
    throw err;
  }
}
