import { useCallback, useEffect, useMemo, useState } from 'react';
import type { Customer } from './types/database';
import type { AppView, ServiceOrder, RepairTemplate, AccessoryPreset, BrandOption } from './types/order';
import { createEmptyOrder, createDemoOrder } from './data/catalog';
import { isFirebaseConfigured } from './lib/firebase';
import { isDemoSession } from './lib/localDb';
import { useAuth } from './context/AuthContext';
import { BranchProvider } from './context/BranchContext';
import { LoginPage } from './components/auth/LoginPage';
import { VerifyEmailPage } from './components/auth/VerifyEmailPage';
import { AppHeader } from './components/layout/AppHeader';
import { MobileAppChrome } from './components/layout/MobileAppChrome';
import { Sidebar, type NavBadges } from './components/layout/Sidebar';
import { useMobileShell } from './hooks/useMobileShell';
import { OrderWorkspace } from './components/order/OrderWorkspace';
import { SavedOrdersView } from './components/order/SavedOrdersView';
import { WorkshopSettingsPage } from './components/settings/WorkshopSettingsPage';
import { PilotMetricsView } from './components/pilot/PilotMetricsView';
import { MoneyHubView } from './components/finance/MoneyHubView';
import { InventoryHubView } from './components/inventory/InventoryHubView';
import { ExecutiveDashboardView } from './components/dashboard/ExecutiveDashboardView';
import { WorkboardView } from './components/workboard/WorkboardView';
import { getRepairOrder } from './services/orders';
import { listCustomers } from './services/customers';
import { repairOrderToServiceOrder } from './lib/orderMapper';
import { TemplatePicker } from './components/templates/TemplatePicker';
import { CustomersView } from './components/customers/CustomersView';
import { AssetsView } from './components/assets/AssetsView';
import { ClientPortal } from './components/portal/ClientPortal';
import { PublicKbView } from './components/portal/PublicKbView';
import { B2bPortalView } from './components/portal/B2bPortalView';
import { OwnerMobileView } from './components/mobile/OwnerMobileView';
import { loadWorkshopSettings } from './services/workshopSettings';
import { startOfflineSyncLoop } from './services/offlineSync';
import { setWorkshopMoneyConfig } from './lib/currency';
import { canAccessView, navViewsForRole, defaultHomeView } from './lib/permissions';
import { useTheme } from './hooks/useTheme';
import { FirestoreAccessBanner } from './components/layout/FirestoreAccessBanner';
import { probeFirestoreOrgAccess, type FirestoreHealthStatus } from './services/firestoreHealth';
import { isFirestoreActive } from './lib/firebase';

/** Detecta el token del portal público en el hash: #/s/<token> */
function usePublicKb(): boolean {
  return window.location.hash === '#/kb' || window.location.hash.startsWith('#/kb?');
}

function useB2bToken(): string | null {
  const read = () => {
    const m = window.location.hash.match(/^#\/b2b\/([^/?#]+)/);
    return m ? decodeURIComponent(m[1]) : null;
  };
  const [token, setToken] = useState<string | null>(read);
  useEffect(() => {
    const onHash = () => setToken(read());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);
  return token;
}

function usePortalToken(): string | null {
  const read = () => {
    const m = window.location.hash.match(/^#\/s\/([^/?#]+)/);
    return m ? decodeURIComponent(m[1]) : null;
  };
  const [token, setToken] = useState<string | null>(read);
  useEffect(() => {
    const onHash = () => setToken(read());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);
  return token;
}

const STORAGE_ORDERS = 'reparatech-orders';
const STORAGE_COUNTER = 'reparatech-order-counter';

function loadOrders(): ServiceOrder[] {
  try {
    const raw = localStorage.getItem(STORAGE_ORDERS);
    return raw ? (JSON.parse(raw) as ServiceOrder[]) : [];
  } catch {
    return [];
  }
}

function nextOrderNumber(): string {
  const n = Number(localStorage.getItem(STORAGE_COUNTER) || '41') + 1;
  localStorage.setItem(STORAGE_COUNTER, String(n));
  return String(n).padStart(5, '0');
}

function AppShell() {
  const { profile, organization, organizationId, signOut, repairWorkspace } = useAuth();
  const { dark, toggle } = useTheme();

  useEffect(() => {
    if (!profile) return;
    void repairWorkspace().catch(() => {
      /* loadProfile ya mostró error si falló */
    });
  }, [profile?.id, repairWorkspace]);

  useEffect(() => {
    if (!organization) return;
    void loadWorkshopSettings(organization).then((w) => {
      document.documentElement.classList.toggle('rt-density-compact', Boolean(w.compactUi));
      setWorkshopMoneyConfig({
        currencyCode: w.currencyCode,
        localeId: w.localeId,
        defaultTaxPercent: w.defaultTaxPercent,
      });
    });
  }, [organization]);

  useEffect(() => startOfflineSyncLoop(), []);

  const [firestoreHealth, setFirestoreHealth] = useState<FirestoreHealthStatus>('idle');
  const [hideFirestoreBanner, setHideFirestoreBanner] = useState(false);

  useEffect(() => {
    if (!organizationId || !isFirestoreActive()) {
      setFirestoreHealth('idle');
      return;
    }
    let cancelled = false;
    void probeFirestoreOrgAccess(organizationId).then((status) => {
      if (!cancelled) setFirestoreHealth(status);
    });
    return () => {
      cancelled = true;
    };
  }, [organizationId, profile?.id]);

  const [view, setView] = useState<AppView>('orden');
  const [homeViewSet, setHomeViewSet] = useState(false);
  const [orders, setOrders] = useState<ServiceOrder[]>(() => loadOrders());
  const [order, setOrder] = useState<ServiceOrder>(() => {
    const saved = loadOrders();
    if (saved.length > 0) return createEmptyOrder(nextOrderNumber());
    if (isFirebaseConfigured && !isDemoSession()) {
      return createEmptyOrder(nextOrderNumber());
    }
    if (!localStorage.getItem(STORAGE_COUNTER)) {
      localStorage.setItem(STORAGE_COUNTER, '42');
    }
    return createDemoOrder('00042');
  });
  const [toast, setToast] = useState('');
  const [navOpen, setNavOpen] = useState(false);
  const mobileShell = useMobileShell();

  useEffect(() => {
    localStorage.setItem(STORAGE_ORDERS, JSON.stringify(orders));
  }, [orders]);

  const patchOrder = useCallback((patch: Partial<ServiceOrder>) => {
    setOrder((prev) => ({ ...prev, ...patch }));
  }, []);

  const syncOrder = useCallback((patch: Partial<ServiceOrder>) => {
    setOrder((prev) => {
      const next = { ...prev, ...patch };
      setOrders((list) => {
        const idx = list.findIndex((o) => o.orderNumber === next.orderNumber);
        if (idx >= 0) {
          const copy = [...list];
          copy[idx] = next;
          return copy;
        }
        return [next, ...list];
      });
      return next;
    });
  }, []);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2800);
  }, []);

  const navigate = useCallback(
    (v: AppView) => {
      if (!canAccessView(profile?.role, v)) {
        showToast('Tu rol no tiene acceso a esta sección');
        return;
      }
      setView(v);
    },
    [profile?.role, showToast],
  );

  useEffect(() => {
    if (!profile) return;
    if (!homeViewSet) {
      setView(defaultHomeView(profile.role));
      setHomeViewSet(true);
      return;
    }
    if (!canAccessView(profile.role, view)) {
      const allowed = navViewsForRole(profile.role);
      if (allowed.length > 0) setView(allowed[0]);
    }
  }, [profile, view, homeViewSet]);

  const applyTemplate = (t: RepairTemplate) => {
    patchOrder({
      repairWork: t.repairWork,
      declaredFault: t.declaredFault ?? order.declaredFault,
      budget: t.budget ?? order.budget,
    });
    showToast(`Plantilla aplicada: ${t.label}`);
  };

  const applyAccessory = (a: AccessoryPreset) => {
    patchOrder({ accessories: a.label });
    showToast(`Accesorios: ${a.label}`);
  };

  const applyBrand = (b: BrandOption) => {
    patchOrder({ brand: b.id, model: '' });
    showToast(`Marca: ${b.label}`);
  };

  const applyCustomer = (c: Customer) => {
    patchOrder({
      clientName: c.name,
      phone: c.phone,
      document: c.document,
      email: c.email,
      customerId: c.id,
    });
    setView('orden');
    showToast(`Cliente ${c.name} — busca por ${c.phone}`);
  };

  const newOrder = () => {
    setOrder(createEmptyOrder(nextOrderNumber()));
    setView('orden');
    showToast('Nueva orden creada');
  };

  const openOrder = (o: ServiceOrder) => {
    setOrder(o);
    setView('orden');
  };

  const openOrderById = async (orderId: string) => {
    if (!organizationId) return;
    try {
      const ro = await getRepairOrder(orderId);
      if (!ro) {
        showToast('Orden no encontrada');
        return;
      }
      const custs = await listCustomers(organizationId);
      const c = custs.find((x) => x.id === ro.customer_id);
      openOrder(
        repairOrderToServiceOrder(
          ro,
          c
            ? { name: c.name, phone: c.phone, document: c.document, email: c.email }
            : undefined,
        ),
      );
    } catch {
      showToast('No se pudo abrir la orden');
    }
  };

  const navBadges = useMemo<NavBadges>(() => {
    const recepcion = orders.filter(
      (o) => o.status === 'recepcion_incompleta' || o.status === 'recibido',
    ).length;
    const centroTecnico = orders.filter((o) =>
      ['diagnostico', 'esperando_aprobacion', 'esperando_repuesto', 'reparacion', 'control_calidad'].includes(
        o.status,
      ),
    ).length;
    return {
      recepcion,
      'centro-tecnico': centroTecnico,
    };
  }, [orders]);

  return (
    <div className={`cc-root${mobileShell ? ' cc-root--mobile' : ''}`}>
      {mobileShell ? (
        <MobileAppChrome
          view={view}
          userRole={profile?.role}
          userName={profile?.name}
          userEmail={profile?.email}
          dark={dark}
          onToggleTheme={toggle}
          onNavigate={navigate}
          onNewOrder={newOrder}
          onSignOut={() => signOut()}
        />
      ) : (
        <div className="cc-shell-desktop">
          <AppHeader onOpenNav={() => setNavOpen(true)} />
        </div>
      )}

      <div className="cc-body">
        {!mobileShell ? (
          <Sidebar
            view={view}
            userRole={profile?.role}
            badges={navBadges}
            dark={dark}
            open={navOpen}
            orgName={organization?.name}
            userName={profile?.name}
            onToggleTheme={toggle}
            onNavigate={navigate}
            onNewOrder={newOrder}
            onSignOut={() => signOut()}
            onClose={() => setNavOpen(false)}
          />
        ) : null}

        {!mobileShell && navOpen ? (
          <div className="cc-scrim" onClick={() => setNavOpen(false)} aria-hidden="true" />
        ) : null}

        <div className="cc-main-col cc-app-shell">
          <main className="rt-main-shell mx-auto w-full max-w-[1600px] px-4 py-5 pb-12 lg:px-6">
        {firestoreHealth === 'permission-denied' && !hideFirestoreBanner ? (
          <FirestoreAccessBanner onDismiss={() => setHideFirestoreBanner(true)} />
        ) : null}
        {view === 'clientes' && (
          <CustomersView onSelectForOrder={applyCustomer} onToast={showToast} />
        )}

        {view === 'activos' && organizationId && (
          <AssetsView
            orgId={organizationId}
            onToast={showToast}
            onOpenOrder={(id) => void openOrderById(id)}
          />
        )}

        {view === 'orden' && (
          <OrderWorkspace
            order={order}
            onChange={patchOrder}
            onOrderSync={syncOrder}
            onToast={showToast}
            onNew={newOrder}
          />
        )}

        {view === 'plantillas' && (
          <TemplatePicker
            onApplyTemplate={(t) => {
              applyTemplate(t);
              setView('orden');
            }}
            onApplyAccessory={(a) => {
              applyAccessory(a);
              setView('orden');
            }}
            onApplyBrand={(b) => {
              applyBrand(b);
              setView('orden');
            }}
          />
        )}

        {view === 'tablero' && <WorkboardView onOpen={openOrder} onToast={showToast} />}
        {view === 'dashboard' && (
          <ExecutiveDashboardView onToast={showToast} onOpenOrderId={(id) => void openOrderById(id)} />
        )}
        {view === 'contabilidad' && <MoneyHubView onToast={showToast} />}
        {view === 'inventario' && <InventoryHubView onToast={showToast} />}
        {view === 'ordenes' && <SavedOrdersView legacyOrders={orders} onOpen={openOrder} />}
        {view === 'taller' && <WorkshopSettingsPage onToast={showToast} />}
        {view === 'piloto' && <PilotMetricsView onToast={showToast} />}
        {view === 'movil' && (
          <OwnerMobileView
            onNavigate={navigate}
            onOpenOrder={(id) => void openOrderById(id)}
          />
        )}
      </main>

          {toast && (
            <div className="fixed bottom-6 left-1/2 z-[100] -translate-x-1/2 rounded-xl bg-gray-900 px-5 py-3 text-sm font-semibold text-white shadow-xl dark:bg-accent-green">
              {toast}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function App() {
  const { loading, profile, needsEmailVerification } = useAuth();
  const portalToken = usePortalToken();
  const b2bToken = useB2bToken();
  const publicKb = usePublicKb();

  if (publicKb) return <PublicKbView />;
  if (b2bToken) return <B2bPortalView token={b2bToken} />;
  if (portalToken) return <ClientPortal token={portalToken} />;

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center dark:bg-surface-dark">
        <p className="text-sm font-semibold text-gray-500">Cargando ReparaTech PRO…</p>
      </div>
    );
  }

  if (needsEmailVerification) return <VerifyEmailPage />;
  if (!profile) return <LoginPage />;

  return (
    <BranchProvider>
      <AppShell />
    </BranchProvider>
  );
}
