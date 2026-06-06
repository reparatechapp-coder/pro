/** Cuenta corporativa B2B (F27). */
export interface CorporateAccount {
  id: string;
  organization_id: string;
  name: string;
  nit: string;
  contact_name: string;
  contact_email: string;
  contact_phone: string;
  /** Token público del portal B2B (#/b2b/...). */
  portal_token: string;
  /** Plazo de pago referencia (días). */
  payment_terms_days: number;
  notes: string;
  created_at: string;
  updated_at: string;
}

export type CorporateAccountInput = Pick<
  CorporateAccount,
  'name' | 'nit' | 'contact_name' | 'contact_email' | 'contact_phone' | 'payment_terms_days' | 'notes'
>;
