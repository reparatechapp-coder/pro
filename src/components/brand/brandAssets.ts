/** Logo oficial — public/brand/logo4.png */

export const LOGO_SRC = '/brand/logo4.png?v=20260606rt6';

/** Proporción logo4.png (1024×153). */
export const LOGO_ASPECT = 1024 / 153;

export function wordmarkAsset(): { src: string; aspect: number } {
  return { src: LOGO_SRC, aspect: LOGO_ASPECT };
}
