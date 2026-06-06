import { useEffect, useMemo, useRef, useState } from 'react';

import { useIsMobile } from '../../hooks/useIsMobile';
import {
  canOpenIntakeTab,
  intakeMobileTabs,
  intakeTabCompletion,
  INTAKE_TAB_MAX,
  validateIntakeTab,
  type IntakeMobileTabId,
} from '../../lib/intakeMobileTabs';
import { isElectronicsCatalog } from '../../profiles/catalog';
import type { ServiceOrder } from '../../types/order';
import { IntakeMobilePanel, OrderIntakeMobileTabs } from './OrderIntakeMobileTabs';
import { PatternPinPanel } from '../sidebar/PatternPinPanel';
import { SignatureCanvas } from '../reception/SignatureCanvas';

import { useAuth } from '../../context/AuthContext';

import { useActiveProfile } from '../../profiles';

import { activeVariant } from '../../profiles/catalog';



/** Textos de ejemplo (placeholders) por sector/variante — cada perfil habla su idioma. */

const INTAKE_HINTS: Record<string, { accessories: string; fault: string }> = {

  electronicos: { accessories: 'Cargador, funda, caja, SIM, memoria SD…', fault: 'No enciende, se queda en el logo…' },

  carro: { accessories: 'Llaves, documentos, tapetes, herramienta…', fault: 'No arranca, ruido al frenar, testigo encendido…' },

  moto: { accessories: 'Llaves, casco, documentos, baúl…', fault: 'No enciende, pierde fuerza, ruido en el motor…' },

  bici: { accessories: 'Candado, luces, guardabarros, accesorios…', fault: 'No cambia bien, frena mal, ruido en la transmisión…' },

  electrodomesticos: { accessories: 'Mangueras, bandejas, control, manual…', fault: 'No enfría, no centrifuga, hace ruido…' },

  garantias: { accessories: 'Empaque, accesorios, factura…', fault: 'Llegó con defecto, no funciona, faltan piezas…' },

};

import { getCustomerByPhone } from '../../services/customers';

import { BrandModelFields } from '../form/BrandModelFields';

import { ProfileExtraFields } from '../form/ProfileExtraFields';

import { FaultQuickPick } from '../form/FaultQuickPick';

import { DeviceTypeSelector } from './DeviceTypeSelector';
import { deviceShowsImeiField } from '../../services/deviceTypes';

import { FinancialSummary } from './FinancialSummary';

import { OrderIngresoToggle } from './OrderIngresoToggle';
import { OrderIntakeFlowBubble } from './OrderIntakeFlowBubble';



interface Props {

  order: ServiceOrder;

  onChange: (patch: Partial<ServiceOrder>) => void;

  onSave: () => void;

  onNew: () => void;

  entryMode: 'rapida' | 'completa';

  onEntryModeChange: (mode: 'rapida' | 'completa') => void;

  onGoReception?: () => void;

  busy?: boolean;

  onTabMessage?: (msg: string) => void;

}



export function ServiceOrderForm({

  order,

  onChange,

  onSave,

  onNew,

  entryMode,

  onEntryModeChange,

  onGoReception,

  busy = false,

  onTabMessage,

}: Props) {

  const isMobile = useIsMobile();

  const [mobileTab, setMobileTab] = useState<IntakeMobileTabId>(1);

  const [mobileTabError, setMobileTabError] = useState('');

  const { organization } = useAuth();

  const profile = useActiveProfile();

  const electronics = isElectronicsCatalog(profile);

  const mobileTabs = intakeMobileTabs(profile);

  const assetLabel = profile.assetNoun.charAt(0).toUpperCase() + profile.assetNoun.slice(1);

  const orgId = organization?.id ?? '';

  const variant = activeVariant(profile, order.deviceType);

  const hints = INTAKE_HINTS[variant?.id ?? profile.id] ?? {

    accessories: 'Accesorios que entrega el cliente…',

    fault: 'Describe la falla declarada por el cliente…',

  };

  const [matchedName, setMatchedName] = useState<string | null>(null);

  const [touched, setTouched] = useState<Record<string, boolean>>({});

  const lastLookup = useRef('');

  const formRef = useRef<HTMLDivElement>(null);



  const isEmpty = (v?: string) => !v || !v.trim();

  const blur = (field: string) => setTouched((t) => ({ ...t, [field]: true }));

  const showErr = (field: string, v?: string) => Boolean(touched[field]) && isEmpty(v);

  const errCls = (field: string, v?: string) =>

    showErr(field, v) ? '!border-rose-400 focus:!border-rose-500 bg-rose-50/40 dark:bg-rose-500/5' : '';



  function onFormKeyDown(e: React.KeyboardEvent) {

    if (e.key !== 'Enter' || e.ctrlKey || e.metaKey) return;

    const t = e.target as HTMLElement;

    if (t.tagName === 'TEXTAREA' || t.tagName === 'BUTTON') return;

    if (t.getAttribute('data-keynav') === 'combobox') return;

    const root = formRef.current;

    if (!root) return;

    const fields = Array.from(

      root.querySelectorAll<HTMLElement>('input, select, textarea'),

    ).filter(

      (el) =>

        !el.hasAttribute('disabled') &&

        !(el as HTMLInputElement).readOnly &&

        el.tabIndex !== -1 &&

        el.offsetParent !== null,

    );

    const i = fields.indexOf(t);

    if (i >= 0 && i < fields.length - 1) {

      e.preventDefault();

      fields[i + 1].focus();

      (fields[i + 1] as HTMLInputElement).select?.();

    }

  }



  const [phoneConflict, setPhoneConflict] = useState<string | null>(null);

  useEffect(() => {
    const digits = order.phone.replace(/\D/g, '');
    if (!orgId || digits.length < 7) {
      setMatchedName(null);
      setPhoneConflict(null);
      return;
    }
    if (digits === lastLookup.current) return;

    const handle = setTimeout(async () => {
      lastLookup.current = digits;
      try {
        const c = await getCustomerByPhone(orgId, order.phone);
        if (!c) {
          setMatchedName(null);
          setPhoneConflict(null);
          return;
        }
        const formName = order.clientName.trim().toLowerCase();
        const dbName = c.name.trim().toLowerCase();
        if (!formName || formName === dbName) {
          setPhoneConflict(null);
          setMatchedName(c.name);
          if (c.id !== order.customerId || (!formName && order.clientName !== c.name)) {
            onChange({
              clientName: formName ? order.clientName : c.name,
              document: c.document,
              email: c.email,
              customerId: c.id,
            });
          }
        } else {
          setMatchedName(null);
          setPhoneConflict(`Este teléfono está registrado a ${c.name}. Verifica el número o el nombre.`);
          if (order.customerId === c.id) {
            onChange({ customerId: undefined });
          }
        }
      } catch {
        /* sin conexión */
      }
    }, 350);

    return () => clearTimeout(handle);
  }, [order.phone, order.clientName, orgId, order.customerId, onChange]);



  useEffect(() => {

    function onKey(e: KeyboardEvent) {

      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {

        e.preventDefault();

        onSave();

      }

    }

    window.addEventListener('keydown', onKey);

    return () => window.removeEventListener('keydown', onKey);

  }, [onSave]);

  const tabDone = intakeTabCompletion(order, profile);

  const intakePercent = useMemo(() => {
    let done = 0;
    for (let i = 1; i <= 3; i++) {
      if (!validateIntakeTab(i as IntakeMobileTabId, order, profile)) done++;
    }
    return Math.round((done / 3) * 100);
  }, [order, profile]);

  function tryOpenTab(target: IntakeMobileTabId) {
    if (!canOpenIntakeTab(target, order, profile)) {
      for (let i = 1; i < target; i++) {
        const err = validateIntakeTab(i as IntakeMobileTabId, order, profile);
        if (err) {
          setMobileTabError(err);
          setMobileTab(i as IntakeMobileTabId);
          onTabMessage?.(err);
          return;
        }
      }
    }
    setMobileTabError('');
    setMobileTab(target);
  }

  function advanceTab() {
    const err = validateIntakeTab(mobileTab, order, profile);
    if (err) {
      setMobileTabError(err);
      onTabMessage?.(err);
      return;
    }
    setMobileTabError('');
    if (mobileTab < INTAKE_TAB_MAX) tryOpenTab((mobileTab + 1) as IntakeMobileTabId);
  }

  return (

    <div className="ord-intake" ref={formRef} onKeyDown={onFormKeyDown}>

      <div className={`ord-intake__shell rt-card${isMobile ? ' ord-intake--tabs' : ''}`}>

        <header className="ord-intake__toolbar">
          <div className="ord-intake__toolbar-main">
            <div className="ord-intake__toolbar-copy">
              <p className="ord-intake__toolbar-kicker">
                {order.dbOrderId ? 'Orden guardada' : 'Recepción'}
              </p>
              <h2 className="ord-intake__toolbar-title">
                {order.dbOrderId ? `Orden #${order.orderNumber}` : 'Datos de la orden'}
              </h2>
            </div>
            {!order.receptionCompleted && (
              <OrderIngresoToggle mode={entryMode} onChange={onEntryModeChange} />
            )}
          </div>

          <div className="ord-intake__toolbar-actions">
            <button type="button" onClick={onSave} className="ord-intake__act ord-intake__act--save">
              <svg className="ord-intake__act-ico" viewBox="0 0 20 20" fill="none" aria-hidden="true">
                <path
                  d="M5.5 4h7.2l2.3 2.3V15a1.5 1.5 0 0 1-1.5 1.5h-8A1.5 1.5 0 0 1 4 15V5.5A1.5 1.5 0 0 1 5.5 4Z"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinejoin="round"
                />
                <path d="M8 4v3.5h4V4M8 13.5h4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
              <span>{order.dbOrderId ? 'Actualizar datos' : 'Guardar Orden'}</span>
            </button>
            {!order.receptionCompleted ? (
              <button type="button" onClick={onNew} className="ord-intake__act ord-intake__act--new">
                <span className="ord-intake__act-ico-wrap" aria-hidden="true">
                  <svg className="ord-intake__act-ico" viewBox="0 0 20 20" fill="none">
                    <path d="M10 5.5v9M5.5 10h9" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" />
                  </svg>
                </span>
                <span>Nueva Orden</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  if (window.confirm('¿Crear una orden nueva? Los datos actuales quedarán guardados.')) onNew();
                }}
                className="ord-intake__act ord-intake__act--new"
              >
                <span className="ord-intake__act-ico-wrap" aria-hidden="true">
                  <svg className="ord-intake__act-ico" viewBox="0 0 20 20" fill="none">
                    <path d="M10 5.5v9M5.5 10h9" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" />
                  </svg>
                </span>
                <span>Crear otra orden</span>
              </button>
            )}
          </div>
        </header>

        <OrderIntakeFlowBubble order={order} onChange={onChange} intakePercent={intakePercent} />

        {isMobile ? (
          <>
            <OrderIntakeMobileTabs
              tabs={mobileTabs}
              active={mobileTab}
              onChange={tryOpenTab}
              done={tabDone}
              canOpen={(id) => canOpenIntakeTab(id, order, profile)}
              onBlocked={(id) => {
                for (let i = 1; i < id; i++) {
                  const err = validateIntakeTab(i as IntakeMobileTabId, order, profile);
                  if (err) {
                    setMobileTabError(err);
                    setMobileTab(i as IntakeMobileTabId);
                    onTabMessage?.(err);
                    return;
                  }
                }
              }}
            />
            {mobileTabError ? (
              <p className="ord-intake-tabbar-err" role="alert">
                {mobileTabError}
              </p>
            ) : null}
          </>
        ) : null}

        {/* Paso 1 — Cliente */}

        <IntakeMobilePanel id={1} active={mobileTab} isMobile={isMobile}>
        <section className="ord-block" aria-labelledby="ord-step-client">

          <header className="ord-block__head">

            <span className="ord-block__num" aria-hidden="true">

              1

            </span>

            <div>

              <h3 className="ord-block__title" id="ord-step-client">

                Cliente y contacto

              </h3>

              <p className="ord-block__hint">Nombre y WhatsApp para acta, PDF y seguimiento.</p>

            </div>

          </header>



          <div className="ord-intake__meta">

            <div>

              <label className="rt-label" htmlFor="order-num">

                Orden

              </label>

              <input id="order-num" className="rt-input font-mono font-bold" value={order.orderNumber} readOnly tabIndex={-1} />

            </div>

            <div>

              <label className="rt-label" htmlFor="order-date">

                Fecha

              </label>

              <input

                id="order-date"

                type="date"

                className="rt-input"

                value={order.date}

                onChange={(e) => onChange({ date: e.target.value })}

              />

            </div>

          </div>



          <div className="ord-intake__fields">

            <div>

              <label className="rt-label" htmlFor="client">

                Cliente <span className="text-rose-500">*</span>

              </label>

              <input

                id="client"

                className={`rt-input ${errCls('client', order.clientName)}`}

                placeholder="Nombre completo"

                value={order.clientName}

                onChange={(e) => onChange({ clientName: e.target.value })}

                onBlur={() => blur('client')}

                aria-invalid={showErr('client', order.clientName)}

              />

              {showErr('client', order.clientName) && (

                <p className="mt-1 text-[11px] font-semibold text-rose-500">Ingresa el nombre del cliente</p>

              )}

            </div>

            <div>

              <div className="mb-1.5 flex items-center justify-between">

                <label className="rt-label mb-0" htmlFor="phone">

                  Teléfono / WhatsApp <span className="text-rose-500">*</span>

                </label>

                {matchedName ? (
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold text-accent-green">✓ {matchedName}</span>
                ) : null}
                {phoneConflict ? (
                  <span className="text-[10px] font-semibold text-amber-700">{phoneConflict}</span>
                ) : null}

              </div>

              <input

                id="phone"

                type="tel"

                inputMode="tel"

                className={`rt-input ${matchedName ? 'border-accent-green/50' : ''} ${errCls('phone', order.phone)}`}

                placeholder="+57 300 123 4567"

                value={order.phone}

                onChange={(e) => {
                  lastLookup.current = '';
                  onChange({ phone: e.target.value, customerId: undefined });
                }}

                onBlur={() => blur('phone')}

                aria-invalid={showErr('phone', order.phone)}

              />

              {showErr('phone', order.phone) && (

                <p className="mt-1 text-[11px] font-semibold text-rose-500">El WhatsApp es obligatorio</p>

              )}

            </div>

            <div>

              <label className="rt-label" htmlFor="doc">

                Documento

              </label>

              <input

                id="doc"

                className="rt-input"

                placeholder="CC / NIT"

                value={order.document}

                onChange={(e) => onChange({ document: e.target.value })}

              />

            </div>

            <div>

              <label className="rt-label" htmlFor="email">

                Dirección / correo

              </label>

              <input

                id="email"

                className="rt-input"

                placeholder="email@cliente.com"

                value={order.email}

                onChange={(e) => onChange({ email: e.target.value })}

              />

            </div>

            <div>

              <label className="rt-label" htmlFor="payment">

                Forma de pago

              </label>

              <select

                id="payment"

                className="rt-input"

                value={order.paymentMethod}

                onChange={(e) => onChange({ paymentMethod: e.target.value as ServiceOrder['paymentMethod'] })}

              >

                <option value="efectivo">Efectivo</option>

                <option value="transferencia">Transferencia</option>

                <option value="tarjeta">Tarjeta</option>

                <option value="nequi">Nequi</option>

                <option value="daviplata">Daviplata</option>

              </select>

            </div>

          </div>

          {isMobile ? (
            <div className="ord-intake-panel__foot">
              <button type="button" className="rt-btn-primary w-full" onClick={advanceTab}>
                Siguiente: {assetLabel} →
              </button>
            </div>
          ) : null}

        </section>
        </IntakeMobilePanel>

        {/* Paso 2 — Equipo (ancho completo, sin desbloqueo aquí) */}

        <IntakeMobilePanel id={2} active={mobileTab} isMobile={isMobile}>
        <section className="ord-block" aria-labelledby="ord-step-device">

          <header className="ord-block__head">

            <span className="ord-block__num" aria-hidden="true">

              2

            </span>

            <div>

              <h3 className="ord-block__title" id="ord-step-device">

                Identidad del {profile.assetNoun}

              </h3>

              <p className="ord-block__hint">

                Tipo, marca, modelo y serie (IMEI solo en celulares). El patrón/PIN va en la barra de herramientas →

              </p>

            </div>

          </header>



          <div className="ord-device-types mb-4">

            <p className="rt-label">Tipo de {profile.assetNoun}</p>

            <DeviceTypeSelector
              value={order.deviceType}
              onChange={(deviceType) => {
                const patch: Partial<typeof order> = { deviceType };
                if (!deviceShowsImeiField(deviceType)) patch.imei = '';
                onChange(patch);
              }}
            />

          </div>



          <div className="space-y-4">

            <BrandModelFields order={order} onChange={onChange} />

            <ProfileExtraFields order={order} onChange={onChange} />

            <div>

              <label className="rt-label" htmlFor="accessories">

                Accesorios que entrega el cliente

              </label>

              <input

                id="accessories"

                className="rt-input"

                placeholder={hints.accessories}

                value={order.accessories}

                onChange={(e) => onChange({ accessories: e.target.value })}

              />

            </div>

          </div>

          {isMobile ? (
            <div className="ord-intake-panel__foot ord-intake-panel__foot--split">
              <button type="button" className="rt-btn-secondary flex-1" onClick={() => tryOpenTab(1)}>
                ← Cliente
              </button>
              <button type="button" className="rt-btn-primary flex-1" onClick={advanceTab}>
                Falla →
              </button>
            </div>
          ) : null}

        </section>
        </IntakeMobilePanel>

        {/* Paso 3 — Falla */}

        <IntakeMobilePanel id={3} active={mobileTab} isMobile={isMobile}>
        <section className="ord-block" aria-labelledby="ord-step-fault">

          <header className="ord-block__head">

            <span className="ord-block__num" aria-hidden="true">

              3

            </span>

            <div>

              <h3 className="ord-block__title" id="ord-step-fault">

                Motivo de ingreso

              </h3>

              <p className="ord-block__hint">Falla declarada, estado físico y trabajo a realizar.</p>

            </div>

          </header>



          <FaultQuickPick deviceType={order.deviceType} onApply={(patch) => onChange(patch)} />



          <div className="ord-intake__fields">

            <div className="ord-intake__fields--span2">

              <label className="rt-label" htmlFor="fault">

                Falla declarada <span className="text-rose-500">*</span>

              </label>

              <textarea

                id="fault"

                rows={4}

                className={`rt-input resize-y ${errCls('fault', order.declaredFault)}`}

                placeholder={hints.fault}

                value={order.declaredFault}

                onChange={(e) => onChange({ declaredFault: e.target.value })}

                onBlur={() => blur('fault')}

                aria-invalid={showErr('fault', order.declaredFault)}

              />

              {showErr('fault', order.declaredFault) && (

                <p className="mt-1 text-[11px] font-semibold text-rose-500">Describe la falla declarada por el cliente</p>

              )}

            </div>

            <div>

              <label className="rt-label" htmlFor="work">

                Reparación / trabajo

              </label>

              <textarea

                id="work"

                rows={4}

                className="rt-input resize-y"

                placeholder="Trabajo a realizar…"

                value={order.repairWork}

                onChange={(e) => onChange({ repairWork: e.target.value })}

              />

            </div>

            <div>

              <label className="rt-label" htmlFor="physical">

                Estado físico al recibir

              </label>

              <textarea

                id="physical"

                rows={4}

                className="rt-input resize-y"

                placeholder={`Golpes, rayones o detalles del ${profile.assetNoun} al recibir…`}

                value={order.physicalState}

                onChange={(e) => onChange({ physicalState: e.target.value })}

              />

            </div>

            <div>

              <label className="rt-label" htmlFor="obs">

                Observaciones / señas

              </label>

              <textarea

                id="obs"

                rows={4}

                className="rt-input resize-y"

                placeholder="Señas particulares, detalles a tener en cuenta…"

                value={order.observations}

                onChange={(e) => onChange({ observations: e.target.value })}

              />

            </div>

          </div>

          {isMobile ? (
            <div className="ord-intake-panel__foot ord-intake-panel__foot--split">
              <button type="button" className="rt-btn-secondary flex-1" onClick={() => tryOpenTab(2)}>
                ← {assetLabel}
              </button>
              <button type="button" className="rt-btn-primary flex-1" onClick={advanceTab}>
                Blindada →
              </button>
            </div>
          ) : null}

        </section>
        </IntakeMobilePanel>

        {!isMobile ? <FinancialSummary embedded order={order} onChange={onChange} /> : null}

        {!isMobile && electronics ? (
          <section className="ord-block">
            <header className="ord-block__head">
              <span className="ord-block__num" aria-hidden="true">5</span>
              <div>
                <h3 className="ord-block__title">Desbloqueo del equipo</h3>
                <p className="ord-block__hint">Patrón o PIN — solo para electrónicos.</p>
              </div>
            </header>
            <div className="ord-pattern-wrap">
              <PatternPinPanel
                embedded
                compact
                pattern={order.pattern}
                pin={order.pin}
                onPatternChange={(pattern) => onChange({ pattern })}
                onPinChange={(pin) => onChange({ pin })}
              />
            </div>
          </section>
        ) : null}

        {!isMobile && onGoReception ? (
          <footer className="ord-intake__foot-cta">
            <button type="button" onClick={onGoReception} className="rt-btn-secondary text-sm" disabled={busy}>
              Continuar a recepción blindada →
            </button>
          </footer>
        ) : null}

        {isMobile ? (
          <IntakeMobilePanel id={4} active={mobileTab} isMobile={isMobile}>
            <section className="ord-block">
              <header className="ord-block__head">
                <span className="ord-block__num" aria-hidden="true">4</span>
                <div>
                  <h3 className="ord-block__title">Recepción blindada</h3>
                  <p className="ord-block__hint">
                    Acceso al {profile.assetNoun} y preparación para evidencia, fotos y firma en recepción.
                  </p>
                </div>
              </header>
              {electronics ? (
                <div className="ord-pattern-wrap">
                  <PatternPinPanel
                    embedded
                    compact
                    pattern={order.pattern}
                    pin={order.pin}
                    onPatternChange={(pattern) => onChange({ pattern })}
                    onPinChange={(pin) => onChange({ pin })}
                  />
                </div>
              ) : (
                <p className="rounded-lg border border-ink-200 bg-ink-50 px-3 py-2.5 text-sm text-ink-600 dark:border-surface-border dark:bg-surface-elevated dark:text-ink-300">
                  Para {profile.assetNounPlural}, documenta llaves, documentos y accesos en accesorios y observaciones.
                </p>
              )}
              {onGoReception ? (
                <footer className="ord-intake-panel__cta mt-4">
                  <button type="button" onClick={onGoReception} className="rt-btn-primary w-full" disabled={busy}>
                    Abrir recepción blindada (fotos y acta) →
                  </button>
                </footer>
              ) : null}
            </section>
            <div className="ord-intake-panel__foot ord-intake-panel__foot--split">
              <button type="button" className="rt-btn-secondary flex-1" onClick={() => tryOpenTab(3)}>
                ← Falla
              </button>
              <button type="button" className="rt-btn-primary flex-1" onClick={advanceTab}>
                Cobros →
              </button>
            </div>
          </IntakeMobilePanel>
        ) : null}

        {isMobile ? (
          <IntakeMobilePanel id={5} active={mobileTab} isMobile={isMobile}>
            <div className="ord-intake__financial ord-block">
              <FinancialSummary embedded order={order} onChange={onChange} />
            </div>
            <section className="ord-block ord-block--signature">
              <header className="ord-block__head">
                <span className="ord-block__num" aria-hidden="true">5</span>
                <div>
                  <h3 className="ord-block__title">Firma del cliente</h3>
                  <p className="ord-block__hint">Aceptación del presupuesto y condiciones de servicio.</p>
                </div>
              </header>
              <SignatureCanvas
                value={order.budgetSignatureDataUrl ?? null}
                signerName={order.clientName}
                onSignerNameChange={(name) => onChange({ clientName: name })}
                onChange={(url) => onChange({ budgetSignatureDataUrl: url })}
              />
            </section>
            <div className="ord-intake-panel__foot ord-intake-panel__foot--split">
              <button type="button" className="rt-btn-secondary flex-1" onClick={() => tryOpenTab(4)}>
                ← Blindada
              </button>
              <button type="button" className="rt-btn-primary flex-1" onClick={onSave}>
                Guardar orden
              </button>
            </div>
          </IntakeMobilePanel>
        ) : null}

      </div>

    </div>

  );

}

