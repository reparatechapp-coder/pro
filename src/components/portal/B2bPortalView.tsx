import { useEffect, useState } from 'react';
import {
  b2bPortalUrl,
  exportB2bStatementCsv,
  loadB2bPortalData,
  type B2bPortalSummary,
} from '../../services/corporateAccounts';
import { portalUrl } from '../../services/whatsapp';
import { formatMoney, orderChargeAmount } from '../../lib/orderMoney';
import { ReparaTechAppBrand } from '../brand/ReparaTechAppBrand';

const STATUS_ES: Record<string, string> = {
  recepcion_incompleta: 'Recepción incompleta',
  recepcion: 'Recepción',
  diagnostico: 'Diagnóstico',
  esperando_aprobacion: 'Esperando aprobación',
  esperando_repuesto: 'Esperando repuesto',
  en_reparacion: 'En reparación',
  control_calidad: 'Control calidad',
  listo: 'Listo para recoger',
  entregado: 'Entregado',
};

interface Props {
  token: string;
}

export function B2bPortalView({ token }: Props) {
  const [data, setData] = useState<B2bPortalSummary | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    void loadB2bPortalData(token).then((d) => {
      if (alive) setData(d);
      if (alive) setLoading(false);
    });
    return () => {
      alive = false;
    };
  }, [token]);

  if (loading) {
    return (
      <div className="grid min-h-screen place-items-center bg-slate-50 px-4">
        <p className="text-sm text-slate-500">Cargando portal corporativo…</p>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="grid min-h-screen place-items-center bg-slate-50 px-4">
        <div className="max-w-sm rounded-2xl bg-white p-8 text-center shadow-lg">
          <h1 className="text-lg font-bold text-slate-800">Enlace no válido</h1>
          <p className="mt-1 text-sm text-slate-500">Esta cuenta corporativa no existe o el link expiró.</p>
        </div>
      </div>
    );
  }

  const { account } = data;

  return (
    <div className="min-h-screen bg-slate-50 pb-16">
      <header className="bg-slate-900 px-4 py-5 text-white">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-4">
          <ReparaTechAppBrand layout="portal" />
          <div className="text-right text-xs text-slate-400">
            <p className="font-bold text-slate-200">Portal corporativo</p>
            <p>{account.nit || 'Sin NIT'}</p>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl space-y-4 px-4 py-6">
        <section className="rounded-2xl bg-white p-5 shadow-sm">
          <h1 className="text-xl font-bold text-slate-900">{account.name}</h1>
          <p className="mt-1 text-sm text-slate-500">
            Contacto: {account.contact_name || '—'}
            {account.contact_email ? ` · ${account.contact_email}` : ''}
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Plazo de pago referencia: {account.payment_terms_days} días · {data.customers.length} usuario
            {data.customers.length === 1 ? '' : 's'} vinculado
            {data.customers.length === 1 ? '' : 's'}
          </p>
          <button
            type="button"
            className="mt-4 rounded-xl bg-slate-800 px-4 py-2 text-sm font-bold text-white"
            onClick={() => exportB2bStatementCsv(data)}
          >
            Descargar estado de cuenta (CSV)
          </button>
        </section>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Kpi label="Órdenes activas" value={String(data.activeOrders)} />
          <Kpi label="Por aprobar" value={String(data.pendingApproval)} />
          <Kpi label="Listas recoger" value={String(data.readyPickup)} />
          <Kpi label="Saldo pendiente" value={formatMoney(data.totalPending)} highlight />
        </div>

        <section className="rounded-2xl bg-white p-5 shadow-sm">
          <h2 className="text-sm font-bold text-slate-800">Órdenes del convenio</h2>
          {data.orders.length === 0 ? (
            <p className="mt-3 text-sm text-slate-500">No hay órdenes para clientes de esta empresa aún.</p>
          ) : (
            <ul className="mt-3 max-h-[28rem] space-y-2 overflow-y-auto">
              {data.orders.map((o) => {
                const due = orderChargeAmount(o);
                const pending = Math.max(0, due - (o.deposit ?? 0));
                return (
                  <li
                    key={o.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/80 px-3 py-2 text-sm"
                  >
                    <div>
                      <strong>#{o.order_number}</strong>
                      <span className="ml-2 text-slate-600">
                        {o.device_brand} {o.device_model}
                      </span>
                      <p className="text-xs text-slate-500">{STATUS_ES[o.status] ?? o.status}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-mono font-bold text-slate-800">{formatMoney(pending)} pend.</p>
                      {o.share_token && (
                        <a
                          href={portalUrl(o.share_token)}
                          target="_blank"
                          rel="noreferrer"
                          className="text-xs font-bold text-indigo-600 hover:underline"
                        >
                          Ver detalle
                        </a>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <p className="text-center text-[10px] text-slate-400">
          Enlace corporativo: {b2bPortalUrl(account.portal_token)}
        </p>
      </main>
    </div>
  );
}

function Kpi({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  return (
    <div className={`rounded-xl border p-4 ${highlight ? 'border-amber-200 bg-amber-50' : 'border-slate-200 bg-white'}`}>
      <p className="text-[10px] font-bold uppercase text-slate-500">{label}</p>
      <p className={`mt-1 text-lg font-black ${highlight ? 'text-amber-900' : 'text-slate-900'}`}>{value}</p>
    </div>
  );
}
