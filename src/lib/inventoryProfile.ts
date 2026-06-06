import type { InventoryPart, InventorySection } from '../types/inventory';

/** Secciones típicas por perfil de negocio (misma fuente que el seed). */
export const PROFILE_SECTION_NAMES: Record<string, string[]> = {
  electronicos: ['Pantallas', 'Baterías', 'Cargadores y puertos', 'Herramientas'],
  'taller-vehiculos': ['Frenos', 'Filtros y fluidos', 'Motor', 'Suspensión'],
  electrodomesticos: ['Refrigeración', 'Cocina', 'Lavado'],
  garantias: ['Repuestos', 'Insumos', 'Documentación'],
};

export function inferProfileFromSectionName(sectionName: string): string | null {
  const key = sectionName.trim().toLowerCase();
  for (const [profileId, names] of Object.entries(PROFILE_SECTION_NAMES)) {
    if (names.some((n) => n.toLowerCase() === key)) return profileId;
  }
  return null;
}

function sectionProfileId(section: InventorySection): string | null {
  return section.profile_id ?? inferProfileFromSectionName(section.name);
}

export function partBelongsToProfile(
  part: InventoryPart,
  sections: InventorySection[],
  profileId: string,
): boolean {
  if (part.profile_id) return part.profile_id === profileId;

  if (part.section_id) {
    const section = sections.find((s) => s.id === part.section_id);
    if (!section) return false;
    const sp = sectionProfileId(section);
    return sp === profileId;
  }

  return false;
}

export function filterPartsForProfile(
  parts: InventoryPart[],
  sections: InventorySection[],
  profileId: string,
): InventoryPart[] {
  return parts.filter((p) => partBelongsToProfile(p, sections, profileId));
}

export function filterSectionsForProfile(
  sections: InventorySection[],
  profileId: string,
): InventorySection[] {
  return sections.filter((s) => {
    const sp = sectionProfileId(s);
    return sp === profileId;
  });
}

/** Agrupa piezas del catálogo por sección para &lt;optgroup&gt;. */
export function catalogOptionGroups(
  parts: InventoryPart[],
  sections: InventorySection[],
  profileId: string,
): { sectionName: string; parts: InventoryPart[] }[] {
  const filtered = filterPartsForProfile(parts, sections, profileId);
  const sectionById = new Map(sections.map((s) => [s.id, s]));
  const groups = new Map<string, InventoryPart[]>();

  for (const p of filtered) {
    const sec = p.section_id ? sectionById.get(p.section_id) : null;
    const label = sec?.name ?? 'Sin sección';
    const list = groups.get(label) ?? [];
    list.push(p);
    groups.set(label, list);
  }

  return [...groups.entries()]
    .sort(([a], [b]) => a.localeCompare(b, 'es'))
    .map(([sectionName, groupParts]) => ({
      sectionName,
      parts: groupParts.sort((a, b) => a.name.localeCompare(b.name, 'es')),
    }));
}
