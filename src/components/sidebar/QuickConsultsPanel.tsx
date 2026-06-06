interface Props {
  imei: string;
  brand: string;
  embedded?: boolean;
}

type ConsultLink = {
  id: string;
  label: string;
  hint: string;
  href: string;
  needsImei?: boolean;
};

function linksFor(imei: string, brand: string): ConsultLink[] {
  const imeiClean = imei.replace(/\D/g, '');
  const isApple = /apple|iphone|ipad/i.test(brand);

  const base: ConsultLink[] = [
    {
      id: 'imei-info',
      label: 'Consultar IMEI',
      hint: 'Historial y bloqueo reportado',
      href:
        imeiClean.length >= 14
          ? `https://www.imei.info/?imei=${encodeURIComponent(imeiClean)}`
          : 'https://www.imei.info/',
      needsImei: true,
    },
    {
      id: 'find-device',
      label: 'Buscar equipo (Google)',
      hint: 'Find My Device — Android',
      href: 'https://www.google.com/android/find',
    },
    {
      id: 'samsung-find',
      label: 'Samsung Find',
      hint: 'Ubicación y bloqueo remoto',
      href: 'https://findmymobile.samsung.com/',
    },
    {
      id: 'icloud',
      label: 'Buscar (iCloud)',
      hint: 'Find My — Apple',
      href: 'https://www.icloud.com/find',
    },
  ];

  if (isApple) return [base[3], base[0], base[2], base[1]];
  if (/samsung/i.test(brand)) return [base[2], base[0], base[1], base[3]];
  return base;
}

export function QuickConsultsPanel({ imei, brand, embedded = false }: Props) {
  const links = linksFor(imei, brand);

  const title = embedded ? (
    <p className="ord-tools__section-title">Consultas rápidas</p>
  ) : (
    <>
      <h3 className="rt-section-title mb-1">
        <span>🔎</span> Consultas rápidas
      </h3>
      <p className="mb-3 text-[12px] text-ink-500">
        Abre herramientas externas en una pestaña nueva. Con IMEI registrado, la consulta va precargada.
      </p>
    </>
  );

  const list = (
    <div className={embedded ? 'ord-consult-list' : 'flex flex-col gap-1.5'}>
      {links.map((link) => {
        const disabled = link.needsImei && imei.replace(/\D/g, '').length < 14;
        const className = embedded
          ? 'ord-consult-list__link'
          : `flex flex-col rounded-lg border px-3 py-2 text-left transition-colors ${
              disabled
                ? 'pointer-events-none border-ink-100 bg-ink-50/80 opacity-60 dark:border-surface-border dark:bg-surface-elevated'
                : 'border-ink-200 bg-white hover:border-brand-300 hover:bg-brand-50/40 dark:border-surface-border dark:bg-surface-elevated dark:hover:border-brand-500/40'
            }`;
        return (
          <a
            key={link.id}
            href={link.href}
            target="_blank"
            rel="noopener noreferrer"
            className={className}
            aria-disabled={disabled}
            title={disabled ? 'Registra el IMEI en el paso 2 para abrir con datos' : undefined}
          >
            <span className={embedded ? 'ord-consult-list__label' : 'text-[12px] font-bold text-ink-800 dark:text-ink-100'}>
              {link.label}
            </span>
            <span className={embedded ? 'ord-consult-list__hint' : 'text-[10px] text-ink-500'}>{link.hint}</span>
          </a>
        );
      })}
    </div>
  );

  if (embedded) {
    return (
      <div>
        {title}
        {list}
      </div>
    );
  }

  return (
    <section className="rt-card p-4">
      {title}
      {list}
    </section>
  );
}
