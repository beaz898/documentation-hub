/**
 * EL REPARTO EN LOTES DE LA LECTURA BARATA (`claude/Plan_Fase2_En_Sombra.md`, §c; versión mínima para medir, 20/12/2026).
 * Sin tope y sin orden: se leen TODAS las parejas guardadas. Un lote junta consultas enteras hasta unos 8.000 tokens de
 * entrada estimados; una consulta nunca se parte entre dos lotes, y una consulta que sola ya pasa del presupuesto va
 * sola en su lote. Las consultas sin pasajes no van: no hay nada que leer.
 */

/** Un pasaje de una consulta: el mejor trozo de un documento entre los 25 de esa consulta, con su texto. */
export interface PasajeParaLeer {
  documentId: string;
  trozo: number;
  score: number;
  texto: string;
}

/** Una consulta del analizado (con 120 trozos o menos, la consulta i es su trozo i) y sus pasajes. */
export interface ConsultaParaLeer {
  consulta: number;
  texto: string;
  pasajes: PasajeParaLeer[];
}

export interface PasajeDelLote {
  numero: number;
  documentId: string;
  trozo: number;
  texto: string;
}

export interface ConsultaDelLote {
  consulta: number;
  texto: string;
  /** Los pasajes de la consulta, por su número en el lote. */
  pasajes: { numero: number; documentId: string; trozo: number; score: number }[];
}

export interface Lote {
  consultas: ConsultaDelLote[];
  /** Cada pasaje distinto del lote una sola vez, numerado desde 1. */
  pasajes: PasajeDelLote[];
  tokensEstimados: number;
}

/** El presupuesto de entrada por lote (§c del plan). */
export const PRESUPUESTO_DEL_LOTE = 8_000;
/** Caracteres por token (supuesto del plan, §a; el tokenizador de Haiku 5.5 cuenta un 30 % más que el anterior). */
export const CARACTERES_POR_TOKEN = 3;
/** Lo que ocupa el enunciado (supuesto del plan, §a). */
export const TOKENS_DEL_ENUNCIADO = 600;
/** Los rótulos de una consulta y de un pasaje («=== CONSULTA n ===», «--- PASAJE k ---»). */
const ROTULO = 15;

const tokens = (texto: string) => Math.ceil(texto.length / CARACTERES_POR_TOKEN);
const clave = (documentId: string, trozo: number) => `${documentId}#${trozo}`;

/** Lo que añade una consulta a un lote que ya tiene escritos los pasajes de `yaEscritos`. */
function costeDeLaConsulta(c: ConsultaParaLeer, yaEscritos: ReadonlySet<string>): number {
  let n = ROTULO + tokens(c.texto);
  const nuevos = new Set<string>();
  for (const p of c.pasajes) {
    const k = clave(p.documentId, p.trozo);
    if (yaEscritos.has(k) || nuevos.has(k)) n += ROTULO;
    else { nuevos.add(k); n += ROTULO + tokens(p.texto); }
  }
  return n;
}

export function repartirEnLotes(consultas: readonly ConsultaParaLeer[], presupuesto: number = PRESUPUESTO_DEL_LOTE): Lote[] {
  const lotes: Lote[] = [];
  let actual: Lote | null = null;
  let numeroDe = new Map<string, number>();

  const cerrar = () => { if (actual && actual.consultas.length > 0) lotes.push(actual); actual = null; numeroDe = new Map(); };

  for (const c of consultas) {
    if (c.pasajes.length === 0) continue;
    if (actual) {
      const coste = costeDeLaConsulta(c, new Set(numeroDe.keys()));
      if ((actual as Lote).tokensEstimados + coste > presupuesto) cerrar();
    }
    if (!actual) actual = { consultas: [], pasajes: [], tokensEstimados: TOKENS_DEL_ENUNCIADO };
    const lote: Lote = actual;
    lote.tokensEstimados += costeDeLaConsulta(c, new Set(numeroDe.keys()));
    const deLaConsulta: ConsultaDelLote['pasajes'] = [];
    for (const p of c.pasajes) {
      const k = clave(p.documentId, p.trozo);
      let numero = numeroDe.get(k);
      if (numero === undefined) {
        numero = lote.pasajes.length + 1;
        numeroDe.set(k, numero);
        lote.pasajes.push({ numero, documentId: p.documentId, trozo: p.trozo, texto: p.texto });
      }
      deLaConsulta.push({ numero, documentId: p.documentId, trozo: p.trozo, score: p.score });
    }
    lote.consultas.push({ consulta: c.consulta, texto: c.texto, pasajes: deLaConsulta });
  }
  cerrar();
  return lotes;
}
