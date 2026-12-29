import type { Definicion } from '../../herramientas/mutar';

// Los mutantes de supabase-huella-de-lo-descartado.sql (29/12/2026).
// Se lanzan con: node claude/herramientas/mutar-cli.mts claude/arneses/par/mutantes-huella-de-lo-descartado.ts
export const definicion: Definicion = {
  fichero: 'supabase-huella-de-lo-descartado.sql',
  arnes: 'claude/arneses/par/supabase-huella-de-lo-descartado',
  proyecto: 'arneses',
  tests: 6,
  mutantes: [
    { nombre: 'no se puede repetir', ancla: 'COLUMN IF NOT EXISTS discarded', cambio: 'COLUMN discarded' },
    { nombre: 'nace con valor por defecto', ancla: 'EXISTS discarded_content_hash text;', cambio: "EXISTS discarded_content_hash text DEFAULT '';" },
    { nombre: 'el tipo no se mira', ancla: "c.data_type = 'text' AND ", cambio: '' },
    { nombre: 'el nulo no se mira', ancla: "c.is_nullable = 'YES' AND c.column_default", cambio: 'c.column_default' },
    { nombre: 'el valor por defecto no se mira', ancla: ' AND c.column_default IS NULL THEN', cambio: ' THEN' },
    { nombre: 'cuenta los documentos, no las huellas', ancla: 'count(discarded_content_hash)', cambio: 'count(*)' },
    { nombre: 'entra la de otro esquema', ancla: "c.table_schema = 'public' AND ", cambio: '' },
    { nombre: 'entra la de otra tabla', ancla: "c.table_name = 'documents' AND ", cambio: '' },
  ],
};
