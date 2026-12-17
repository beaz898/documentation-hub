import type { DiscardedFindings, DocumentJudgment, CitaRecompuestaDeLado } from './types';
import type { StoredChunk } from '@/lib/read-chunks';
import type { ContextoDeLaCascada } from './cascada-del-verificador';
import { veredictoDeEmparejamiento } from './emparejamiento-juez';
import { applyDeterministicRules, destinoSinClave } from './finding-rules';
import { ladosParaVerificar, lineaDelContexto, contarSinContexto, contextoDeLaCita, type ContextoDeLaCita, type LadosParaVerificar } from './contexto-de-la-cita';
import { RECOMPUESTA_BLOQUEADA_AL_RECLASIFICAR, RECOMPUESTA_SIN_CONTEXTO_DEL_RESTO } from './repliegue-de-tramo';

/**
 * LA CASCADA DEL VERIFICADOR, LA DECISIÓN DE CADA CONTRADICCIÓN (P1, arquitecto, 17/12/2026).
 * Sale de `pipeline.ts` sin cambiar una línea de lógica: es el cuerpo del `forEach` de `applyCascadeToCandidate`
 * (`cascada-del-verificador.ts`), con lo que leía de fuera en `ContextoDeLaCascada`. Ningún otro fichero la llama.
 */

// Los vecinos y el trozo de la cita que ve el verificador viven en
// `contexto-de-la-cita.ts` desde el 04/10/2026 (B.322): `ladosParaVerificar`.
// Sin lectura nueva: los trozos ya vienen cargados completos para el paso 2a.

/**
 * F-125 (fase 3.1) — EL VERIFICADOR RECIBE LOS TROZOS DE LAS DOS FRASES REALES.
 * Un hallazgo con la marca `recompuesta` publica la frase del ancla; la del
 * resto viaja en la marca. Lo que se verifica es todo lo que sostiene el
 * hallazgo, así que al contexto de cada lado recompuesto se le une el de la
 * frase del resto, con la MISMA función y sin tocarla (`contextoDeLaCita`).
 * Un lado sin marca sale idéntico.
 *
 * DEVUELVE null —y el hallazgo NO se publica, D4— si el contexto de la frase
 * del resto sale VACÍO: `contextoDeLaCita` no la encontró o tocaba más de tres
 * trozos. Publicar sin la frase del resto sería verificar con media protección
 * (decisión del arquitecto, 13/10/2026).
 * ⚠️ LA CONDICIÓN ES «VACÍO», NO «NO AÑADIÓ NINGÚN TROZO». Con las dos frases en
 * el MISMO trozo —LUGAR, trozo 8— la unión no añade nada por definición, y ése
 * es el caso BUENO: el verificador ya tiene la frase del resto dentro del trozo
 * del ancla. Escribirlo como «no añadió» mataría LUGAR en las seis pasadas.
 *
 * CUANDO LA UNIÓN SÍ AÑADE UN TROZO (frases en trozos distintos): `estado:
 * 'cruza'` y vecinos VACÍOS. Los vecinos son los del trozo del ancla, y dejarlos
 * pintaría el «siguiente» pegado detrás del trozo del resto, como si fueran
 * seguidos: vaciarlos debilita al verificador, dejarlos lo engaña, y engañar es
 * peor (arquitecto, 13/10/2026). ⚠️ Desde ese día un `estado: 'cruza'` puede
 * venir también de aquí, no sólo de una cita que cruza trozos de verdad; lo que
 * separa los dos casos es `juez.citas_recompuestas_en_trozos_distintos`.
 */
function conLaFraseDelResto(
  lados: LadosParaVerificar,
  marca: { nuevo?: CitaRecompuestaDeLado; existente?: CitaRecompuestaDeLado } | undefined,
  chunksNuevo: StoredChunk[],
  chunksExistente: StoredChunk[],
): LadosParaVerificar | null {
  if (!marca) return lados;
  let restoSinContexto = false;
  const unir = (ctx: ContextoDeLaCita, chunks: StoredChunk[], lado: CitaRecompuestaDeLado | undefined): ContextoDeLaCita => {
    if (!lado) return ctx;
    const trozo = chunks.find(t => t.chunkIndex === lado.fraseDelResto.chunkIndex) ?? null;
    const delResto = contextoDeLaCita(chunks, trozo, lado.fraseDelResto.texto);
    if (delResto.trozos.length === 0) { restoSinContexto = true; return ctx; }
    const anadidos = delResto.trozos.filter(t => !ctx.trozos.includes(t));
    if (anadidos.length === 0) return ctx; // el mismo trozo: el caso bueno
    return { trozos: [...ctx.trozos, ...anadidos], vecinos: { previous: null, next: null }, estado: 'cruza' };
  };
  const nuevo = unir(lados.nuevo, chunksNuevo, marca.nuevo);
  const existente = unir(lados.existente, chunksExistente, marca.existente);
  if (restoSinContexto) return null;
  return {
    nuevo,
    existente,
    campos: { newNeighbours: nuevo.vecinos, existingNeighbours: existente.vecinos, newTrozos: nuevo.trozos, existingTrozos: existente.trozos },
  };
}

export function bumpCount(counts: DiscardedFindings, key: string): void {
  counts[key] = (counts[key] ?? 0) + 1;
}

export interface CascadeTally {
  total: number;
  confirmados: number;
  /** De los confirmados: cuántos por la capa determinista (F-36, 'confirm'). */
  confirmadosPorEstructura: number;
  /** De los confirmados: cuántos por la llamada corta. F-36: "es la métrica
   *  que os dirá cuánto trabajo hace cada capa". */
  confirmadosPorJuicio: number;
  /** De los de juicio: cuántos confirmó SÓLO la pregunta 2, la del cumplimiento, sin oposición en la del dato
   *  (verify-findings.ts, veredictoDeLasDosRespuestas; F-130 paso 2, 02/11/2026). Es lo que antes moría sin la marca. */
  confirmadosSoloPorCumplimiento: number;
  descartados: number;
  reclasificados: number;
}

export function decidirLaContradiccion(ctx: ContextoDeLaCascada, c: DocumentJudgment['contradictions'][number], i: number): void {
  const { judgment, evidence, newDocumentChunks, existingChunks, label, tablasDelDiff, counts, tally, toVerify, movedToOverlaps, orderedColumnsFor } = ctx;
  // '????????' salta a la vista si esto alguna vez dispara: significa que
  // evidence.contradictions se desalineó con judgment.contradictions, no que
  // no hay chunks. No se hace opcional en silencio (F-38).
  const ev = evidence.contradictions[i] ?? {
    hash: '????????',
    newChunk: null,
    existingChunk: null,
    newColumns: null,
    existingColumns: null,
  };

  // 2.2 — capa determinista, con las cells de los dos lados (null si el
  // chunk falta o si no es una fila de tabla: applyDeterministicRules trata
  // ambos casos igual, ya que solo le importan las cells, no si el chunk
  // existe).
  // F-70: se izan a constantes porque ahora las leen dos cosas — la regla y,
  // si confirma, el emparejamiento de valores. Un solo origen para las dos.
  const newCells = ev.newChunk?.cells ?? null;
  const existingCells = ev.existingChunk?.cells ?? null;

  // ── LA VERIFICACIÓN DE IDENTIDAD, ANTES QUE NADA (F-89 P2, F-93 P1) ──
  //
  // Dos filas que el juez enfrenta son la misma entidad, o no lo son. Eso lo
  // dice la CLAVE, y se comprueba antes de cualquier otra cosa porque ninguna
  // decisión posterior significa nada sobre un emparejamiento inventado: era
  // el fallo de B.124, sellar por estructura una oposición entre dos filas
  // distintas.
  //
  // ⚠️ SE COMPRUEBA SOBRE LAS DOS LISTAS, Y HASTA EL 01/09 SOLO SE HACÍA
  // SOBRE UNA. La guarda de la 3ª puerta miraba `sinInterseccion`; sobre los
  // pares EMITIDOS no se verificaba identidad ninguna, porque la supresión
  // estaba escrita `if (cobertura !== 'sin_cobertura')` y se llevaba por
  // `cubierto_por_diff` tanto a las filas que ERAN pareja como a las que NO.
  // Medido en producción el 31/08: dc678e1b —EST-02 contra EST-03, el falso
  // de B.124— murió como `cubierto_por_diff`, no como emparejamiento
  // inválido, y por eso este contador llevaba a cero desde que se creó.
  // F-93 P1 da por hecho que ese caso «muere en identidad»; no era cierto, y
  // esto lo hace cierto. Su contador PASA A MOVERSE: no es que algo empiece a
  // fallar, es que empieza a contarse con su nombre.
  //
  // POR QUÉ IMPORTA AHORA Y NO ANTES: con el orden nuevo, un hallazgo sobre
  // filas no emparejadas de un par emitido ya no se suprime —la supresión
  // exige que sean pareja— así que sin esta comprobación caería a R2, saldría
  // `confirm` y el punto 4 lo degradaría a la llamada corta. El falso de
  // B.124 volvería vivo por la puerta que abrió la lectura C.
  const identidadEmitidos = veredictoDeEmparejamiento(tablasDelDiff.emitidos, ev.newChunk, ev.existingChunk);
  const identidadTerceraPuerta = veredictoDeEmparejamiento(tablasDelDiff.sinInterseccion, ev.newChunk, ev.existingChunk);
  if (identidadEmitidos === 'no_pareja' || identidadTerceraPuerta === 'no_pareja') {
    bumpCount(counts, 'descartado.emparejamiento_invalido');
    tally.descartados++;
    console.log(
      `[${label}] · [${ev.hash}] "${(c.topic ?? '(sin titulo)').slice(0, 60)}" → descartado: ` +
      `emparejamiento_invalido (la clave dice que esas dos filas no son la misma entidad)`
    );
    return;
  }

  const verdict = applyDeterministicRules({
    newDocSays: c.newDocSays,
    existingDocSays: c.existingDocSays,
    newCells,
    existingCells,
    newColumns: ev.newColumns,
    existingColumns: ev.existingColumns,
  });

  if (verdict.outcome === 'discard') {
    bumpCount(counts, `descartado.${verdict.reason}`);
    tally.descartados++;
    console.log(`[${label}] · [${ev.hash}] "${c.topic.slice(0, 60)}" → descartado: ${verdict.reason}`);
    return;
  }

  // ── LA SUPRESIÓN, DESPUÉS DE R2 Y CONSUMIENDO SU VEREDICTO (F-93 P1) ──
  //
  // F-89 P4: el juez no aporta nada sobre un dato que el diff ya comparó —en
  // el mejor caso un duplicado, en el peor un emparejamiento inventado—.
  //
  // ⚠️ EL DATO ES LA OPOSICIÓN, NO LA CITA, y ahí estaba el error de F-92 P1
  // que F-93 corrige. Lo que el juez CITA es testimonio sobre su propio
  // comportamiento —a veces la fila entera, a veces una celda—; lo que el
  // hallazgo TRATA es dónde difieren los valores. Medido: con la fila entera
  // citada, las columnas declaradas son NUEVE y la oposición es UNA.
  //
  // EL PREDICADO (F-93 P1):
  //   suprimir(h) ⇔ par(h) ∈ emitidos
  //               ∧ (fila_a, fila_b)(h) ∈ emparejadas(par)
  //               ∧ R2.differingColumns(h) ≠ ∅
  //
  // Las dos primeras condiciones son `identidadEmitidos === 'pareja'`, ya
  // calculado arriba. La tercera es `verdict.outcome === 'confirm'`, y la
  // equivalencia no es casual: R2 solo devuelve `confirm` cuando alguna
  // columna citada común difiere; si ninguna difiere devuelve `equivalentes`,
  // y si no hay comunes, `sin_columna_comun`.
  //
  // LAS TRES FORMAS DEL CONJUNTO, declaradas (la cuarta pieza, F-93):
  //   · NO VACÍO  → hay oposición y el diff la comparó → se suprime.
  //   · VACÍO     → `equivalentes` o `sin_columna_comun`: no hay oposición
  //                 que el diff pueda haber cubierto → NO se suprime.
  //   · AUSENTE   → `pass`: R2 no llegó a calcularlo (celdas nulas o listas
  //                 de columnas vacías) → NO se suprime. No se puede afirmar
  //                 cobertura de algo que no se comparó.
  //
  // LA TERCERA CONDICIÓN NO NECESITA «⊆ comparadas», y la prueba es de F-93:
  // sobre un par emparejado, una columna citada común que difiera no puede
  // ser la clave —misma clave por definición de emparejada— y está en la
  // intersección por definición de común; luego está en `comparadas` siempre.
  //
  // ⚠️ POR QUÉ VA DESPUÉS DE R2, Y DE QUÉ DEPENDE ESE ORDEN: depende de que
  // la supresión necesite `differingColumns`, que es un dato que SOLO R2
  // calcula. Si algún día la supresión deja de consumir el veredicto de R2,
  // este orden pierde su razón y hay que revisarlo.
  // (Antes iba ANTES de R2, «porque decidirlo primero contaría un
  // `confirmado.por_estructura` que nadie va a ver». Ese contador lo retiró
  // el punto 4 del frente 1, así que la razón llevaba días muerta y solo
  // vivía en el comentario que la invocaba. De ahí la regla de CLAUDE.md: un
  // comentario que justifica un orden cita el invariante del que depende.)
  if (verdict.outcome === 'confirm' && identidadEmitidos === 'pareja') {
    bumpCount(counts, 'descartado.cubierto_por_diff');
    tally.descartados++;
    console.log(
      `[${label}] · [${ev.hash}] "${(c.topic ?? '(sin titulo)').slice(0, 60)}" → descartado: ` +
      `cubierto_por_diff (el diff comparó ${verdict.columns.join(', ')} en esas dos filas)`
    );
    return;
  }

  // ── SIN CLAVE, LA ESTRUCTURA NO FIRMA (F-90 P2/P3) ─────────────────
  //
  // TODO `confirm` QUE LLEGA AQUÍ ES YA SIN CLAVE, y no hace falta
  // comprobarlo aparte. La deducción CAMBIÓ con el reordenado de F-93 y hay
  // que rehacerla entera, porque la de antes se apoyaba en el orden viejo:
  //   · si el par estuviera EMITIDO y las filas fueran pareja, la supresión
  //     de aquí arriba se lo habría llevado —`confirm` es su condición—;
  //   · si estuviera emitido y NO fueran pareja, habría muerto antes por
  //     `emparejamiento_invalido`;
  //   · si fuera un par de la 3ª puerta, igual: su lista de parejas está
  //     vacía por definición, así que cualquier hallazgo sobre él es
  //     `no_pareja` y muere en identidad.
  // Luego llegar aquí con `confirm` significa que NINGÚN par cubre esas dos
  // tablas: cayeron por la PRIMERA puerta, y no hay clave.
  //
  // Y SIN CLAVE LA ESTRUCTURA NO PUEDE VERIFICAR IDENTIDAD, luego no puede
  // confirmar. No es que la guarda del ancla sea débil —medido: caza el
  // 22,6% de los emparejamientos falsos en tablas anchas— es que la
  // pretensión era ilegítima. El sello significa exactamente lo verificado,
  // y aquí la tercera condición de R2 no se verificó.
  //
  // EL ANCLA QUEDA COMO FILTRO QUE DESCARTA, no como guarda que confirma:
  // si NINGUNA columna compartida coincide, las dos filas no exhiben ni un
  // punto fijo y el hallazgo se va SIN GASTAR MODELO. Todo lo demás baja a
  // la llamada corta y saldrá, como mucho, con 'juicio' — que es la verdad:
  // lo confirmó un juicio, no una estructura.
  //
  // ⚠️ LO QUE SE RETIRÓ AQUÍ, y hay que saber leerlo: este bloque construía
  // el hallazgo confirmado por estructura del JUEZ, con su título por
  // plantilla (F-36) y sus valores enfrentados (F-69/F-70). Deja de existir
  // porque el juez YA NO TIENE NINGÚN CAMINO a ese sello: par emitido →
  // suprimido; 3ª puerta → verificado y muerto; sin clave → esto.
  // `confirmedBy: 'estructura'` pasa a ser EXCLUSIVO de lo que emite el
  // diff, que lo construye por su cuenta con mejor evidencia
  // (diff-emision.ts) — así que ni el título ni los valores enfrentados se
  // pierden: cambian de productor.
  // CONSECUENCIA MEDIBLE: `verificador.confirmados_por_estructura` vale CERO
  // SIEMPRE desde este commit. No es una regresión, es el diseño. El
  // contador NO se retira: si algún día vuelve a moverse, algo está mal.
  if (verdict.outcome === 'confirm') {
    if (destinoSinClave(verdict.anclas) === 'descartar_sin_ancla') {
    // ⚠️ `r2.` Y NO `descartado.` COMO SUS VECINOS, y es deliberado: el
    // nombre lo fijó F-91 P2 al declararlo CENTINELA y así está escrito en
    // `claude/Contrato_Contadores.md`. Renombrarlo dejaría el contrato
    // mintiendo. La bolsa donde caen los dos —`DiscardedFindings`— no
    // impone prefijo (por eso B.110 sigue abierto), así que conviven.
      bumpCount(counts, 'r2.sin_ancla');
      tally.descartados++;
      console.log(
        `[${label}] · [${ev.hash}] "${(c.topic ?? '(sin titulo)').slice(0, 60)}" → descartado: ` +
        `r2.sin_ancla (sin clave y sin ninguna columna que coincida: no hay identidad que oponer)`
      );
      return;
    }

    const lados = conLaFraseDelResto(ladosParaVerificar({ chunks: newDocumentChunks, chunk: ev.newChunk, cita: c.newDocSays }, { chunks: existingChunks, chunk: ev.existingChunk, cita: c.existingDocSays }), c.recompuesta, newDocumentChunks, existingChunks);
    if (!lados) {
      // F-125, D4: sin la frase del resto, el verificador vería media evidencia.
      bumpCount(counts, RECOMPUESTA_SIN_CONTEXTO_DEL_RESTO);
      tally.descartados++;
      console.log(`[${label}] · [${ev.hash}] "${c.topic.slice(0, 60)}" → descartado: recompuesta_sin_contexto_del_resto (sin la frase del resto no se verifica)`);
      return;
    }
    bumpCount(counts, 'a_juicio.sin_clave');
    tally.reclasificados++;
    console.log(
      `[${label}] · [${ev.hash}] "${(c.topic ?? '(sin titulo)').slice(0, 60)}" → baja a juicio: ` +
      `sin_clave (${verdict.anclas.length} columna(s) de ancla, pero la estructura no puede firmar)`
    );
    console.log(`[${label}] · [${ev.hash}] ${lineaDelContexto(lados)}`); // B.322: el sello
    contarSinContexto(counts, lados);
    toVerify.push({
      contradiction: c,
      sourceIndex: i,
      finding: {
        topic: c.topic,
        newDocSays: c.newDocSays,
        existingDocSays: c.existingDocSays,
        existingDocumentName: judgment.documentName,
        newChunk: ev.newChunk,
        existingChunk: ev.existingChunk,
        ...lados.campos,
        newColumnOrder: orderedColumnsFor(ev.newChunk, newDocumentChunks, 'new'),
        existingColumnOrder: orderedColumnsFor(ev.existingChunk, existingChunks, 'existing'),
        // 3.4, fase 3: la marca del juez llega al verificador; sin ella, el objeto es el de antes
        ...(c.conflictoNormativo ? { conflictoNormativo: c.conflictoNormativo } : {}),
      },
    });
    return;
  }

  if (verdict.outcome === 'reclassify') {
    // F-125, D4: UN EMPALME NO SE PUBLICA SIN VERIFICADOR. El empalme se
    // acepta porque se muestran y se verifican las frases reales; un
    // solapamiento no pasa por verificador (cabecera de applyCascadeToCandidate:
    // «Solo contradictions[] pasa por verifyFindings»), así que
    // una contradicción recompuesta convertida en solapamiento perdería las
    // dos protecciones de golpe. No se reclasifica ni sigue: muere, contada.
    if (c.recompuesta) {
      bumpCount(counts, RECOMPUESTA_BLOQUEADA_AL_RECLASIFICAR);
      tally.descartados++;
      console.log(`[${label}] · [${ev.hash}] "${c.topic.slice(0, 60)}" → descartado: recompuesta_al_reclasificar (sin verificador no se publica)`);
      return;
    }
    bumpCount(counts, 'descartado.equivalentes');
    tally.reclasificados++;
    console.log(`[${label}] · [${ev.hash}] "${c.topic.slice(0, 60)}" → reclasificado a solapamiento`);
    // Se mueve de contradicción a solapamiento: no hay "description" propia
    // en una contradicción, así que el topic hace ese papel — es lo más
    // cercano a una frase que resuma qué comparten los dos lados.
    movedToOverlaps.push({ description: c.topic, evidence: c.existingDocSays, evidenceInNewDoc: c.newDocSays });
    return;
  }

  const lados = conLaFraseDelResto(ladosParaVerificar({ chunks: newDocumentChunks, chunk: ev.newChunk, cita: c.newDocSays }, { chunks: existingChunks, chunk: ev.existingChunk, cita: c.existingDocSays }), c.recompuesta, newDocumentChunks, existingChunks);
  if (!lados) {
    // F-125, D4: sin la frase del resto, el verificador vería media evidencia.
    bumpCount(counts, RECOMPUESTA_SIN_CONTEXTO_DEL_RESTO);
    tally.descartados++;
    console.log(`[${label}] · [${ev.hash}] "${c.topic.slice(0, 60)}" → descartado: recompuesta_sin_contexto_del_resto (sin la frase del resto no se verifica)`);
    return;
  }

  // 'pass' -> baja a juicio (2.3): motivo solo si aplica, nunca los dos a
  // la vez (columna_indeterminada exige cells en los dos lados, que nunca
  // se da si falta un chunk).
  if (!ev.newChunk || !ev.existingChunk) {
    bumpCount(counts, 'a_juicio.chunk_no_localizado');
    console.log(`[${label}] · [${ev.hash}] "${c.topic.slice(0, 60)}" → baja a juicio: chunk_no_localizado`);
  } else if (verdict.asimetricasCitadas?.length) {
    // B.130 — R2 renunció a 'equivalentes' porque el juez citó columnas que
    // solo existen en un lado. El motivo NOMBRA ESAS COLUMNAS: es lo único
    // que la estructura comprobó, y decir más sería la mentira que la regla
    // de motivo literal (F-92 P2) prohíbe.
    bumpCount(counts, 'a_juicio.columna_no_comparada');
    console.log(
      `[${label}] · [${ev.hash}] "${c.topic.slice(0, 60)}" → baja a juicio: ` +
      `columna_no_comparada (sin oposición en lo compartido; columnas asimétricas citadas: ` +
      `${verdict.asimetricasCitadas.join(', ')})`
    );
  } else if (ev.newChunk.cells && ev.existingChunk.cells) {
    // F-55: LEE las columnas que trae la evidencia; no las recalcula. Antes
    // repetía aquí la búsqueda por texto de findCitedColumns, con el riesgo
    // de que el log dijera una cosa y la regla hubiera decidido con otra.
    if (!ev.newColumns?.length || !ev.existingColumns?.length) {
      bumpCount(counts, 'a_juicio.columna_indeterminada');
      console.log(`[${label}] · [${ev.hash}] "${c.topic.slice(0, 60)}" → baja a juicio: columna_indeterminada`);
    }
  }

  console.log(`[${label}] · [${ev.hash}] ${lineaDelContexto(lados)}`); // B.322: el sello
  contarSinContexto(counts, lados);
  toVerify.push({
    contradiction: c,
    sourceIndex: i,
    finding: {
      topic: c.topic,
      newDocSays: c.newDocSays,
      existingDocSays: c.existingDocSays,
      existingDocumentName: judgment.documentName,
      newChunk: ev.newChunk,
      existingChunk: ev.existingChunk,
      ...lados.campos,
      newColumnOrder: orderedColumnsFor(ev.newChunk, newDocumentChunks, 'new'),
      existingColumnOrder: orderedColumnsFor(ev.existingChunk, existingChunks, 'existing'),
      // 3.4, fase 3: la marca del juez llega al verificador; sin ella, el objeto es el de antes
      ...(c.conflictoNormativo ? { conflictoNormativo: c.conflictoNormativo } : {}),
    },
  });
}
