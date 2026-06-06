import { useState } from 'react';

interface Props {
  open: boolean;
  onSubmit: (rating: number, comment: string) => void;
  onSkip: () => void;
}

export function FeedbackModal({ open, onSubmit, onSkip }: Props) {
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
      <div className="rt-card-premium w-full max-w-md p-6 shadow-2xl">
        <h2 className="text-lg font-black">¿Qué tan fácil fue registrar esta orden?</h2>
        <p className="mt-1 text-sm text-gray-500 dark:text-slate-400">
          Tu respuesta ayuda a mejorar el flujo antes del piloto en taller.
        </p>
        <div className="mt-5 flex justify-center gap-2">
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              className={`text-3xl transition-transform hover:scale-110 ${
                rating >= n ? 'opacity-100' : 'opacity-30 grayscale'
              }`}
              onClick={() => setRating(n)}
              aria-label={`${n} estrellas`}
            >
              ⭐
            </button>
          ))}
        </div>
        <textarea
          className="rt-input mt-4 resize-none"
          rows={2}
          placeholder="Comentario opcional…"
          value={comment}
          onChange={(e) => setComment(e.target.value)}
        />
        <div className="mt-5 flex gap-3">
          <button type="button" className="rt-btn-secondary flex-1" onClick={onSkip}>
            Omitir
          </button>
          <button
            type="button"
            className="rt-btn-primary flex-1"
            disabled={rating < 1}
            onClick={() => onSubmit(rating, comment)}
          >
            Enviar
          </button>
        </div>
      </div>
    </div>
  );
}
