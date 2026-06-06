/** Sucursal / sede del taller (F10). */
export interface WorkshopBranch {
  id: string;
  organization_id: string;
  name: string;
  /** Código corto (ej. MED, BOG). */
  code: string;
  address?: string;
  phone?: string;
  is_default?: boolean;
  created_at: string;
  updated_at: string;
}

export type BranchInput = Pick<WorkshopBranch, 'name' | 'code' | 'address' | 'phone'>;
