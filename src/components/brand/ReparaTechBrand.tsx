import { wordmarkAsset } from './brandAssets';



type Size = 'xs' | 'sm' | 'md' | 'lg' | 'hero';



interface Props {

  size?: Size;

  /** En fondos oscuros: contorno suave para legibilidad (no es un marco ni fondo). */

  variant?: 'light' | 'dark';

  showTagline?: boolean;

  className?: string;

}



const HEIGHT: Record<Size, number> = {

  xs: 18,

  sm: 26,

  md: 40,

  lg: 68,

  hero: 120,

};



export function ReparaTechBrand({ size = 'md', variant = 'light', className = '' }: Props) {

  const { src, aspect } = wordmarkAsset();

  const h = HEIGHT[size];

  const w = Math.round(h * aspect);



  return (

    <span

      className={['rt-brand', variant === 'dark' ? 'rt-brand--on-dark' : 'rt-brand--on-light', className]

        .filter(Boolean)

        .join(' ')}

    >

      <img

        src={src}

        alt="ReparaTech PRO"

        width={w}

        height={h}

        className="rt-brand__img"

        style={{ height: h, width: w }}

        decoding="async"

        draggable={false}

      />

    </span>

  );

}


