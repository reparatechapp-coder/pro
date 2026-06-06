import { useRef } from 'react';
import { isFirebaseConfigured } from '../../lib/firebase';
import { normalizeVideoUrl } from '../../lib/videoLink';

/** En modo local el clip va a localStorage — límite bajo para no romper la recepción. */
const MAX_CLIP_MB_LOCAL = 1.2;
const MAX_CLIP_MB_CLOUD = 12;

interface Props {
  videoUrl: string | null;
  videoClipDataUrl: string | null;
  onUrlChange: (url: string | null) => void;
  onClipChange: (dataUrl: string | null) => void;
  onToast: (msg: string) => void;
}

export function ReceptionVideoBlock({
  videoUrl,
  videoClipDataUrl,
  onUrlChange,
  onClipChange,
  onToast,
}: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const allowClip = !isFirebaseConfigured;
  const maxClipMb = allowClip ? MAX_CLIP_MB_LOCAL : MAX_CLIP_MB_CLOUD;

  function applyUrl(raw: string) {
    const n = normalizeVideoUrl(raw);
    onUrlChange(n);
    if (raw.trim() && !n) onToast('Enlace no válido — usa https://…');
  }

  function handleClipFile(file: File) {
    if (!file.type.startsWith('video/')) {
      onToast('Selecciona un archivo de video');
      return;
    }
    if (file.size > maxClipMb * 1024 * 1024) {
      onToast(
        allowClip
          ? `Video muy pesado (máx. ${maxClipMb} MB en modo local). Usa un clip corto o pega el enlace de Drive arriba.`
          : `Video muy pesado (máx. ${maxClipMb} MB). Súbelo a Drive y pega el enlace.`,
      );
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onClipChange(reader.result);
        onToast('Video de recepción guardado en borrador');
      }
    };
    reader.readAsDataURL(file);
  }

  return (
    <section className="rt-card p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h3 className="rt-section-title">
          <span>🎬</span> Video de recepción
        </h3>
        <span className="rt-chip bg-ink-100 text-ink-500">Opcional · DVI</span>
      </div>
      <p className="mb-4 text-xs text-ink-500">
        Graba el estado del equipo al entrar (golpes, encendido, ruidos). El cliente puede verlo en su portal.
      </p>

      <label className="block">
        <span className="rt-label">Enlace al video (Drive, YouTube, etc.)</span>
        <input
          className="rt-input"
          type="url"
          inputMode="url"
          placeholder="https://drive.google.com/…"
          value={videoUrl ?? ''}
          onChange={(e) => applyUrl(e.target.value)}
          onBlur={(e) => applyUrl(e.target.value)}
        />
      </label>

      {videoUrl && (
        <a
          href={videoUrl}
          target="_blank"
          rel="noreferrer"
          className="mt-2 inline-flex text-xs font-semibold text-brand-600 hover:underline"
        >
          Abrir enlace en nueva pestaña →
        </a>
      )}

      {allowClip && (
        <div className="mt-4 rounded-xl border border-dashed border-ink-300 bg-ink-50/80 p-4 dark:border-surface-border dark:bg-surface-elevated">
          <p className="text-xs font-bold text-ink-700">O grabar / subir clip corto (solo modo local)</p>
          <p className="mt-0.5 text-[10px] text-ink-500">
            Máx. {maxClipMb} MB en este dispositivo. Para videos largos usa el enlace de arriba.
          </p>
          <input
            ref={inputRef}
            type="file"
            accept="video/*"
            capture="environment"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleClipFile(f);
              e.target.value = '';
            }}
          />
          {videoClipDataUrl ? (
            <div className="mt-3 space-y-2">
              <video
                src={videoClipDataUrl}
                controls
                className="max-h-48 w-full rounded-lg border border-ink-200 bg-black"
              />
              <div className="flex gap-2">
                <button type="button" className="rt-btn-secondary flex-1 text-xs" onClick={() => inputRef.current?.click()}>
                  Cambiar video
                </button>
                <button
                  type="button"
                  className="rt-btn-ghost flex-1 text-xs text-rose-600"
                  onClick={() => onClipChange(null)}
                >
                  Quitar
                </button>
              </div>
            </div>
          ) : (
            <button type="button" className="rt-btn-secondary mt-3 w-full text-sm" onClick={() => inputRef.current?.click()}>
              📹 Grabar o elegir video
            </button>
          )}
        </div>
      )}
    </section>
  );
}
