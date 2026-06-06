/** Artículo de la base de conocimiento interna del taller (F19). */
export interface KnowledgeArticle {
  id: string;
  organization_id: string;
  /** Perfil/sector: `electronicos`, `taller-vehiculos`, etc. */
  profile_id: string;
  title: string;
  body: string;
  tags: string[];
  device_brand?: string;
  device_model?: string;
  failure_hint?: string;
  /** `public` = visible en portal #/kb (F33) */
  visibility?: 'internal' | 'public';
  author: string;
  created_at: string;
  updated_at: string;
}

export type KnowledgeArticleInput = Omit<
  KnowledgeArticle,
  'id' | 'created_at' | 'updated_at'
>;
