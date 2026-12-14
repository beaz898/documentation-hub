import { compartidos, gruposDeLaPuerta, MINIMO_DE_LA_PUERTA, type LadoUbicado } from '@/lib/analysis/la-puerta';
import { prepararTexto, ubicarCita } from '@/lib/analysis/ubicar-cita';
import type { Tarjeta } from './casos-del-arbitro';

/**
 * LA PUERTA DEL EXAMEN, TEMPORAL como toda la carpeta. La regla vive en el producto desde la fase 2 del identificador
 * (14/12/2026, `lib/analysis/la-puerta.ts`): aquí sólo se le ponen las tarjetas del examen, que traen sus citas en
 * texto y no ubicadas. El examen la importa de allí, nunca al revés.
 * La ruta no la llama (no lee documentos): los grupos del examen están escritos en `casos-de-la-puerta.ts`, y la prueba
 * los vuelve a calcular con esta regla sobre los textos.
 */
export { MINIMO_DE_LA_PUERTA };

/** Lo que comparten dos tarjetas en cada lado, o null si alguna cita no está en su texto. */
export function enCadaLado(x: Tarjeta, y: Tarjeta, analizado: string, candidato: string): { analizado: number; candidato: number } | null {
  const [a, c] = [prepararTexto(analizado), prepararTexto(candidato)];
  const ub = (texto: typeof a, cita: string): LadoUbicado | null => { const u = ubicarCita(texto, cita); return u.estado === 'ubicada' ? { apariciones: u.apariciones, cita } : null; };
  const [xa, ya, xc, yc] = [ub(a, x.analizado), ub(a, y.analizado), ub(c, x.candidato), ub(c, y.candidato)];
  if (!xa || !ya || !xc || !yc) return null;
  return { analizado: compartidos(xa, ya), candidato: compartidos(xc, yc) };
}

/** Los grupos de la puerta de unas tarjetas de un mismo candidato, en el orden de sus primeras tarjetas. */
export function gruposDe(tarjetas: readonly Tarjeta[], analizado: string, candidato: string): { grupos: Tarjeta[][]; sinUbicar: Tarjeta[] } {
  const [a, c] = [prepararTexto(analizado), prepararTexto(candidato)];
  const ub = (texto: typeof a, cita: string): LadoUbicado | null => { const u = ubicarCita(texto, cita); return u.estado === 'ubicada' ? { apariciones: u.apariciones, cita } : null; };
  const lados = tarjetas.map(t => ({ analizado: ub(a, t.analizado), candidato: ub(c, t.candidato) }));
  return {
    grupos: gruposDeLaPuerta(lados).map(g => g.map(i => tarjetas[i])),
    sinUbicar: tarjetas.filter((_, i) => !lados[i].analizado || !lados[i].candidato),
  };
}
