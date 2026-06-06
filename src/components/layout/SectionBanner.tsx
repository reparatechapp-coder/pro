import type { ReactNode } from 'react';

export type SectionBannerVariant =
  | 'tablero'
  | 'panel'
  | 'ordenes'
  | 'metricas'
  | 'taller'
  | 'recepcion'
  | 'inventario'
  | 'dinero'
  | 'clientes'
  | 'activos';

/** Chip de sector del taller (Electrónicos, Garantías, etc.) */
export interface SectionBannerProfile {
  name: string;
  icon?: string;
}

interface SectionBannerProps {
  variant: SectionBannerVariant;
  title: ReactNode;
  /** Etiqueta del módulo (ej. «Panel ejecutivo», «Inventario») */
  eyebrow?: string;
  /** Sector activo — mismo patrón en todas las pantallas */
  profile?: SectionBannerProfile;
  description?: ReactNode;
  aside?: ReactNode;
  /** Menos altura — workspace y vistas densas */
  compact?: boolean;
  /** Con compact: muestra descripción desde md */
  showDescOnMd?: boolean;
  className?: string;
}

export function SectionBanner({
  variant,
  eyebrow,
  profile,
  title,
  description,
  aside,
  compact = false,
  showDescOnMd = false,
  className = '',
}: SectionBannerProps) {
  return (
    <section
      className={[
        'rt-section-banner',
        `rt-section-banner--${variant}`,
        compact ? 'rt-section-banner--compact' : '',
        compact && showDescOnMd ? 'rt-section-banner--show-desc' : '',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      aria-label={typeof title === 'string' ? title : undefined}
    >
      <div className="rt-section-banner__scene" aria-hidden="true" />
      <div className="rt-section-banner__motif" aria-hidden="true" />
      <div className="rt-section-banner__rail" aria-hidden="true" />

      <div className={`rt-section-banner__body${aside ? ' rt-section-banner__body--split' : ''}`}>
        <div className="rt-section-banner__main">
          <div className="rt-section-banner__meta">
            {eyebrow ? <span className="rt-section-banner__badge">{eyebrow}</span> : null}
            {profile ? (
              <span className="rt-section-banner__profile" title={`Perfil: ${profile.name}`}>
                {profile.icon ? (
                  <span className="rt-section-banner__profile-ico" aria-hidden="true">
                    {profile.icon}
                  </span>
                ) : null}
                <span className="rt-section-banner__profile-name">{profile.name}</span>
              </span>
            ) : null}
          </div>

          <h1 className="rt-section-banner__title">{title}</h1>
          {description ? <p className="rt-section-banner__desc">{description}</p> : null}
        </div>

        {aside ? <div className="rt-section-banner__aside">{aside}</div> : null}
      </div>
    </section>
  );
}
