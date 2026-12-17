/**
 * LOS CONTADORES DE LAS PAREJAS COMPARADAS (17/12/2026, fase 1, commit 2b; `comparaciones-de-parejas.ts`). Su contrato,
 * en claude/Contrato_Contadores.md. Van en un fichero propio, sin dependencias, para que el catálogo (`counters.ts`)
 * no arrastre el troceado ni el hash a quien lo importe. Se emiten SÓLO con la criba en sombra encendida, sólo en el
 * rápido y sólo si el juez corrió; entonces van los cuatro, también a cero. Sólo cuentas: ningún texto, ningún id.
 */
export const CONTADORES_DE_LAS_PAREJAS = [
  'parejas.escritas',
  'parejas.fallo_al_escribir',
  'parejas.sin_huella_del_prompt',
  'parejas.candidatos_sin_huella',
] as const;
