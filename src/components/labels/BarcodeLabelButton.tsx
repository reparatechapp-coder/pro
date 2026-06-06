import { useState } from 'react';
import { printBarcodeLabel, type LabelPayload } from '../../lib/barcodeLabel';

interface Props {
  payload: LabelPayload;
  className?: string;
  label?: string;
  onToast: (msg: string) => void;
}

export function BarcodeLabelButton({ payload, className = 'rt-btn-secondary text-xs', label = 'Etiqueta QR', onToast }: Props) {
  const [busy, setBusy] = useState(false);

  return (
    <button
      type="button"
      className={className}
      disabled={busy}
      onClick={() => {
        setBusy(true);
        void printBarcodeLabel(payload)
          .then(() => onToast('Etiqueta lista para imprimir'))
          .catch((e) => onToast(e instanceof Error ? e.message : 'Error'))
          .finally(() => setBusy(false));
      }}
    >
      {busy ? '…' : `🏷 ${label}`}
    </button>
  );
}
