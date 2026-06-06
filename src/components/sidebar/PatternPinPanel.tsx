import { useState } from 'react';



interface Props {

  pattern: string;

  pin: string;

  onPatternChange: (pattern: string) => void;

  onPinChange: (pin: string) => void;

  embedded?: boolean;

  compact?: boolean;

}



type Tab = 'patron' | 'pin';



function usePatternGeometry(compact: boolean) {

  const size = compact ? 180 : 220;

  const margin = compact ? 28 : 34;

  const gap = (size - margin * 2) / 2;

  const dot = compact ? 36 : 44;



  function center(idx: number) {

    const col = idx % 3;

    const row = Math.floor(idx / 3);

    return { x: margin + col * gap, y: margin + row * gap };

  }



  return { size, dot, center };

}



export function PatternPinPanel({

  pattern,

  pin,

  onPatternChange,

  onPinChange,

  embedded = false,

  compact = false,

}: Props) {

  const [tab, setTab] = useState<Tab>('patron');

  const { size, dot, center } = usePatternGeometry(compact || embedded);



  const sequence = pattern

    .split('-')

    .filter((s) => s !== '')

    .map(Number)

    .filter((n) => n >= 0 && n <= 8);



  function toggleDot(idx: number) {

    if (sequence.includes(idx)) return;

    onPatternChange([...sequence, idx].join('-'));

  }



  function clearPattern() {

    onPatternChange('');

  }



  function appendPin(d: string) {

    if (pin.length >= 12) return;

    onPinChange(pin + d);

  }



  const title = embedded ? (

    <p className="ord-tools__section-title">Desbloqueo del equipo</p>

  ) : (

    <h3 className="rt-section-title mb-3">

      <span>🔐</span> Desbloqueo del equipo

    </h3>

  );



  const body = (

    <>

      <div className="mb-3 flex rounded-lg bg-ink-100 p-1 dark:bg-surface-elevated">

        {(['patron', 'pin'] as Tab[]).map((t) => (

          <button

            key={t}

            type="button"

            onClick={() => setTab(t)}

            className={`flex-1 rounded-md py-1.5 text-xs font-bold uppercase tracking-wide transition-all ${

              tab === t ? 'bg-white text-brand-700 shadow-card dark:bg-surface-card dark:text-brand-200' : 'text-ink-500'

            }`}

          >

            {t === 'patron' ? 'Patrón' : 'PIN / Clave'}

          </button>

        ))}

      </div>



      {tab === 'patron' ? (

        <div>

          <p className="mb-2 text-[12px] text-ink-500">

            Toca los puntos <strong>en el orden</strong> del cliente. El número indica la secuencia.

          </p>

          <div className="ord-pattern-grid mx-auto" style={{ width: size, height: size, position: 'relative' }}>

            <svg width={size} height={size} className="pointer-events-none absolute inset-0" aria-hidden>

              {sequence.slice(1).map((idx, i) => {

                const a = center(sequence[i]);

                const b = center(idx);

                return (

                  <line

                    key={`${sequence[i]}-${idx}`}

                    x1={a.x}

                    y1={a.y}

                    x2={b.x}

                    y2={b.y}

                    stroke="#4f46e5"

                    strokeWidth={3}

                    strokeLinecap="round"

                  />

                );

              })}

            </svg>



            {Array.from({ length: 9 }).map((_, idx) => {

              const pos = center(idx);

              const order = sequence.indexOf(idx);

              const active = order >= 0;

              const half = dot / 2;

              return (

                <button

                  key={idx}

                  type="button"

                  onClick={() => toggleDot(idx)}

                  aria-label={`Punto ${idx + 1}`}

                  className={`absolute flex items-center justify-center rounded-full border-2 text-sm font-bold transition-all ${

                    active

                      ? 'border-brand-600 bg-brand-600 text-white shadow-brand'

                      : 'border-ink-300 bg-white text-transparent hover:border-brand-400 dark:border-surface-border dark:bg-surface-elevated'

                  }`}

                  style={{

                    width: dot,

                    height: dot,

                    left: pos.x - half,

                    top: pos.y - half,

                  }}

                >

                  {active ? order + 1 : '•'}

                </button>

              );

            })}

          </div>



          <div className="mt-3 flex items-center justify-between gap-2">

            <div className="text-[11px] text-ink-500">

              Secuencia:{' '}

              <span className="font-mono font-bold text-ink-800 dark:text-ink-100">

                {sequence.length ? sequence.map((n) => n + 1).join(' → ') : 'sin registrar'}

              </span>

            </div>

            <button type="button" className="rt-btn-ghost px-2 py-1 text-xs" onClick={clearPattern}>

              Limpiar

            </button>

          </div>

        </div>

      ) : (

        <div>

          <p className="mb-2 text-[12px] text-ink-500">PIN o clave numérica del equipo.</p>

          <input

            className="rt-input mb-3 text-center font-mono text-lg tracking-[0.25em]"

            value={pin}

            onChange={(e) => onPinChange(e.target.value.replace(/[^0-9]/g, ''))}

            placeholder="••••"

            inputMode="numeric"

          />

          <div className="grid grid-cols-3 gap-1.5">

            {['1', '2', '3', '4', '5', '6', '7', '8', '9', '←', '0', 'C'].map((key) => (

              <button

                key={key}

                type="button"

                onClick={() => {

                  if (key === 'C') onPinChange('');

                  else if (key === '←') onPinChange(pin.slice(0, -1));

                  else appendPin(key);

                }}

                className={`${compact || embedded ? 'h-9' : 'h-11'} rounded-lg text-sm font-bold transition-colors ${

                  key === 'C'

                    ? 'bg-red-50 text-red-600 hover:bg-red-100 dark:bg-red-500/10 dark:text-red-400'

                    : 'border border-ink-200 bg-white text-ink-700 hover:bg-ink-50 dark:border-surface-border dark:bg-surface-elevated dark:text-ink-200'

                }`}

              >

                {key === 'C' ? 'C' : key}

              </button>

            ))}

          </div>

        </div>

      )}

    </>

  );



  if (embedded) {

    return (

      <div>

        {title}

        {body}

      </div>

    );

  }



  return (

    <section className="rt-card p-4">

      {title}

      {body}

    </section>

  );

}

