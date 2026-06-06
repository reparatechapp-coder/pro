import { useRef, useState } from 'react';
import { compressImage, fileToDataUrl } from '../../lib/image';
import {
  RECEPTION_PHOTO_MAX_DIM,
  RECEPTION_PHOTO_QUALITY,
} from '../../lib/localReception';
import { useActiveProfile } from '../../profiles';
import { profilePhotos } from '../../profiles/catalog';
import type { PhotoType } from '../../types/database';
import type { ReceptionDraft } from '../../types/reception';

interface Props {
  deviceType: string;
  photos: ReceptionDraft['photos'];
  onCapture: (type: PhotoType, dataUrl: string) => void;
  onRemove: (type: PhotoType) => void;
}

function PhotoSlot({
  label,
  hint,
  required,
  preview,
  onCapture,
  onRemove,
}: {
  label: string;
  hint?: string;
  required: boolean;
  preview?: string;
  onCapture: (dataUrl: string) => void;
  onRemove: () => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  async function handleFile(file: File) {
    setBusy(true);
    try {
      const raw = await fileToDataUrl(file);
      const compressed = await compressImage(raw, RECEPTION_PHOTO_MAX_DIM, RECEPTION_PHOTO_QUALITY);
      onCapture(compressed);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      className={`group relative overflow-hidden rounded-xl border transition-colors ${
        preview
          ? 'border-accent-green/60 bg-accent-green/5'
          : required
            ? 'border-dashed border-brand-300 bg-brand-50/40 dark:border-brand-500/40 dark:bg-brand-500/5'
            : 'border-dashed border-ink-300 dark:border-surface-border'
      }`}
    >
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handleFile(f);
          e.target.value = '';
        }}
      />
      {preview ? (
        <>
          <img src={preview} alt={label} className="aspect-[4/3] w-full object-cover" />
          <div className="absolute left-2 top-2 rounded-md bg-black/70 px-2 py-0.5 text-[11px] font-bold text-white">
            {label}
          </div>
          <div className="absolute inset-x-0 bottom-0 flex gap-1 bg-gradient-to-t from-black/80 to-transparent p-2">
            <button type="button" className="flex-1 rounded-md bg-white/90 py-1 text-xs font-semibold text-ink-800 hover:bg-white" onClick={() => inputRef.current?.click()}>
              Cambiar
            </button>
            <button type="button" className="flex-1 rounded-md bg-red-500/90 py-1 text-xs font-semibold text-white hover:bg-red-500" onClick={onRemove}>
              Quitar
            </button>
          </div>
        </>
      ) : (
        <button
          type="button"
          disabled={busy}
          onClick={() => inputRef.current?.click()}
          className="flex aspect-[4/3] w-full flex-col items-center justify-center gap-1.5 p-3 text-center transition-colors hover:bg-white/60 disabled:opacity-60 dark:hover:bg-surface-elevated"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-lg shadow-card dark:bg-surface-card">
            📷
          </span>
          <span className="text-[13px] font-bold text-ink-700 dark:text-ink-200">{label}</span>
          {required ? (
            <span className="rt-chip bg-brand-100 text-brand-700 dark:bg-brand-500/20 dark:text-brand-200">
              Obligatoria
            </span>
          ) : (
            <span className="text-[10px] font-semibold uppercase tracking-wide text-ink-400">Opcional</span>
          )}
          {hint && <span className="mt-0.5 line-clamp-2 text-[10px] leading-tight text-ink-400">{hint}</span>}
        </button>
      )}
    </div>
  );
}

export function PhotoCaptureGrid({ deviceType, photos, onCapture, onRemove }: Props) {
  const profile = useActiveProfile();
  const { required, optional } = profilePhotos(profile, deviceType);
  const doneRequired = required.filter((p) => photos[p.key as PhotoType]?.data_url).length;

  return (
    <section className="rt-card p-5">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h3 className="rt-section-title">
          <span>📷</span> Evidencia fotográfica
        </h3>
        <span
          className={`rt-chip ${
            doneRequired === required.length
              ? 'bg-accent-green/15 text-accent-green'
              : 'bg-ink-100 text-ink-500 dark:bg-surface-elevated'
          }`}
        >
          {doneRequired}/{required.length} obligatorias
        </span>
      </div>

      {required.length > 0 && (
        <>
          <div className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-ink-500">Obligatorias</div>
          <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
            {required.map((p) => {
              const t = p.key as PhotoType;
              return (
                <PhotoSlot
                  key={t}
                  label={p.label}
                  hint={p.hint}
                  required
                  preview={photos[t]?.data_url}
                  onCapture={(url) => onCapture(t, url)}
                  onRemove={() => onRemove(t)}
                />
              );
            })}
          </div>
        </>
      )}

      {optional.length > 0 && (
        <>
          <div className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-ink-500">
            Opcionales <span className="ml-1 font-normal normal-case text-ink-400">· recomendadas para blindar la orden</span>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {optional.map((p) => {
              const t = p.key as PhotoType;
              return (
                <PhotoSlot
                  key={t}
                  label={p.label}
                  hint={p.hint}
                  required={false}
                  preview={photos[t]?.data_url}
                  onCapture={(url) => onCapture(t, url)}
                  onRemove={() => onRemove(t)}
                />
              );
            })}
          </div>
        </>
      )}
    </section>
  );
}
