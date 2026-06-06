/** Formato legible + secreto criptográfico: RTP{orden}-{base64url 128 bits}. */
const TOKEN_PREFIX = 'RTP';
const ORDER_NUM_WIDTH = 8;
/** 16 bytes → ~128 bits de entropía en el sufijo. */
const SECRET_BYTES = 16;

/** Tokens legacy (pre-B3): RTP12345-ABCD (~21 bits en sufijo). */
const LEGACY_TOKEN_RE = /^RTP\d+-[A-Z0-9]{4}$/;

/** Tokens B3+: RTP00001234-{22+ chars base64url}. */
const SECURE_TOKEN_RE = /^RTP\d+-[A-Za-z0-9_-]{16,48}$/;

function base64UrlFromBytes(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]!);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function randomSecret(): string {
  const bytes = new Uint8Array(SECRET_BYTES);
  crypto.getRandomValues(bytes);
  return base64UrlFromBytes(bytes);
}

function normalizeOrderNumber(orderNumber: string): string {
  const digits = (orderNumber || '0').replace(/\D/g, '');
  return digits.slice(-ORDER_NUM_WIDTH).padStart(ORDER_NUM_WIDTH, '0');
}

/**
 * Genera un token de portal con entropía criptográfica (128 bits en el sufijo).
 * Prefijo RTP + número de orden facilita soporte; el sufijo no es adivinable.
 */
export function makeShareToken(orderNumber = '0'): string {
  return `${TOKEN_PREFIX}${normalizeOrderNumber(orderNumber)}-${randomSecret()}`;
}

export function isValidShareTokenFormat(token: string): boolean {
  if (!token || token.length > 96) return false;
  return SECURE_TOKEN_RE.test(token) || LEGACY_TOKEN_RE.test(token);
}

/** Entropía aproximada del sufijo (bits). Legacy ~21; B3 ~128. */
export function shareTokenEntropyBits(token: string): number | null {
  if (SECURE_TOKEN_RE.test(token)) return SECRET_BYTES * 8;
  if (LEGACY_TOKEN_RE.test(token)) return Math.log2(36 ** 4);
  return null;
}

export function shortShareId(token: string): string {
  return token.split('-')[0] ?? token;
}

export function isLegacyShareToken(token: string): boolean {
  return LEGACY_TOKEN_RE.test(token);
}
