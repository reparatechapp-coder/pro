/**
 * Motor de perfiles de industria.
 *
 * El núcleo (cliente, orden, evidencia, firma, presupuesto, aprobación, portal)
 * es común. Lo único que cambia por sector es esta configuración declarativa.
 */

export type ProfileFieldType = 'text' | 'number' | 'select' | 'toggle' | 'date';

export interface ProfileField {
  key: string;
  label: string;
  type: ProfileFieldType;
  required?: boolean;
  options?: string[];
  placeholder?: string;
  hint?: string;
  group?: string;
  /** Condición opcional para mostrar el campo (ej. domicilio). */
  showWhen?: { field: string; equals: string };
}

export interface ProfileStatus {
  /** debe existir como RepairOrderStatus o mapearse a uno */
  id: string;
  label: string;
  /** texto que ve el cliente en el portal (si difiere) */
  clientLabel?: string;
  /** clases tailwind para el badge */
  cls: string;
}

export interface ProfilePhoto {
  key: string;
  label: string;
  hint?: string;
  required?: boolean;
}

export interface ProfileComponent {
  id: string;
  label: string;
}

export interface ProfileBrand {
  id: string;
  label: string;
  emoji?: string;
}

export interface ProfileFault {
  id: string;
  label: string;
  declaredFault: string;
  repairWork: string;
}

/** Plantilla de "servicio rápido": un clic rellena falla, trabajo y presupuesto. */
export interface ProfileServiceTemplate {
  id: string;
  label: string;
  icon: string;
  repairWork: string;
  declaredFault?: string;
  budget?: number;
}

/** Una condición evaluable en recepción (radio): label + opciones. Máx. 3. */
export interface ProfileCondition {
  label: string;
  options: string[];
}

/** Un chequeo sí/no en recepción. Máx. 6. */
export interface ProfileCheck {
  label: string;
}

/** Checklist de estado físico al recibir, adaptado al sector. */
export interface ProfileChecklist {
  /** hasta 3 condiciones (se mapean a los 3 slots de condición) */
  conditions: ProfileCondition[];
  /** hasta 6 chequeos (se mapean a los 6 slots booleanos) */
  checks: ProfileCheck[];
}

/**
 * Subclase de un sector con catálogo 100% propio (ej. dentro de "Taller de
 * vehículos": Carro, Moto, Bicicleta). Cada variante tiene sus categorías,
 * marcas, fallas, campos y componentes específicos.
 */
export interface ProfileVariant {
  id: string;
  label: string;
  icon?: string;
  /** subtipos de esta variante (chips de categoría) */
  categories: string[];
  brands: ProfileBrand[];
  faults: ProfileFault[];
  /** campos propios (placa, kilometraje, talla de cuadro…) */
  fields?: ProfileField[];
  /** componentes de diagnóstico propios */
  components?: ProfileComponent[];
  /** plantillas de servicio rápido propias */
  serviceTemplates?: ProfileServiceTemplate[];
  /** checklist de recepción propio */
  intakeChecklist?: ProfileChecklist;
}

export interface BusinessProfile {
  id: string;
  name: string;
  icon: string;
  tagline: string;
  /** sustantivo del activo recibido */
  assetNoun: string;
  assetNounPlural: string;
  /**
   * Fuente del catálogo de marcas/fallas/categorías del formulario:
   * - 'electronics': usa el catálogo rico de electrónica (data/catalog.ts).
   * - 'profile': usa las marcas/fallas declaradas en este perfil.
   * Por defecto 'profile'.
   */
  catalogMode?: 'electronics' | 'profile';
  /** subtipos / categorías del activo (Carro, Moto, Nevera…) */
  categories?: string[];
  /** marcas del sector (modo 'profile') */
  brands?: ProfileBrand[];
  /** modelos opcionales por marca (id de marca → modelos) */
  models?: Record<string, string[]>;
  /** fallas frecuentes del sector (modo 'profile') */
  faults?: ProfileFault[];
  /** plantillas de servicio rápido del sector (modo 'profile') */
  serviceTemplates?: ProfileServiceTemplate[];
  /** subclases con catálogo propio (ej. Carro / Moto / Bicicleta) */
  variants?: ProfileVariant[];
  /** campos propios del activo */
  fields: ProfileField[];
  /** checklist de recepción del sector (modo 'profile') */
  intakeChecklist?: ProfileChecklist;
  /** flujo de estados de la orden */
  statusFlow: ProfileStatus[];
  /** set de fotos de evidencia */
  photoSet: ProfilePhoto[];
  /** checklist de diagnóstico */
  components: ProfileComponent[];
  /** vocabulario para la UI */
  terms: {
    order: string;
    diagnosis: string;
    budget: string;
    technician: string;
  };
  /** Finanzas / POS / caja — vocabulario y reglas por sector */
  finance?: ProfileFinance;
  /** Inventario y repuestos pendientes — vocabulario por sector */
  inventory?: ProfileInventory;
  /** Panel ejecutivo / SLA — vocabulario por sector */
  executive?: ProfileExecutive;
}

/** Panel ejecutivo (Fase F). */
export interface ProfileExecutive {
  dashboardTitle: string;
  retainedCapitalLabel: string;
  slaTitle: string;
  techEfficiencyTitle: string;
}

/** Configuración de inventario por perfil (Fase E). */
export interface ProfileInventory {
  moduleTitle: string;
  partSingular: string;
  partPlural: string;
  skuLabel: string;
  pendingTitle: string;
  /** Control de cantidades en bodega (false en garantías). */
  enableStock: boolean;
  /** Etiqueta de agrupación del catálogo (secciones creadas por el usuario). */
  sectionSingular: string;
  sectionPlural: string;
  uncategorizedLabel: string;
  searchPlaceholder: string;
}

/** Configuración financiera por perfil de negocio (Fase D). */
export interface ProfileFinance {
  /** Título del módulo POS en la orden */
  posTitle: string;
  /** Etiqueta de línea repuesto en presupuesto */
  partsLabel: string;
  /** Etiqueta de línea mano de obra */
  laborLabel: string;
  /** Botón principal de cobro */
  collectLabel: string;
  /** Mostrar margen bruto en diagnóstico (costo vs venta) */
  showLiveMargin: boolean;
  /** Métodos de pago ofrecidos en este sector */
  paymentMethods: { id: string; label: string }[];
  /** % comisión sugerida sobre mano de obra (reportes) */
  defaultCommissionPercent: number;
}
