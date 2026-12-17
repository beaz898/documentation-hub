import type { DiscardedFindings, DocumentJudgment } from './types';
import type { JudgmentEvidence } from './judge';
import type { StructuralOverlap } from './retrieval';
import type { StoredChunk } from '@/lib/read-chunks';
import type { ParDeTablas } from './table-pairing';
import { getOrderedColumns } from './table-structure';
import { verifyFindings } from './verify-findings';
import type { FindingToVerify } from './verify-findings';
import { bumpCount, decidirLaContradiccion, type CascadeTally } from './decision-de-la-cascada';

// ============================================================
// Verificador de hallazgos: la cascada (F-35)
// ============================================================
//
// Sale de `pipeline.ts` el 17/12/2026 (P1, arquitecto), sin cambiar una línea de lógica, en dos ficheros: éste y
// `decision-de-la-cascada.ts`, que decide cada contradicción. Sólo la llama `runCorePipeline`.

/** Lo que baja a la llamada corta. */
export type ElementoAVerificar = {
  contradiction: DocumentJudgment['contradictions'][number];
  // Índice en judgment.contradictions/evidence.contradictions (F-40):
  // toVerify es un array COMPACTADO (solo lo que cayó a 'pass'), así que su
  // propia posición diverge de ese índice en cuanto un hallazgo anterior
  // tomó otra rama. Sin esto, no hay forma de recuperar el hash correcto
  // más abajo, en results.forEach.
  sourceIndex: number;
  finding: FindingToVerify;
};

/** Lo que el cuerpo del `forEach` leía del ámbito de `applyCascadeToCandidate`; los mismos objetos, no copias. */
export interface ContextoDeLaCascada {
  judgment: DocumentJudgment;
  evidence: JudgmentEvidence;
  newDocumentChunks: StoredChunk[];
  existingChunks: StoredChunk[];
  label: string;
  tablasDelDiff: { emitidos: ParDeTablas[]; sinInterseccion: ParDeTablas[] };
  counts: DiscardedFindings;
  tally: CascadeTally;
  toVerify: ElementoAVerificar[];
  movedToOverlaps: DocumentJudgment['overlappingContent'];
  orderedColumnsFor: (chunk: StoredChunk | null, docChunks: StoredChunk[], side: 'new' | 'existing') => string[] | null;
}

export interface CascadeOutcome {
  judgment: DocumentJudgment;
  tally: CascadeTally;
}

/**
 * Aplica la cascada F-25 (procedencia → determinista → llamada corta) a las
 * CONTRADICCIONES de un candidato. F-35: como etapa de runCorePipeline,
 * después de que judgeAllDocuments termina — nunca dentro de
 * judgeSingleDocument, para que generar y verificar no compartan ámbito de
 * ejecución.
 *
 * Solo contradictions[] pasa por verifyFindings, no overlappingContent[]: la
 * pregunta de verifyFindings ("¿se oponen sobre el mismo dato?") encaja con
 * lo que una contradicción afirma — no con lo que afirma un solapamiento
 * (acuerdo, no oposición). Extender la VERIFICACIÓN a solapamientos es una
 * decisión de diseño aparte, no tomada aquí. overlappingContent sí gana
 * entradas nuevas aquí, por dos vías que no pasan por esa pregunta: la
 * reclasificación de 'reclassify' (contradicción→solapamiento, como antes) y,
 * desde F-45, el solapamiento estructural que ya trae `structuralOverlaps` —
 * ninguna de las dos necesita verifyFindings porque ninguna es un veredicto
 * del juez sobre el que dudar: una viene de la capa determinista, la otra del
 * colapso de filas idénticas (F-44), verificado celda a celda antes de llegar
 * aquí.
 *
 * `evidence` muere al final de esta función: no sale en el `judgment` que
 * devuelve, que es la única pieza que sigue viaje hacia synthesize.
 *
 * F-36: la capa determinista gana una cuarta salida, 'confirm' — misma
 * columna, valores distintos, ya no queda nada que la llamada corta pueda
 * decidir. Sobrevive directamente, sin pasar por verifyFindings.
 *
 * F-38: el topic que sobrevive es el del juez, sin tocar — ninguna etapa
 * reescribe un campo que identifica el hallazgo (costó día y medio de
 * diagnóstico: se buscaba por el nombre de una persona y daba negativo porque
 * una etapa posterior había sustituido ese campo por una plantilla).
 * buildStructuralTopic queda solo como respaldo para cuando el topic del juez
 * venga vacío.
 */
/**
 * EXPORTADA SOLO PARA PODER PROBAR EL CABLEADO (F-89 frente 1, 30/08).
 *
 * No la llama nadie más que `runCorePipeline`. Se exporta porque la decisión de
 * descartar un emparejamiento inválido se podía probar en su función pura pero
 * NO en su camino — y un arreglo cuyo camino no se puede ejercer depende de que
 * el juez repita el fallo, que es justo lo que B.82 dice que no hace.
 *
 * SE PUEDE LLAMAR DESDE LA SUITE sin tocar ningún modelo: esta función solo
 * llega a `verifyFindings` —la única llamada al LLM que tiene— si algún hallazgo
 * sobrevive hasta `toVerify`. Un caso construido para que su único hallazgo se
 * descarte antes no la alcanza nunca.
 */
export async function applyCascadeToCandidate(
  judgment: DocumentJudgment,
  evidence: JudgmentEvidence,
  newDocumentChunks: StoredChunk[],
  existingChunks: StoredChunk[],
  newDocumentName: string,
  label: string,
  structuralOverlaps: StructuralOverlap[],
  /**
   * LAS DOS LISTAS DEL EMPAREJADOR, EN UN OBJETO Y NO SUELTAS.
   *
   * ⚠️ NO ES ESTILO: son dos `ParDeTablas[]` con el MISMO TIPO y destinos
   * OPUESTOS, así que pasarlas posicionalmente permitiría intercambiarlas sin
   * que el compilador dijera nada — y el resultado sería suprimir hallazgos
   * donde hay que verificarlos y al revés. Con nombres, el error tiene que
   * escribirse a propósito.
   * Se hizo tras una mutación que confirmó que el cableado de `runCorePipeline`
   * no lo puede vigilar ninguna batería: esa línea vive donde la suite no llega.
   */
  tablasDelDiff: {
    /** F-89 P4: los que el diff EMITIÓ, o sea sobre los que comparó celda a
     *  celda. Ahí tiene DOMINANCIA y el juez no emite fila-contra-fila.
     *  Vacío = el diff no comparó nada (prosa, tablas sin clave). */
    emitidos: ParDeTablas[];
    /** F-90 P1: los caídos por la TERCERA puerta — clave descubierta y cero
     *  filas comunes. El diff NO comparó nada ahí, así que no hay dominancia
     *  que invocar; lo que hay es una clave que VERIFICA. */
    sinInterseccion: ParDeTablas[];
  },
): Promise<CascadeOutcome> {
  const counts: DiscardedFindings = {};
  const tally: CascadeTally = {
    total: judgment.contradictions.length,
    confirmados: 0,
    confirmadosPorEstructura: 0,
    confirmadosPorJuicio: 0,
    confirmadosSoloPorCumplimiento: 0,
    descartados: 0,
    reclasificados: 0,
  };

  const keptContradictions: DocumentJudgment['contradictions'] = [];
  const movedToOverlaps: DocumentJudgment['overlappingContent'] = [];
  const toVerify: ElementoAVerificar[] = [];

  // F-51: orden de columnas para describeSide (verify-findings.ts), cacheado
  // por tabla — varios hallazgos de este candidato pueden citar la misma
  // tabla, y sin caché se recalcularía (y se volvería a loggear
  // orden_no_parseable) una vez por hallazgo. 'new'/'existing' porque son dos
  // documentos distintos y un mismo tableId literal no podría darse en los
  // dos a la vez, pero el prefijo lo deja explícito igualmente.
  const columnOrderCache = new Map<string, string[]>();
  function orderedColumnsFor(chunk: StoredChunk | null, docChunks: StoredChunk[], side: 'new' | 'existing'): string[] | null {
    if (!chunk || chunk.chunkType !== 'table_row' || !chunk.tableId) return null;
    const cacheKey = `${side}:${chunk.tableId}`;
    let order = columnOrderCache.get(cacheKey);
    if (!order) {
      order = getOrderedColumns(chunk.tableId, docChunks);
      columnOrderCache.set(cacheKey, order);
    }
    return order;
  }

  judgment.contradictions.forEach((c, i) => decidirLaContradiccion(
    { judgment, evidence, newDocumentChunks, existingChunks, label, tablasDelDiff, counts, tally, toVerify, movedToOverlaps, orderedColumnsFor },
    c,
    i,
  ));

  // 2.4 — llamada corta, solo con lo que pasó la capa determinista.
  if (toVerify.length > 0) {
    const { results, counts: verifyCounts } = await verifyFindings(toVerify.map(t => t.finding));
    for (const [key, n] of Object.entries(verifyCounts)) {
      counts[key] = (counts[key] ?? 0) + n;
    }
    results.forEach((r, i) => {
      const original = toVerify[i].contradiction;
      // Hash leído, no recalculado (F-40): mismo sitio que las otras cinco
      // líneas (evidence.contradictions), pero indexado por sourceIndex —
      // el índice de toVerify[i] no sirve aquí, es el de un array compactado.
      const hash = evidence.contradictions[toVerify[i].sourceIndex]?.hash ?? '????????';
      if (r.verdict === 'confirmado') {
        bumpCount(counts, 'confirmado.por_juicio');
        tally.confirmados++;
        tally.confirmadosPorJuicio++;
        if (r.soloPorCumplimiento) tally.confirmadosSoloPorCumplimiento++;
        console.log(`[${label}] · [${hash}] "${original.topic.slice(0, 60)}" → confirmado por juicio`);
        keptContradictions.push({ ...original, severity: r.severity ?? original.severity, confirmedBy: 'juicio' });
      } else {
        // 'mismo_dato_sin_oposicion' y 'sin_relacion' mueren aquí — sus
        // motivos ya están contados dentro de verifyCounts.
        tally.descartados++;
        console.log(`[${label}] · [${hash}] "${original.topic.slice(0, 60)}" → descartado: ${r.verdict}`);
      }
    });
  }

  // 2.5 — fusión de conteos con el discarded que ya traía el judgment
  // (narracionEnCita / citaNoVerificable, de fixQuotesInJudgment). Mismo
  // campo, DocumentJudgment no gana ninguno nuevo — solo se le llena más.
  const mergedDiscarded: DiscardedFindings = { ...(judgment.discarded ?? {}) };
  for (const [key, n] of Object.entries(counts)) {
    mergedDiscarded[key] = (mergedDiscarded[key] ?? 0) + n;
  }

  // F-45: un solapamiento por tabla colapsada (retrieval.ts F-44) — nunca
  // pasó por el juez, así que tampoco pasa por fixQuotesInJudgment (esa
  // verificación ya corrió antes, dentro de judgeSingleDocument, sobre lo que
  // el juez emitió). `evidence`/`evidenceInNewDoc` quedan vacíos a propósito:
  // no hay una cita única que resuma N filas colapsadas — el texto que sí
  // sostiene el hallazgo va en `description`, con las columnas y el valor de
  // cada fila que coincidió.
  const structuralEntries: DocumentJudgment['overlappingContent'] = structuralOverlaps.map(s => {
    const structuralPercent = s.rowsTotal > 0 ? Math.round((s.collapsedCount / s.rowsTotal) * 100) : 0;
    const tableLabel = s.sheetName ? `"${s.sheetName}"` : 'una tabla';
  // ⚠️ SIN LA LISTA DE FILAS (B.122, 2ª mitad — F-94 P2).
  //
  // Hasta el 01/09 esta frase terminaba con `${s.labels.join(', ')}`: las VEINTE
  // FILAS DEL CLIENTE, enteras, nombres y precios incluidos. Medido en el par
  // grande: ~2.200 caracteres que viajaban a los TRES prompts del cliente
  // —`description` es la única cadena que leen— y al jsonb persistido.
  //
  // Y NO SE VEÍAN EN PANTALLA: `ProblemDetail` pinta `comparedValues` cuando los
  // hay y solo cae a `description` si no. Viajaban a todos los prompts y no las
  // leía nadie. Es la peor combinación posible.
  //
  // LA FRASE NO PIERDE INFORMACIÓN AL QUITARLAS, y ésa es la razón de que se
  // pueda: el recuento, el total y las columnas son CAMPOS PROPIOS
  // (`collapsedCount`, `rowsTotal`, `columns`), no se derivan de las filas. Lo
  // que se va es una copia sin lector — la regla de F-94 P3: los datos del
  // cliente se persisten donde se MUESTRAN y van a un modelo solo donde
  // DECIDEN.
  //
  // EL HALLAZGO NO SE RETIRA TODAVÍA, y tiene sucesor declarado: dice dos cosas
  // que el diff aún no dice —en qué columnas coinciden y qué porcentaje—. El día
  // que el diff las calcule por celdas sobre los pares que cubre, este
  // solapamiento se absorbe como una sección más de su tarjeta (F-94 P2). Va a
  // la especificación del diff, no aquí.
    return {
      description:
        `${s.collapsedCount} de ${s.rowsTotal} filas de ${tableLabel} de "${judgment.documentName}" ` +
        `coinciden exactamente, celda a celda, en ${s.columns.join(' y ')} con filas de "${newDocumentName}".`,
      evidence: '',
      evidenceInNewDoc: '',
      confirmedBy: 'estructura',
      structuralPercent,
    };
  });

  return {
    judgment: {
      ...judgment,
      contradictions: keptContradictions,
      overlappingContent: [...judgment.overlappingContent, ...movedToOverlaps, ...structuralEntries],
      ...(Object.keys(mergedDiscarded).length > 0 ? { discarded: mergedDiscarded } : {}),
    },
    tally,
  };
}
