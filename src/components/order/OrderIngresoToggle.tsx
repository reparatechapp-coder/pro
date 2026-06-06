interface Props {
  mode: 'rapida' | 'completa';
  onChange: (mode: 'rapida' | 'completa') => void;
}

/** Rápida / Completa — vive en el bloque «Orden de servicio». */
export function OrderIngresoToggle({ mode, onChange }: Props) {
  return (
    <div className="ord-ingreso" role="group" aria-label="Tipo de ingreso">
      <button
        type="button"
        className={`ord-ingreso__btn${mode === 'rapida' ? ' ord-ingreso__btn--on' : ''}`}
        onClick={() => onChange('rapida')}
      >
        Rápida
      </button>
      <button
        type="button"
        className={`ord-ingreso__btn${mode === 'completa' ? ' ord-ingreso__btn--on' : ''}`}
        onClick={() => onChange('completa')}
      >
        Completa
      </button>
    </div>
  );
}
