import { useState } from 'react';
import { BRAND_META } from '../../data/catalog';

interface Props {
  brandId: string;
  label: string;
  size?: number;
  /** true = logo a color de marca; false = monocromo segun contexto */
  colored?: boolean;
}

/**
 * Logo de marca: intenta el SVG oficial (simple-icons CDN) y si no existe
 * cae a un monograma con el color de la marca. Funciona offline con el monograma.
 */
export function BrandLogo({ brandId, label, size = 22, colored = true }: Props) {
  const meta = BRAND_META[brandId] ?? { color: '#64748b' };
  const [failed, setFailed] = useState(false);

  const monogram = (
    <span
      className="flex items-center justify-center rounded-md font-extrabold text-white"
      style={{ width: size, height: size, background: meta.color, fontSize: size * 0.5 }}
      aria-hidden
    >
      {label.charAt(0).toUpperCase()}
    </span>
  );

  if (!meta.slug || failed) return monogram;

  const color = colored ? meta.color.replace('#', '') : '';
  const src = `https://cdn.simpleicons.org/${meta.slug}${color ? `/${color}` : ''}`;

  return (
    <img
      src={src}
      alt={label}
      width={size}
      height={size}
      decoding="async"
      loading="lazy"
      onError={() => setFailed(true)}
      style={{ width: size, height: size, objectFit: 'contain' }}
    />
  );
}
