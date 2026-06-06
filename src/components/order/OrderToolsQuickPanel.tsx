import { isElectronicsCatalog } from '../../profiles/catalog';
import { useActiveProfile } from '../../profiles';
import type { RepairTemplate, ServiceOrder } from '../../types/order';
import { QuickConsultsPanel } from '../sidebar/QuickConsultsPanel';
import { QuickTemplate } from '../sidebar/QuickTemplate';

interface Props {
  order: ServiceOrder;
  templateId: string;
  onTemplateSelect: (t: RepairTemplate) => void;
  bare?: boolean;
}

/** Servicio rápido + consultas (pestaña Herramientas en móvil). */
export function OrderToolsQuickPanel({ order, templateId, onTemplateSelect, bare }: Props) {
  const profile = useActiveProfile();
  const electronics = isElectronicsCatalog(profile);

  return (
    <div className={bare ? 'ord-tools-inline' : 'ord-tools__sections'}>
      {!bare ? (
        <header className="ord-tools__head">
          <p className="ord-tools__head-title">Herramientas rápidas</p>
          <p className="ord-tools__head-hint">Plantillas y consultas externas</p>
        </header>
      ) : null}
      <div className="ord-tools__section">
        <QuickTemplate
          embedded
          layout="list"
          selectedId={templateId}
          deviceType={order.deviceType}
          onSelect={onTemplateSelect}
        />
      </div>
      {electronics ? (
        <div className="ord-tools__section">
          <QuickConsultsPanel embedded imei={order.imei} brand={order.brand} />
        </div>
      ) : null}
    </div>
  );
}
