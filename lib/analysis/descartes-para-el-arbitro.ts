import type { SupabaseClient } from '@supabase/supabase-js';
import type { Contradiccion } from './lo-recordado';
import { marcarLasDelRapido, SIN_DESCARTES, type DescartesDeLaOrg } from './marcar-descartes-del-rapido';

/**
 * LOS DESCARTES PARA EL ÁRBITRO (D2 del director, 14/12/2026): qué tarjetas de la puerta están descartadas, con la misma
 * regla que la pantalla (`marcarLasDelRapido`: la huella y el tramo). FALLA CERRADO, al revés que el marcado de la
 * pantalla, que si no puede leer enseña sin marcar: aquí, si no se sabe, LANZA, y en esa pasada no se pregunta
 * (`recordar-con-arbitro.ts`). Por eso no le valen las lecturas de la pantalla, que callan sus fallos:
 * `leerDescartesConCitas` devuelve `SIN_DESCARTES` y `leerTextosActuales` un mapa vacío, y `marcarLasDelRapido` se traga
 * el fallo de los textos. Aquí cualquiera de los tres lanza.
 */
export class DescartesNoLeidos extends Error {
  constructor(motivo: string) { super(motivo); this.name = 'DescartesNoLeidos'; }
}

export function descartadasParaElArbitro(p: {
  documentoEnRevision: string | null | undefined;
  leerDescartes: () => Promise<DescartesDeLaOrg>;
  leerTextos: (ids: string[]) => Promise<Map<string, string>>;
  analizado?: { id: string; texto: string };
}): (tarjetas: Contradiccion[]) => Promise<boolean[]> {
  return async tarjetas => {
    const descartes = await p.leerDescartes();
    if (descartes === SIN_DESCARTES) throw new DescartesNoLeidos('descartes');
    let sinTextos = false;
    const m = await marcarLasDelRapido({ discrepancies: tarjetas.map((t): Contradiccion & { dismissed?: boolean } => ({ ...t, dismissed: false })) }, {
      documentoEnRevision: p.documentoEnRevision,
      descartes,
      analizado: p.analizado,
      leerTextos: async ids => {
        try { return await p.leerTextos(ids); } catch (e) { sinTextos = true; throw e; }
      },
    });
    if (sinTextos) throw new DescartesNoLeidos('textos');
    const marcadas = m.discrepancies ?? [];
    if (marcadas.length !== tarjetas.length) throw new DescartesNoLeidos('longitud');
    return marcadas.map(d => d.dismissed === true);
  };
}

/** Los textos de hoy, como `leerTextosActuales`, pero LANZA si la base devuelve error. */
export async function leerTextosOLanzar(supabase: SupabaseClient, orgId: string, ids: string[]): Promise<Map<string, string>> {
  const out = new Map<string, string>();
  if (ids.length === 0) return out;
  const { data, error } = await supabase.from('documents').select('id, full_text').eq('org_id', orgId).in('id', ids);
  if (error) throw new DescartesNoLeidos(`textos ${error.code ?? 'sin_codigo'}`);
  for (const f of (data ?? []) as Array<{ id: string; full_text: string | null }>) {
    if (f.full_text && f.full_text.trim().length > 0) out.set(f.id, f.full_text);
  }
  return out;
}
