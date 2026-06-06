/** URLs legales públicas (Play Store / in-app). */
export function legalPageUrl(page: 'privacidad' | 'eliminar-cuenta'): string {
  const file = page === 'privacidad' ? 'politica-privacidad.html' : 'eliminar-cuenta.html';
  if (typeof window === 'undefined') return `./${file}`;
  const base = `${window.location.origin}${window.location.pathname}`.replace(/\/[^/]*$/, '/');
  return `${base}${file}`;
}

export const PRIVACY_POLICY_URL = './politica-privacidad.html';
export const DELETE_ACCOUNT_URL = './eliminar-cuenta.html';
