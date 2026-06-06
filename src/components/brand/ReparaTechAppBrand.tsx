import { wordmarkAsset } from './brandAssets';



interface Props {

  className?: string;

  /** header = barra superior · portal = cabeceras de portal */

  layout?: 'header' | 'portal';

  /** portal suele ir sobre fondo oscuro */

  variant?: 'light' | 'dark';

}



export function ReparaTechAppBrand({

  className = '',

  layout = 'header',

  variant = layout === 'portal' ? 'dark' : 'light',

}: Props) {

  const { src, aspect } = wordmarkAsset();

  const wordH = layout === 'header' ? 30 : 24;

  const wordW = Math.round(wordH * aspect);



  return (

    <span

      className={[

        'rt-app-brand',

        variant === 'dark' ? 'rt-brand--on-dark' : 'rt-brand--on-light',

        layout === 'header' ? 'rt-app-brand--header' : 'rt-app-brand--portal',

        className,

      ]

        .filter(Boolean)

        .join(' ')}

    >

      <img

        src={src}

        alt="ReparaTech PRO"

        width={wordW}

        height={wordH}

        className="rt-app-brand__word rt-brand__img"

        style={{ height: wordH, width: wordW }}

        decoding="async"

        draggable={false}

      />

    </span>

  );

}


