interface Props {
  onDismiss?: () => void;
}

export function FirestoreAccessBanner({ onDismiss }: Props) {
  return (
    <div
      className="mx-auto mb-4 max-w-[1600px] rounded-xl border border-amber-300/80 bg-amber-50 px-4 py-3 text-sm text-amber-950 shadow-sm dark:border-amber-600/50 dark:bg-amber-950/40 dark:text-amber-100"
      role="alert"
    >
      <p className="font-extrabold">Firestore bloqueó la lectura (permisos)</p>
      <p className="mt-1 leading-relaxed">
        Las reglas del proyecto parecen correctas; el fallo suele ser la <strong>app en hosting</strong>{' '}
        (consultas sin <code className="rounded bg-black/5 px-1 dark:bg-white/10">organization_id</code>)
        o un perfil sin <code className="rounded bg-black/5 px-1 dark:bg-white/10">organization_id</code>.
        Despliega el build nuevo y vuelve a entrar:
      </p>
      <pre className="mt-2 overflow-x-auto rounded-lg bg-black/5 p-3 text-xs font-semibold dark:bg-black/30">
        {`npm run deploy:hosting`}
      </pre>
      <p className="mt-2 text-xs opacity-90">
        Si acabas de cambiar índices: <code className="rounded bg-black/5 px-1 dark:bg-white/10">npm run deploy:rules</code>.
        En Firestore → Datos, confirma que <code className="rounded bg-black/5 px-1 dark:bg-white/10">profiles/{'{uid}'}</code> y{' '}
        <code className="rounded bg-black/5 px-1 dark:bg-white/10">customers</code> comparten el mismo{' '}
        <code className="rounded bg-black/5 px-1 dark:bg-white/10">organization_id</code>.
      </p>
      {onDismiss ? (
        <button
          type="button"
          className="mt-2 text-xs font-bold underline opacity-80 hover:opacity-100"
          onClick={onDismiss}
        >
          Ocultar aviso
        </button>
      ) : null}
    </div>
  );
}
