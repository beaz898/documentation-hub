import { queryVectors, buildCorpusFilter } from '@/lib/pinecone/vectors';
import { buildCorpusExacto } from '@/lib/pinecone/corpus-del-examen';
import { generateEmbeddingsConSello, EMBEDDING_MODEL } from '@/lib/embeddings';
import {
  termometroDeLaRecuperacion,
  contarElFondo,
  candidatosFueraDelFondo,
  type Termometro,
  type DenominadoresDelTermometro,
} from './termometro';
import { documentosVivos, pararPorVerificacion } from '@/lib/documents/vivos';
import { cribarMatches, documentIdsDeLosMatches, laCribaCuadra, type MatchCrudo } from './criba-de-matches';
import { runInBatches } from '@/lib/run-in-batches';
import { getChunksForDocuments } from '@/lib/read-chunks';
import { normalize } from './judge';
import { getOrderedColumns } from './table-structure';
import type { CandidateDocument, DocumentFragment, PipelineOptions, RepartoDelCandidato, SelectionLimit } from './types';
import type { StoredChunk } from '@/lib/read-chunks';
import type { SupabaseClient } from '@supabase/supabase-js';
import { cortarALosMasAfines } from './corte-de-recuperacion';
import { calcularLaCriba, consultasDelPreambulo, documentosEnElCorpus, interruptorDeLaCribaEnSombra, type EstadoDeLaCriba } from './criba-en-sombra';
import { errorParaElRegistro } from '@/lib/observability/error-para-el-registro';
import { filtroDeLaConsulta, laBusquedaDeLaConsulta } from './busqueda-honda';

/**
 * Etapa 1 — Retrieval amplio.
 *
 * Los dos modos consultan Pinecone en paralelo por lotes de QUERY_BATCH_SIZE
 * (F-31 P1): la secuencialidad que tenía el modo rápido era residuo de cuando
 * manejaba pocos candidatos, no una protección deliberada — no había ningún
 * manejo de 429 detrás que la necesitara, y el exhaustivo ya paraleliza igual
 * en producción sin incidentes. Una sola vía de código para los dos modos.
 *
 * UN SOLO CAMINO DE SELECCIÓN (F-73). Los dos modos pasan por el reparto por
 * UNIDADES (más abajo): buildUnits, la pertenencia por valor de F-42,
 * selectUnitsWithinBudget con sus niveles, el colapso de idénticas y los
 * structuralOverlaps. Hasta F-73 el exhaustivo saltaba todo eso y se llevaba
 * los fragmentos únicos en bruto, y quince filas sin destilar detectan PEOR
 * que nueve destiladas — medido el 26/08 en la dirección OPE-02 → RRHH-06.
 *
 * Lo que SÍ sigue diferenciando a los modos es alcance, no selección:
 *   Rápido: presupuesto FRAGMENT_BUDGET_CHARS_QUICK, hasta 6 candidatos tras el
 *     rerank.
 *   Exhaustivo: presupuesto de resolveExhaustiveBudget (hoy variable de
 *     experimento, ver abajo), hasta 25 candidatos, documento nuevo sin
 *     truncar, y el double-check de Sonnet al final.
 * ⚠️ Y HASTA EL 23/09/2026 LOS DIFERENCIABA TAMBIÉN EL UMBRAL —0,50 el rápido,
 * 0,45 el exhaustivo—. Los dos se retiraron: el suelo medido del corpus es
 * 0,696141422 y ninguno de los dos descartaba un solo fragmento.
 * El tope de piezas (MAX_FRAGMENTS_PER_DOC_QUICK) es el mismo en los dos.
 *
 * REPARTO POR UNIDADES (F-41, primera mitad): medido que los scores de filas
 * de una misma tabla son ruido — 17 fragmentos de RRHH-06 en dos centésimas,
 * cuatro empatados al milésimo — así que seleccionar filas sueltas por score
 * es echar a suertes cuáles ve el juez. La unidad de selección deja de ser el
 * fragmento y pasa a ser la TABLA (todas sus filas recuperadas más su
 * table_summary, agrupadas por tableId) o el fragmento de prosa suelto
 * (chunkType 'text'). Las unidades se ordenan por su mejor score y entran
 * ENTERAS hasta agotar el presupuesto — nunca una fila individual compite
 * contra otra fila de su misma tabla.
 *
 * Una tabla que entra tiene tres representaciones en cascada, y el log
 * siempre dice cuál:
 *   Nivel 1 — completa: todas sus filas (las recuperadas por Pinecone Y las
 *     que no, leídas de document_chunks) más su table_summary, si caben.
 *   Nivel 2 — table_summary + las filas RECUPERADAS que quepan en lo que
 *     quede de presupuesto tras el resumen.
 *   Nivel 3 — solo table_summary.
 * El table_summary de una tabla que entra NUNCA compite por espacio ni por
 * score: entra siempre con su tabla, en los tres niveles. Su texto real dice
 * cuántas filas tiene la tabla y qué columnas — es lo único que le dice al
 * juez que está viendo una parte cuando el nivel es 2 o 3; sin este resumen
 * "honesto siempre incluido", nada distingue una tabla completa de un
 * fragmento de ella.
 *
 * DE DÓNDE SALE chunkType/tableId: retrieval no lo sabe por Pinecone (su
 * metadata no lo lleva). Se lee de document_chunks con getChunksForDocuments
 * (lib/read-chunks.ts) — la misma función que pipeline.ts ya usaba para F-27,
 * no una consulta nueva ni loadFragmentContexts: su forma de salida
 * (Map<documentId, StoredChunk[]>, TODOS los chunks del documento) es la que
 * hace falta aquí, porque de paso trae cada fila de cada tabla sin necesitar
 * una consulta aparte por document_id+table_id para el nivel 1 — el diseño
 * original preveía esa consulta adicional, pero al necesitar el documento
 * completo solo para clasificar cada fragmento recuperado, las filas del
 * nivel 1 ya llegan gratis en la misma lectura. loadFragmentContexts no
 * sirve: solo expone un chunk por posición EXACTA pedida (para contexto y
 * vecinos), sin agrupar por tabla — usarla habría exigido reconstruirla por
 * dentro para un caso que no es el suyo.
 *
 * SIN CONSULTA DUPLICADA: pipeline.ts volvía a llamar a getChunksForDocuments
 * más tarde (F-27, sobre los candidatos ya rerankeados) para el haystack de
 * verificación de citas. Como los rerankeados son siempre un subconjunto de
 * los candidatos de aquí, ese segundo `getChunksForDocuments` deja de hacer
 * falta — pipeline.ts reutiliza el mapa que devuelve `retrieveCandidates`.
 */

/** Tamaño del lote de queries paralelas a Pinecone. */
const QUERY_BATCH_SIZE = 5;

/**
 * Presupuesto de contenido por documento candidato en modo rápido.
 * Antes se recortaba a un número fijo de fragmentos, lo que penalizaba a los
 * documentos troceados en piezas pequeñas (una fila de hoja de cálculo es un
 * fragmento) frente a los troceados en secciones largas. Se mide contenido,
 * no piezas.
 */
const FRAGMENT_BUDGET_CHARS_QUICK = 3000;

/**
 * Red de seguridad: un documento con miles de fragmentos diminutos no debe
 * inundar el juicio aunque quepa en el presupuesto.
 */
const MAX_FRAGMENTS_PER_DOC_QUICK = 25;

/* ⚠️ AQUÍ VIVÍAN LOS DOS UMBRALES, RETIRADOS EL 23/09/2026 (fase 2 de F-113/F-114).
 *
 *  `SCORE_THRESHOLD_QUICK = 0.50` y `SCORE_THRESHOLD_EXHAUSTIVE = 0.45` cortaban
 *  FRAGMENTO A FRAGMENTO, antes de cualquier agregación. Se retiran porque el
 *  suelo medido del corpus entero es **0,696141422** (n=424.040, 680 vectores,
 *  topK=1000, 23/09/2026) con **cero** fragmentos por debajo de 0,50 y de 0,45:
 *  el corte no descartaba nada y ninguna prueba lo notaba.
 *
 *  ⚠️ NO SE SUSTITUYEN POR OTRO NÚMERO. Quien vigila ahora es el TERMÓMETRO
 *  (`termometro.ts`), que guarda la distribución entera de cada análisis en vez
 *  de cortarla — así que el día que el suelo baje, se verá, que es lo que un
 *  umbral inerte no podía hacer. Y el CANARIO (`canario.ts`) dice si el que se
 *  movió fue el modelo o el corpus.
 *
 *  ⚠️ SI ALGÚN DÍA VUELVE UN CORTE, VUELVE RELATIVO —orden o hueco— y con su caso
 *  decisivo delante: un candidato concreto que llegó al juez, era basura, y cuyo
 *  score lo habría separado de los buenos. Un absoluto elegido a ojo sobre una
 *  distribución que vive entre 0,65 y 1,00 es exactamente lo que se acaba de
 *  retirar.
 *
 *  La ficha de retirada, con los siete apartados que pidió F-113, es la fase 3.
 */


/** Cuántos matches crudos pide CADA consulta a Pinecone.
 *  ⚠️ EXPORTADO PARA QUE NO HAYA DOS. El censo de vecindario (B.243) reproduce
 *  esta misma recuperación para contar vecinos, y un 25 copiado allí sería una
 *  segunda definición del mismo criterio: el día que aquí cambie, el censo
 *  mediría otra cosa y nadie se enteraría porque los dos seguirían pareciendo
 *  correctos por su cuenta. */
export const TOP_K_POR_CONSULTA = 25;

/** Cuántos candidatos pasan de la recuperación al rerank: los más afines.
 *  Hasta el 17/09/2026 era un `.slice(0, 25)` literal, sin nombre y sin contar
 *  lo que dejaba fuera. Con el corpus de hoy no actúa; el contador
 *  `seleccion.candidatos_cortados_por_tope_de_recuperacion` dirá el día que lo
 *  haga. No confundir con `MAX_SELECTED_EXHAUSTIVE`, que también vale 25 y
 *  es otro corte: el del rerank. */
export const MAX_CANDIDATOS_DE_RECUPERACION = 25;

/**
 * Presupuesto del candidato en modo EXHAUSTIVO — VARIABLE DE EXPERIMENTO, no
 * decisión de diseño (F-73 P3).
 *
 * Se lee de `ANALYSIS_EXHAUSTIVE_BUDGET_CHARS` para poder medir los dos
 * estados sin un despliegue por cada uno: el exhaustivo corre en el worker de
 * Railway, y allí cambiar una variable de entorno reinicia el servicio en
 * segundos, sin rebuild. Sin la variable vale lo mismo que el rápido, así que
 * el estado desplegado por defecto es "los dos modos seleccionan igual".
 *
 * Los dos estados a medir:
 *   Estado 1 → sin variable (3000): idéntico al rápido.
 *   Estado 2 → 6000: el doble, para ver si la tabla del par de prueba alcanza
 *              nivel 1 y si eso mueve la detección.
 *
 * 6000 es un valor ELEGIDO PARA AISLAR LA VARIABLE, no una decisión tomada.
 * F-73 P3 fija que el exhaustivo quedará idéntico al rápido en SELECCIÓN, y
 * que su diferencia con él es de ALCANCE (25 candidatos frente a 6, umbral
 * 0,45 frente a 0,50, documento nuevo sin truncar) y de GARANTÍA (Sonnet en el
 * double-check) — nunca de VOLUMEN por par. Si el experimento dijera que 6000
 * detecta mejor, la conclusión no sería "súbelo": sería que hay algo que
 * entender antes de fijar nada.
 *
 * Cuando el experimento cierre, esta función y su variable se retiran.
 */
const EXHAUSTIVE_BUDGET_ENV = 'ANALYSIS_EXHAUSTIVE_BUDGET_CHARS';

function resolveExhaustiveBudget(): number {
  const raw = process.env[EXHAUSTIVE_BUDGET_ENV];
  if (!raw) return FRAGMENT_BUDGET_CHARS_QUICK;
  const parsed = Number.parseInt(raw, 10);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    console.warn(
      `[retrieval] ${EXHAUSTIVE_BUDGET_ENV}="${raw}" no es un entero positivo — se usa el valor del rápido (${FRAGMENT_BUDGET_CHARS_QUICK})`
    );
    return FRAGMENT_BUDGET_CHARS_QUICK;
  }
  return parsed;
}

/**
 * B.281 (29/09/2026): EL presupuesto por candidato de un análisis, en caracteres.
 * Una sola función para el log y para el campo que se guarda con el resultado
 * (`FinalAnalysis.presupuestoDelCandidato`): si fueran dos expresiones, el día que
 * se separaran el análisis guardado diría un número y el log otro.
 */
export function presupuestoPorCandidato(isExhaustive: boolean): number {
  return isExhaustive ? resolveExhaustiveBudget() : FRAGMENT_BUDGET_CHARS_QUICK;
}

/**
 * B.281 (29/09/2026): EL reparto de un candidato. Una sola función para el log
 * («… caracteres») y para el campo que se guarda (`RepartoDelCandidato`).
 * `dejoFuera` sale de las MISMAS cifras que ya decidían el aviso de alcance
 * (F-74): unidades que no entraron y filas recuperadas fuera por tamaño, que no
 * incluyen las idénticas colapsadas.
 */
export function repartoDelCandidato(
  documentId: string,
  docChunks: StoredChunk[],
  seleccion: { selected: DocumentFragment[]; unitsOut: number; tableLog: { rowsLeftOut: number }[] },
): RepartoDelCandidato {
  return {
    documentId,
    caracteres: docChunks.length > 0 ? docChunks.reduce((s, c) => s + c.text.length, 0) : null,
    mostrados: seleccion.selected.reduce((s, f) => s + f.text.length, 0),
    dejoFuera: seleccion.unitsOut > 0 || seleccion.tableLog.some(t => t.rowsLeftOut > 0),
  };
}

/**
 * Qué filtro de corpus usa esta recuperación. Los dos filtros siguen intactos y
 * cada uno hace siempre lo mismo; lo único que se elige aquí es CUÁL, y se elige
 * por un DATO que entra por el borde, no por quién llama (26/09/2026).
 *
 * ⚠️ AUSENTE `idsDelCorpusExacto` = EL CAMINO DE SIEMPRE, byte a byte:
 * `buildCorpusFilter(batchDocumentIds)`. Lo fija `corpus-del-examen.test.ts`
 * sobre el mismo universo que el caso decisivo del corpus exacto.
 *
 * ⚠️ LOS DOS A LA VEZ ES UNA LLAMADA MAL HECHA Y SE ROMPE: el corpus exacto no
 * amplía nada, así que unos ids de tanda a su lado se ignorarían en silencio.
 */
export function elegirFiltroDeCorpus(args: {
  batchDocumentIds?: string[];
  idsDelCorpusExacto?: readonly string[];
}): object {
  if (args.idsDelCorpusExacto === undefined) return buildCorpusFilter(args.batchDocumentIds);
  if (args.batchDocumentIds && args.batchDocumentIds.length > 0) {
    throw new Error(
      'elegirFiltroDeCorpus: corpus exacto y ids de tanda a la vez. El exacto no ' +
      'amplía el corpus: los de la tanda se perderían sin avisar.',
    );
  }
  return buildCorpusExacto(args.idsDelCorpusExacto);
}

export async function retrieveCandidates(args: {
  sampleTexts: string[];
  orgId: string;
  excludeDocumentId?: string;
  batchDocumentIds?: string[];
  /** SÓLO EL EXAMEN (censo en `corpus-del-examen.test.ts`). Ver `elegirFiltroDeCorpus`. */
  idsDelCorpusExacto?: readonly string[];
  options?: PipelineOptions;
  supabase: SupabaseClient;
  /** Chunks del documento ANALIZADO (F-41), en su forma persistida — el mismo
   *  array que ya recibe runCorePipeline como input.newDocumentChunks para
   *  F-27/F-24. Aquí solo se usa para indexar sus valores por columna; no se
   *  lee nada de Supabase por esto, el dato ya viaja cargado. */
  newDocumentChunks?: StoredChunk[];
}): Promise<{
  candidates: CandidateDocument[];
  /** 21/12/2026 (commit 3b): los candidatos ANTES del corte a los más afines, para la cola (`cola-de-parejas.ts`): sus
   *  tandas pueden llegar más allá del puesto `MAX_CANDIDATOS_DE_RECUPERACION`. `chunksByDocument` ya los cubre a todos. */
  todosLosCandidatos: CandidateDocument[];
  chunksByDocument: Map<string, StoredChunk[]>;
  /** F-45: colapsos de filas idénticas por documento candidato — vacío si el
   *  candidato no tuvo ninguna tabla colapsada (el caso normal).
   *  F-73: se llena en LOS DOS MODOS. Hasta entonces solo en rápido, porque el
   *  exhaustivo no pasaba por selectUnitsWithinBudget; con el camino unificado
   *  la entrada de solapamiento estructural (F-45/F-46) existe también ahí. */
  structuralOverlaps: Map<string, StructuralOverlap[]>;
  /** F-74 P2: por documento candidato, las tablas cuyas filas RECUPERADAS no
   *  cupieron enteras en el reparto. Sin clave = todo cupo (el caso normal).
   *  Mismo patrón y mismo camino que structuralOverlaps. */
  selectionLimits: Map<string, SelectionLimit[]>;
  /** B.248 (17/09/2026): lo que el corte de la recuperación dejó fuera, en
   *  documentos. Siempre presente, también en cero.
   *  ⚠️ Fueron DOS cortes hasta el 23/09/2026; el del umbral se retiró. */
  descartesDeRecuperacion: { cortadosPorTope: number };
  /** F-114 — el termómetro de ESTA recuperación. Se calcula aquí porque aquí
   *  están los datos, y viaja al `FinalAnalysis` para persistirse en el jsonb. */
  termometro: Termometro;
  /** B.281 — el presupuesto por candidato con el que se repartieron los
   *  fragmentos, en caracteres (`presupuestoPorCandidato`). */
  presupuestoPorCandidato: number;
  /** B.281 — el reparto de CADA candidato recuperado, por documentId
   *  (`repartoDelCandidato`). El pipeline se queda con los que llegaron al juez. */
  repartoPorCandidato: Map<string, RepartoDelCandidato>;
  /** 3.1.3 (21/10/2026): por candidato, los fragmentos que devolvió Pinecone, deduplicados y en orden
   *  de score: lo que la primera selección usaba y tiraba. La segunda selección (`segunda-seleccion.ts`)
   *  vuelve a elegir entre ESTOS, después del rerank, con el resto del reparto. */
  fragmentosOrdenados: Map<string, DocumentFragment[]>;
  /** 17/12/2026 — la criba en sombra (`criba-en-sombra.ts`): sólo el rápido con `ANALYSIS_CRIBA_SOMBRA=1`.
   *  Ninguna etapa la lee; el pipeline la cierra con los que llegaron al juez y la añade al análisis. */
  cribaEnSombra: EstadoDeLaCriba;
}> {
  const { sampleTexts, orgId, excludeDocumentId, batchDocumentIds, idsDelCorpusExacto, options, supabase, newDocumentChunks } = args;
  const isExhaustive = options?.exhaustive === true;

  // F-42: índice de VALORES (normalizados) del documento analizado, por
  // columna (normalizada) — no de nombres de columna sueltos (F-41 medía eso
  // y no discriminaba: 15/15 filas de una tabla real compartían columna con
  // cualquier otra tabla de personas). Una sola pasada sobre newDocumentChunks
  // aquí, no por candidato; cada fila candidata consulta el Set de su columna
  // — lineal, no producto cartesiano (medido: <1ms para 108 filas). Se
  // indexan TODAS las columnas del analizado sin restringir a "compartidas":
  // una columna que ningún candidato tenga nunca se consulta, así que
  // restringir de antemano no cambiaría el resultado y evitaría tener que
  // recalcular qué es "compartido" por candidato. Comparación ESTRUCTURAL,
  // igualdad exacta tras normalize — nunca semántica (B.95: "Puesto" con
  // "Implantólogo" no cruza con "Implantólogo / Cirujano oral", y es
  // deliberado: son valores distintos, no el mismo dato mal escrito).
  // 3.1.3 (21/10/2026): el índice y las filas salen de `indiceDelAnalizado`, para que la segunda
  // selección use EXACTAMENTE los mismos; el cálculo y sus razones están en esa función.
  const { analyzedValueIndex, analyzedRows } = indiceDelAnalizado(newDocumentChunks ?? []);

  const sello = await generateEmbeddingsConSello(sampleTexts);
  const embeddings = sello.vectores;
  const corpusFilter = elegirFiltroDeCorpus({ batchDocumentIds, idsDelCorpusExacto });
  // 22/12/2026: la búsqueda honda del rápido (`busqueda-honda.ts`). Apagada, `TOP_K_POR_CONSULTA` y `corpusFilter` tal cual.
  const busqueda = laBusquedaDeLaConsulta(isExhaustive, TOP_K_POR_CONSULTA);
  const filtro = filtroDeLaConsulta({ busqueda, filtroDeCorpus: corpusFilter, excluido: excludeDocumentId });

  // Recoger todos los matches de Pinecone. Paralelo por lotes en los dos
  // modos (F-31 P1) — sin delayMs: aquí se paraleliza contra Pinecone, no
  // contra un LLM con límite de peticiones.
  const comienzoDeLaBusqueda = Date.now();
  const batchResults = await runInBatches(
    embeddings,
    emb => queryVectors(orgId, { vector: emb, topK: busqueda.topK, includeMetadata: true, filter: filtro }),
    { batchSize: QUERY_BATCH_SIZE },
  );
  const msBusqueda = Date.now() - comienzoDeLaBusqueda;
  const crudos: MatchCrudo[] = batchResults.flat() as MatchCrudo[];

  // ══ ¿EXISTEN? LA PRIMERA PREGUNTA DE TODAS — F-115 (22/09/2026) ══
  //
  // ═══════════════════════════════════════════════════════════════════════════
  // ⚠️ POR QUÉ VA AQUÍ Y NO DESPUÉS. Un vector cuyo documento ya no tiene fila
  // casa en la búsqueda igual que cualquier otro: el filtro del índice mira
  // METADATOS, no filas. El 21/09/2026 CLI-05, borrado días antes, volvió de
  // forma intermitente y **cambió el resultado de un análisis del usuario** — el
  // rerank eligió otro documento. F-115.
  //
  // Antes de este bloque, el umbral se aplicaba ANTES de saber si el documento
  // existía, así que un fantasma con poco score se anotaba como «perdido por el
  // umbral» y uno con mucho entraba como candidato. «La pregunta ¿existe?
  // precede a cualquier otra pregunta sobre el fragmento» (F-115 P1).
  //
  // ⚠️ Y SI NO SE PUEDE VERIFICAR, SE PARA. Es la decisión del director del
  // 22/09/2026, y sustituye a «lo que no se sabe no se tira»: aquella regla
  // trataba igual «leí y no existe» que «no pude leer» —las dos llegaban como un
  // `Map` vacío— y por eso un fantasma pasaba. Ahora la procedencia viaja en el
  // tipo. Parar cuesta un reintento del usuario; no parar cuesta comparar su
  // documento contra contenido borrado.
  //
  // ⚠️ EL CRÉDITO SE DEVUELVE SOLO, y no hay una línea de créditos aquí: lanzar
  // desde la recuperación llega al `catch` de la ruta con el acumulador de uso
  // VACÍO —no ha habido ninguna llamada al modelo todavía—, y
  // `reembolsoDelAnalisis` devuelve el cobro entero por la regla de B.205
  // («si no se gastó nada, se devuelve todo»). El mismo mecanismo cubre al
  // worker por `reembolsoDelTrabajoFallido`.
  // ═══════════════════════════════════════════════════════════════════════════
  const existencia = await documentosVivos(supabase, { orgId, ids: documentIdsDeLosMatches(crudos) });
  if (existencia.estado === 'no_leido') {
    pararPorVerificacion('retrieval', existencia.motivo);
  }

  // ══ LA CRIBA, EN UN SITIO Y EN UN ORDEN (lib/analysis/criba-de-matches.ts) ══
  // existencia → propio → generación. Las tres juntas y puras, para que el ORDEN
  // tenga quien lo pruebe en vez de ser el resultado de dónde está cada
  // `continue`. Fueron cuatro: el umbral se retiró el 23/09/2026.
  const criba = cribarMatches({
    crudos,
    generaciones: existencia.generaciones,
    excluido: excludeDocumentId,
  });
  const allMatches: DocumentFragment[] = criba.fragmentos;

  // ⚠️ ESPERADO CERO. Si esto suena, el índice está sirviendo documentos que la
  // base ya no tiene: se registran los vectorId para poder ir a buscarlos con
  // /api/admin/vectores-de-un-documento.
  if (criba.reparto.sin_fila_viva > 0) {
    console.warn(
      `[retrieval] SIN FILA VIVA — descartados ${criba.reparto.sin_fila_viva} fragmentos de ` +
      `${criba.documentosSinFila.length} documento(s) sin fila | org=${orgId} | ` +
      `docs=${criba.documentosSinFila.join(',')} | vectores=${criba.idsSinFilaViva.join(',')}`,
    );
  }
  if (criba.porGeneracionMuerta.size > 0) {
    // Esperado CERO en régimen normal. Si esto suena, hay vectores de
    // generaciones muertas vivos en el índice — que es lo que contaminó una
    // medición sin que nadie lo viera, porque no había quien lo contara.
    for (const [docId, n] of criba.porGeneracionMuerta) {
      console.warn(`[retrieval] GENERACIÓN MUERTA descartada | doc=${docId} | fragmentos=${n}`);
    }
  }
  if (!laCribaCuadra(criba.reparto)) {
    // ⚠️ NO PUEDE OCURRIR: los cinco términos se cuentan sobre lo que sobrevivió
    // al anterior. Si ocurriera, un fragmento se perdió por un camino que nadie
    // declaró, y el termómetro escribiría una ecuación falsa.
    console.error(`[retrieval] EL REPARTO DE LA CRIBA NO CUADRA | ${JSON.stringify(criba.reparto)}`);
  }

  // Agrupar por documento y deduplicar chunks
  const byDoc = new Map<string, DocumentFragment[]>();
  for (const f of allMatches) {
    const arr = byDoc.get(f.documentId) ?? [];
    arr.push(f);
    byDoc.set(f.documentId, arr);
  }

  // F-41: chunkType/tableId de cada fragmento, y las filas de tabla completas
  // para el nivel 1 — en los DOS modos, aunque el reparto por unidades solo
  // se use en rápido: pipeline.ts reutiliza este mismo mapa más tarde para
  // F-27 (ver cabecera del fichero), así que se pide siempre.
  const documentIds = [...byDoc.keys()];
  const chunksByDocument = await getChunksForDocuments(supabase, {
    orgId,
    documents: documentIds.map(documentId => ({
      documentId,
      generation: byDoc.get(documentId)?.[0]?.generation ?? 1,
    })),
  });

  // F-73: el presupuesto por candidato. El rápido conserva el suyo intacto; el
  // exhaustivo lee la variable de experimento (ver resolveExhaustiveBudget).
  // Se resuelve UNA vez por análisis, no por candidato, y se registra. Desde el
  // 29/09/2026 (B.281) viaja además con el resultado: el log sólo lo cuenta a
  // quien lee la tanda, y un análisis guardado no decía con qué se hizo.
  const budgetChars = presupuestoPorCandidato(isExhaustive);
  console.log(
    `[retrieval] presupuesto por candidato: ${budgetChars} chars, tope ${MAX_FRAGMENTS_PER_DOC_QUICK} piezas ` +
    `(modo ${isExhaustive ? 'exhaustivo' : 'rapido'})`
  );

  const candidates: CandidateDocument[] = [];
  const structuralOverlapsByDocument = new Map<string, StructuralOverlap[]>();
  const repartoPorCandidato = new Map<string, RepartoDelCandidato>();
  const fragmentosOrdenados = new Map<string, DocumentFragment[]>();
  const selectionLimitsByDocument = new Map<string, SelectionLimit[]>();
  // ⚠️ F-114 — EL PUNTO DE CÁLCULO DEL TERMÓMETRO, Y ES ESTE BUCLE Y NO OTRO.
  // Aquí es donde TODAS las depuraciones están hechas: las cuatro —fila viva,
  // umbral, propio y generación muerta— las hizo `cribarMatches` (arriba), y el
  // dedup ocurre en la línea de abajo. No hay ningún punto anterior con las
  // cinco, así que el mínimo se acumula recorriendo — no se lee de una variable.
  //
  // ⚠️ ES ANTES DEL CORTE A LOS 25 MÁS AFINES, a propósito: lo que el corte deja
  // fuera ya lo cuenta `cortadosPorTope`, y mezclarlo aquí sumaría dos causas.
  const scoresUnicos: number[] = [];
  const maximosPorDocumento: number[] = [];

  for (const [documentId, frags] of byDoc) {
    const unique = deduplicateFragments(frags);
    const sorted = unique.sort((a, b) => b.score - a.score);
    fragmentosOrdenados.set(documentId, sorted);
    for (const f of unique) scoresUnicos.push(f.score);
    maximosPorDocumento.push(sorted[0].score);

    console.log(
      `[retrieval] "${sorted[0].documentName}": ${unique.length} fragmentos únicos — ` +
      sorted.map(f => `${f.chunkIndex}=${f.score.toFixed(3)}`).join(', ')
    );

    let selected: DocumentFragment[];
    // F-73: UN SOLO CAMINO DE SELECCIÓN. Aquí había un `if (isExhaustive)` que
    // se llevaba `sorted` en bruto y saltaba ENTERA la maquinaria de abajo:
    // buildUnits, la pertenencia por valor de F-42, selectUnitsWithinBudget,
    // los niveles, el colapso de idénticas y los structuralOverlaps. Medido el
    // 26/08 en la dirección OPE-02 → RRHH-06: quince filas sin destilar
    // detectan PEOR que nueve destiladas.
    // Los structuralOverlaps entran con él, y es correcto: mantenerlos apagados
    // exigiría un `if` nuevo dentro del camino recién unificado, o sea escribir
    // código para conservar un defecto (F-73 P2).
    {
      const docChunks = chunksByDocument.get(documentId) ?? [];

      // F-42: dos números distintos, no uno — "la regla no aplicó" (ningún
      // cruce, el orden queda igual que por score puro) es un caso diferente
      // de "aplicó y ordenó" (hay cruces, alguna fila se antepuso). Sobre
      // unit.recoveredRows de todas las tablas del candidato — el mismo
      // conjunto que compite dentro del nivel 2, no todas las filas de la
      // tabla (las no recuperadas por Pinecone no compiten por espacio).
      const units = buildUnits(sorted, docChunks);
      let rowsWithCrossing = 0;
      let rowsWithoutCrossing = 0;
      for (const unit of units) {
        if (unit.kind !== 'table') continue;
        for (const rowFragment of unit.recoveredRows) {
          const crossings = countCrossings(rowFragment, docChunks, analyzedValueIndex);
          if (crossings > 0) rowsWithCrossing++;
          else rowsWithoutCrossing++;
        }
      }
      if (rowsWithCrossing + rowsWithoutCrossing > 0) {
        console.log(
          rowsWithCrossing === 0
            ? `[retrieval] "${sorted[0].documentName}" pertenencia: 0 cruces, orden por score`
            : `[retrieval] "${sorted[0].documentName}" pertenencia: ${rowsWithCrossing} filas con cruce, ${rowsWithoutCrossing} sin`
        );
      }

      const result = selectUnitsWithinBudget(units, docChunks, sorted[0], analyzedValueIndex, analyzedRows, budgetChars);
      selected = result.selected;
      // B.281: el reparto se calcula UNA vez, y de él leen el log de abajo y el campo.
      const reparto = repartoDelCandidato(documentId, docChunks, result);
      repartoPorCandidato.set(documentId, reparto);
      if (result.structuralOverlaps.length > 0) {
        structuralOverlapsByDocument.set(documentId, result.structuralOverlaps);
      }

      // F-74 P2: el alcance declarado. Solo las tablas que dejaron algo fuera —
      // el caso normal es que no haya ninguna, y una lista vacía se distingue
      // de "no se miró" porque el mapa simplemente no tiene esa clave.
      const limits: SelectionLimit[] = result.tableLog
        .filter(t => t.rowsLeftOut > 0)
        .map(t => ({
          documentName: sorted[0].documentName,
          sheetName: t.sheetName,
          tableId: t.tableId,
          rowsLeftOut: t.rowsLeftOut,
          rowsRecovered: t.rowsRecovered,
        }));
      if (limits.length > 0) {
        selectionLimitsByDocument.set(documentId, limits);
      }

      const usedChars = reparto.mostrados;
      for (const t of result.tableLog) {
        const colapsoDesc = t.collapsedCount > 0 ? `, ${t.collapsedCount} colapsadas en 1 línea` : '';
        const levelDesc =
          t.level === 1 ? `completa, ${t.rowsUsed} filas`
          : t.level === 2 ? `resumen + ${t.rowsUsed}/${t.rowsTotal} filas, ${t.belongingUsed} por pertenencia${colapsoDesc}`
          : t.level === 3 ? 'solo resumen'
          : 'fila única sin resumen (caso raro)';
        const fueraDesc = t.rowsLeftOut > 0 ? `, ${t.rowsLeftOut}/${t.rowsRecovered} recuperadas FUERA por tamaño` : '';
        console.log(`[retrieval] "${sorted[0].documentName}" tabla "${t.sheetName ?? t.tableId}": nivel ${t.level} (${levelDesc}, ${t.chars} chars${fueraDesc})`);
      }
      // F-73: DESGLOSE POR TIPO, no solo el total. Subir el presupuesto del
      // exhaustivo mueve DOS cosas a la vez — caben más filas de tabla Y caben
      // unidades de prosa que antes se quedaban fuera—, así que un log que
      // solo dijera "3 dentro, 0 fuera" dejaría la lectura del experimento
      // ambigua: no se sabría si detectó por la tabla completa o por la prosa
      // que entró con ella. Se deriva de lo que ya se tiene: cada tabla que
      // entra empuja exactamente una entrada en tableLog (las cuatro vías lo
      // hacen), así que el resto de unitsIn es prosa.
      const tableUnitsTotal = units.filter(u => u.kind === 'table').length;
      const proseUnitsTotal = units.length - tableUnitsTotal;
      const tableUnitsIn = result.tableLog.length;
      const proseUnitsIn = result.unitsIn - tableUnitsIn;
      const tableChars = result.tableLog.reduce((sum, t) => sum + t.chars, 0);
      console.log(
        `[retrieval] "${sorted[0].documentName}" unidades: ${result.unitsIn} dentro, ${result.unitsOut} fuera ` +
        `(tabla ${tableUnitsIn}/${tableUnitsTotal}, prosa ${proseUnitsIn}/${proseUnitsTotal}), ` +
        `${usedChars}/${budgetChars} caracteres (tabla ${tableChars}, prosa ${usedChars - tableChars})`
      );
    }

    candidates.push({
      documentId,
      documentName: selected[0].documentName,
      source: selected[0].source,
      fragments: selected,
      maxScore: selected[0].score,
    });
  }

  // Hasta MAX_CANDIDATOS_DE_RECUPERACION hacia el rerank, y contados los que no.
  const corte = cortarALosMasAfines(candidates, MAX_CANDIDATOS_DE_RECUPERACION);

  // ⚠️ F-114 — EL FONDO, LEÍDO DE LA BASE Y NO DE PINECONE. Es el denominador que
  // dice si el mínimo observado es el SUELO o sólo el puesto `topK`. Y si la
  // lectura falla NO tumba el análisis: devuelve null con su motivo.
  // ⚠️ El fondo recibe el MISMO dato que el filtro: con el corpus exacto, contar
  // el del producto daría un denominador de 44 documentos para una búsqueda de 2.
  const fondoContado = await contarElFondo(supabase, { orgId, excludeDocumentId, batchDocumentIds, idsDelCorpusExacto });

  const denominadores: DenominadoresDelTermometro = {
    // Los seis salen de la criba, que los contó cada uno donde ocurre su
    // descarte. Antes se armaban aquí a mano, y la resta que calculaba la
    // generación muerta (`allMatches.length - vivos.length`) era una SÉPTIMA
    // forma de contar lo mismo: si alguien metía un descarte nuevo en medio, la
    // resta se lo tragaba sin que el cuadre lo notara.
    // ⚠️ Son CINCO desde el 23/09/2026:  se fue con el corte.
    crudos: criba.reparto.crudos,
    sin_fila_viva: criba.reparto.sin_fila_viva,
    sin_metadata_utilizable: criba.reparto.sin_metadata_utilizable,
    propios_excluidos: criba.reparto.propios_excluidos,
    generacion_muerta_excluida: criba.reparto.generacion_muerta_excluida,
    candidatos_con_repeticion: criba.reparto.candidatos_con_repeticion,
    unicos: scoresUnicos.length,
  };

  // ⚠️ LA REGLA NUEVA DE F-115: todo documento candidato pertenece al fondo. Los
  // candidatos vienen del ÍNDICE y el fondo de la BASE, así que uno que no esté
  // en el fondo es un documento que el índice sirve y la base no considera
  // consultable. Es exactamente lo que destapó CLI-05 —y lo destapó una lectura
  // afortunada del log; aquí pasa a ser una comprobación.
  const fueraDelFondo = candidatosFueraDelFondo(
    [...byDoc.keys()],
    fondoContado.documentosDelFondo,
    fondoContado.fondo !== null,
  );
  if (fueraDelFondo.length > 0) {
    console.warn(
      `[retrieval] CANDIDATOS FUERA DEL FONDO — ${fueraDelFondo.length} documento(s) que el índice ` +
      `sirve y la base no cuenta como consultables | org=${orgId} | docs=${fueraDelFondo.join(',')}`,
    );
  }

  const termometro: Termometro = termometroDeLaRecuperacion({
    consultas: embeddings.length,
    topK: busqueda.topK,
    msBusqueda,
    denominadores,
    fondo: fondoContado.fondo,
    fondo_motivo: fondoContado.motivo,
    maximosPorDocumento,
    scoresUnicos,
    modelo: {
      pedido: EMBEDDING_MODEL,
      servido: sello.modeloServido,
      dimension_servida: sello.dimensionServida,
    },
    idsSinFilaViva: criba.idsSinFilaViva,
    candidatosFueraDelFondo: fueraDelFondo,
  });

  // 17/12/2026 — LA CRIBA EN SOMBRA (`criba-en-sombra.ts`). Sólo lee: las consultas de arriba, una a una, pasadas
  // por la MISMA `cribarMatches` (qué match vale lo decide ella, también aquí), y los ids del corte. Nada de lo de
  // arriba cambia y nada de lo de abajo la lee. Si lanza, el análisis sigue sin ella (`criba.fallo`).
  let cribaEnSombra: EstadoDeLaCriba = { estado: 'apagada' };
  if (!isExhaustive && interruptorDeLaCribaEnSombra()) {
    try {
      const porConsulta = (batchResults as MatchCrudo[][]).map(deUnaConsulta =>
        cribarMatches({ crudos: deUnaConsulta, generaciones: existencia.generaciones, excluido: excludeDocumentId })
          .fragmentos.map(f => ({ documentId: f.documentId, chunkIndex: f.chunkIndex, score: f.score })));
      cribaEnSombra = {
        estado: 'calculada',
        criba: calcularLaCriba({
          porConsulta,
          afines: new Set(corte.candidatos.map(c => c.documentId)),
          topK: busqueda.topK,
          msBusqueda,
          // Consulta i = muestra i sólo si hay un vector por muestra; si no, no se marca preámbulo.
          consultasDelPreambulo: consultasDelPreambulo(batchResults.length === sampleTexts.length ? sampleTexts : []),
          documentosEnElCorpus: await documentosEnElCorpus(supabase, orgId),
        }),
      };
    } catch (e) {
      console.error(`[retrieval] la criba en sombra falló, el análisis sigue sin ella | org=${orgId} | ${errorParaElRegistro(e)}`);
      cribaEnSombra = { estado: 'fallo' };
    }
  }

  return {
    candidates: corte.candidatos,
    todosLosCandidatos: candidates,
    termometro,
    cribaEnSombra,
    chunksByDocument,
    structuralOverlaps: structuralOverlapsByDocument,
    selectionLimits: selectionLimitsByDocument,
    descartesDeRecuperacion: { cortadosPorTope: corte.cortados },
    presupuestoPorCandidato: budgetChars,
    fragmentosOrdenados,
    repartoPorCandidato,
  };
}

// ============================================================
// Helpers internos
// ============================================================


/** Elimina fragmentos del mismo chunk (pueden aparecer si distintos embeddings los recuperan). */
/**
 * F-42 y F-43/F-44, sacado a función el 21/10/2026 (3.1.3) para que la primera selección y la segunda
 * usen EXACTAMENTE el mismo índice:
 *   · `analyzedValueIndex`: los VALORES (normalizados) del documento analizado, por columna
 *     (normalizada) — no los nombres de columna sueltos (F-41 medía eso y no discriminaba: 15/15 filas
 *     de una tabla real compartían columna con cualquier otra tabla de personas). Una sola pasada; cada
 *     fila candidata consulta el Set de su columna — lineal, no producto cartesiano (medido: <1 ms para
 *     108 filas). Se indexan TODAS las columnas, sin restringir a «compartidas»: una que ningún candidato
 *     tenga nunca se consulta. Comparación ESTRUCTURAL, igualdad exacta tras normalize — nunca semántica
 *     (B.95: «Implantólogo» no cruza con «Implantólogo / Cirujano oral», y es deliberado);
 *   · `analyzedRows`: las filas reales del analizado, porque «idéntica» en sentido estricto exige que
 *     TODAS las columnas compartidas coincidan con LA MISMA fila, y el índice de valores es un cruce por
 *     columna, independiente fila a fila.
 */
export function indiceDelAnalizado(newDocumentChunks: StoredChunk[]): { analyzedValueIndex: Map<string, Set<string>>; analyzedRows: StoredChunk[] } {
  const analyzedValueIndex = new Map<string, Set<string>>();
  for (const c of newDocumentChunks) {
    if (!c.cells) continue;
    for (const [column, value] of Object.entries(c.cells)) {
      const normCol = normalize(column);
      const set = analyzedValueIndex.get(normCol) ?? new Set<string>();
      set.add(normalize(value));
      analyzedValueIndex.set(normCol, set);
    }
  }
  return { analyzedValueIndex, analyzedRows: newDocumentChunks.filter(c => c.chunkType === 'table_row') };
}

function deduplicateFragments(frags: DocumentFragment[]): DocumentFragment[] {
  const seen = new Set<string>();
  const out: DocumentFragment[] = [];
  for (const f of frags) {
    const key = `${f.documentId}-${f.chunkIndex}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(f);
  }
  return out;
}

// ============================================================
// Reparto por unidades (F-41)
// ============================================================

interface TableUnit {
  kind: 'table';
  tableId: string;
  sheetName: string | null;
  /** Mejor score entre sus filas recuperadas y su table_summary, si éste
   *  también fue recuperado por Pinecone. */
  score: number;
  /** Filas de la tabla que Pinecone SÍ devolvió, en el mismo orden relativo
   *  (por score) que `sorted` — no se reordenan al agruparlas. */
  recoveredRows: DocumentFragment[];
}

interface ProseUnit {
  kind: 'prose';
  score: number;
  fragment: DocumentFragment;
}

type Unit = TableUnit | ProseUnit;

/**
 * Agrupa los fragmentos recuperados (ya ordenados por score) en unidades:
 * una por tabla (por tableId, agrupando filas y table_summary si Pinecone
 * los devolvió) y una por cada fragmento de prosa suelto. Un fragmento cuyo
 * chunk no se pudo localizar en docChunks (documento sin persistir en F-20,
 * o cualquier otro motivo) se trata como prosa — es exactamente el
 * comportamiento de antes de este commit para ese caso, sin reparto posible
 * porque no hay dato de tabla que agrupar.
 */
// Exportada el 29/09/2026 (B.281) para que el reparto tenga batería sobre la selección real.
export function buildUnits(sortedFragments: DocumentFragment[], docChunks: StoredChunk[]): Unit[] {
  const chunkByIndex = new Map<number, StoredChunk>();
  for (const c of docChunks) chunkByIndex.set(c.chunkIndex, c);

  const tableUnits = new Map<string, TableUnit>();
  const units: Unit[] = [];

  for (const f of sortedFragments) {
    const stored = chunkByIndex.get(f.chunkIndex);
    if (stored?.tableId && (stored.chunkType === 'table_row' || stored.chunkType === 'table_summary')) {
      let unit = tableUnits.get(stored.tableId);
      if (!unit) {
        unit = { kind: 'table', tableId: stored.tableId, sheetName: stored.sheetName, score: f.score, recoveredRows: [] };
        tableUnits.set(stored.tableId, unit);
        units.push(unit);
      }
      if (f.score > unit.score) unit.score = f.score;
      if (stored.chunkType === 'table_row') unit.recoveredRows.push(f);
      continue;
    }
    units.push({ kind: 'prose', score: f.score, fragment: f });
  }

  return units.sort((a, b) => b.score - a.score);
}

/** Envuelve una fila o un table_summary de document_chunks (StoredChunk) en
 *  la forma DocumentFragment que consumen rerank/judge — copiando
 *  documentId/documentName/source/generation de un fragmento real de ese
 *  mismo documento, porque estos chunks pueden no haber sido "recuperados"
 *  por Pinecone (nivel 1 trae filas que Pinecone no devolvió; el
 *  table_summary puede no haber sido recuperado y aun así entrar siempre). */
function toSyntheticFragment(chunk: StoredChunk, like: DocumentFragment, score: number): DocumentFragment {
  return {
    text: chunk.text,
    documentId: like.documentId,
    documentName: like.documentName,
    source: like.source,
    score,
    chunkIndex: chunk.chunkIndex,
    generation: like.generation,
  };
}

/** Cuántas columnas (compartidas, normalizadas) de una fila del candidato
 *  tienen el MISMO VALOR normalizado que alguna fila del documento analizado
 *  (F-42). Consulta el índice, no recorre las filas del analizado — lineal
 *  por fila del candidato. Igualdad exacta: sin parecido, sin sinónimos. */
function countCrossings(
  rowFragment: DocumentFragment,
  docChunks: StoredChunk[],
  analyzedValueIndex: Map<string, Set<string>>,
): number {
  const stored = docChunks.find(c => c.chunkIndex === rowFragment.chunkIndex);
  if (!stored?.cells) return 0;
  let crossings = 0;
  for (const [column, value] of Object.entries(stored.cells)) {
    const values = analyzedValueIndex.get(normalize(column));
    if (values?.has(normalize(value))) crossings++;
  }
  return crossings;
}

/** Columnas (normalizado -> nombre real, tal como aparece en las cells de
 *  ESTA tabla) que también existen en alguna tabla del documento analizado —
 *  "compartidas" para esta tabla concreta, no para el candidato en conjunto.
 *  El nombre real (no el normalizado) es para mostrarlo en la línea agregada
 *  con su capitalización original.
 *  F-51: recorre `getOrderedColumns` (el orden real de la tabla), no
 *  `Object.keys(cells)` de cada fila — así el Map resultante inserta sus
 *  claves en el orden verdadero, y buildContextFragment (que solo consume
 *  `sharedColumns.values()`, sin tocar `cells` para orden) lo hereda gratis. */
function sharedColumnsForTable(
  tableId: string,
  docChunks: StoredChunk[],
  analyzedValueIndex: Map<string, Set<string>>,
): Map<string, string> {
  const shared = new Map<string, string>();
  for (const col of getOrderedColumns(tableId, docChunks)) {
    const normCol = normalize(col);
    if (analyzedValueIndex.has(normCol) && !shared.has(normCol)) shared.set(normCol, col);
  }
  return shared;
}

/**
 * F-43/F-44: ¿esta fila coincide EXACTAMENTE con ALGUNA fila concreta del
 * documento analizado, en TODAS las columnas compartidas? No es lo mismo que
 * countCrossings > 0 en todas las compartidas de forma independiente — eso
 * admitiría un cruce "Frankenstein" (columna A coincide con la fila X del
 * analizado, columna B con la fila Y). Aquí se exige que sea LA MISMA fila
 * del analizado en las dos, que es lo que de verdad significa "es la misma
 * entidad, no hay contradicción posible sobre estas columnas".
 */
function findIdenticalAnalyzedRow(
  rowChunk: StoredChunk,
  analyzedRows: StoredChunk[],
  sharedColumns: Map<string, string>,
): boolean {
  if (sharedColumns.size === 0 || !rowChunk.cells) return false;
  for (const analyzedRow of analyzedRows) {
    if (!analyzedRow.cells) continue;
    let allMatch = true;
    for (const normCol of sharedColumns.keys()) {
      const candKey = Object.keys(rowChunk.cells).find(k => normalize(k) === normCol);
      const anaKey = Object.keys(analyzedRow.cells).find(k => normalize(k) === normCol);
      const candVal = candKey ? normalize(rowChunk.cells[candKey]) : null;
      const anaVal = anaKey ? normalize(analyzedRow.cells[anaKey]) : null;
      if (candVal === null || anaVal === null || candVal !== anaVal) {
        allMatch = false;
        break;
      }
    }
    if (allMatch) return true;
  }
  return false;
}

/**
 * F-44: la línea de contexto que colapsa las filas idénticas. `chunkIndex:
 * -1` — centinela negativo, verificado (exploración previa) que todo el
 * camino (loadFragmentContexts, deduplicateFragments, rerank, la cascada)
 * degrada con seguridad ante un valor que ningún chunk real tiene nunca. Si
 * un candidato tuviera más de una tabla colapsando, las dos compartirían el
 * mismo -1: inofensivo, ambas resuelven igual a "sin chunk real" en
 * cualquier lookup por chunkIndex.
 *
 * La etiqueta por fila NO elige una columna como "la identidad" — eso sería
 * la heurística por nombre que F-23/F-26/F-36 prohíben. Muestra el VALOR de
 * TODAS las columnas compartidas, en el orden en que aparecen en la propia
 * fila, separados por " / ". Con Empleado+Puesto da nombres reconocibles
 * ("Nuria Ferrer / Odontopediatra") sin que el código sepa ni necesite saber
 * que "Empleado" identifica a una persona.
 */
function buildContextFragment(
  identicalRows: DocumentFragment[],
  docChunks: StoredChunk[],
  sharedColumns: Map<string, string>,
  like: DocumentFragment,
  score: number,
): { fragment: DocumentFragment; columns: string[]; labels: string[] } {
  const orderedCols = [...sharedColumns.values()];
  const labels = identicalRows
    .slice()
    .sort((a, b) => b.score - a.score)
    .map(f => {
      const stored = docChunks.find(c => c.chunkIndex === f.chunkIndex);
      if (!stored?.cells) return '(?)';
      return orderedCols.map(col => stored.cells![col] ?? '?').join(' / ');
    });
  const text = `[CONTEXTO — no citar: ${identicalRows.length} filas coinciden en ${orderedCols.join(' y ')}: ${labels.join(', ')}]`;
  return {
    fragment: {
      text,
      documentId: like.documentId,
      documentName: like.documentName,
      source: like.source,
      score,
      chunkIndex: -1,
      generation: like.generation,
      isContext: true,
    },
    columns: orderedCols,
    labels,
  };
}

/**
 * F-45: lo que el colapso de filas idénticas (F-44) sabe de UNA tabla, en
 * forma que puede viajar fuera de retrieval.ts — hasta ahora moría entero en
 * los console.log de abajo. `columns`/`labels` son literalmente los mismos
 * datos que ya construye la línea de contexto (buildContextFragment): las
 * columnas compartidas y la etiqueta por fila colapsada, en el mismo orden.
 * Sirve para que la cascada (pipeline.ts) pueda emitir un solapamiento
 * verificado sin depender de que el juez lo cite — el colapso ya verificó
 * celda a celda que esas filas son la misma entidad; no hace falta que un
 * LLM lo redescubra desde un prompt que, por presupuesto, puede no llevarlas.
 */
export interface StructuralOverlap {
  tableId: string;
  sheetName: string | null;
  columns: string[];
  /** ⚠️ AQUÍ YA NO VIAJAN LAS FILAS (B.122, 01/09). `labels` se calculaba, subía
   *  hasta aquí y solo lo leía la plantilla del solapamiento — que dejó de
   *  volcarlas. Sin lector, la copia sobra: es la regla de F-94 P3 aplicada
   *  literalmente.
   *  LAS FILAS SIGUEN VIVAS DONDE SÍ TIENEN LECTOR: dentro del fragmento de
   *  contexto que `buildContextFragment` arma para el prompt del juez, que las
   *  necesita para decirle qué filas coinciden. Ese fragmento es otro asunto —
   *  el de la 1ª mitad de B.122, que solo desaparece si la tabla cabe. */
  collapsedCount: number;
  rowsTotal: number;
}

/**
 * Intenta encajar una tabla en el presupuesto que queda, en cascada:
 *   Nivel 1 — completa (todas sus filas de document_chunks + su
 *     table_summary si existe), si cabe entera. El orden no importa: entra
 *     todo, así que ni la pertenencia ni el colapso tienen nada que decidir.
 *   Nivel 2 — table_summary (no compite, se resta primero) + filas. F-44: las
 *     filas RECUPERADAS se parten primero en IDÉNTICAS (coinciden con una
 *     misma fila del analizado en TODAS las columnas compartidas — no pueden
 *     sustentar contradicción sobre esas columnas, y R2 las descartaría por
 *     sin_columna_comun sobre el resto) y EL RESTO. Las idénticas se
 *     colapsan en una única línea de contexto (buildContextFragment), que
 *     entra primero — son, por definición, el grupo de mayor cruce posible.
 *     El resto entra entera, ordenada por cuántas columnas cruzan VALOR con
 *     el documento analizado (countCrossings, F-42), descendente, score como
 *     desempate — "el score decide entre lo incomparable, la estructura
 *     entre lo comparable". Comparación puramente estructural: igualdad
 *     exacta tras normalizar, sin sinónimos ni distancia de edición (B.95) —
 *     un valor que difiere legítimamente (la propia contradicción que se
 *     busca) cuenta como NO cruce ni como idéntica, a propósito.
 *   Nivel 3 — solo table_summary, si ni las filas caben. Sin filas, tampoco
 *     hay nada que ordenar ni que colapsar.
 * Devuelve null si ni el resumen solo cabe — la tabla no entra en absoluto.
 */
function assembleTable(
  unit: TableUnit,
  docChunks: StoredChunk[],
  like: DocumentFragment,
  remainingBudget: number,
  remainingCount: number,
  analyzedValueIndex: Map<string, Set<string>>,
  analyzedRows: StoredChunk[],
): {
  level: 1 | 2 | 3;
  fragments: DocumentFragment[];
  usedChars: number;
  belongingUsed: number;
  collapsedCount: number;
  /** F-45: solo presente cuando el colapso SÍ entró (la línea agregada cupo
   *  en presupuesto) — no en el caso patológico donde las idénticas vuelven
   *  a competir sueltas, porque ahí no hubo colapso real que reportar. */
  structural?: { columns: string[]; rowsTotal: number };
  /** F-74 P2: filas RECUPERADAS que no entraron. 0 en nivel 1 (entran todas,
   *  incluidas las que Pinecone no devolvió). */
  rowsLeftOut: number;
} | null {
  const allRowChunks = docChunks
    .filter(c => c.tableId === unit.tableId && c.chunkType === 'table_row')
    .sort((a, b) => a.chunkIndex - b.chunkIndex);
  const summaryChunk = docChunks.find(c => c.tableId === unit.tableId && c.chunkType === 'table_summary') ?? null;
  const summaryFragment = summaryChunk ? toSyntheticFragment(summaryChunk, like, unit.score) : null;
  const summaryChars = summaryFragment?.text.length ?? 0;

  const allRowFragments = allRowChunks.map(c => toSyntheticFragment(c, like, unit.score));
  const level1Chars = allRowFragments.reduce((sum, f) => sum + f.text.length, 0) + summaryChars;
  const level1Count = allRowFragments.length + (summaryFragment ? 1 : 0);

  if (level1Count > 0 && level1Chars <= remainingBudget && level1Count <= remainingCount) {
    return {
      level: 1,
      fragments: summaryFragment ? [...allRowFragments, summaryFragment] : allRowFragments,
      usedChars: level1Chars,
      belongingUsed: 0,
      collapsedCount: 0,
      rowsLeftOut: 0,
    };
  }

  if (summaryFragment) {
    const budgetForRows = remainingBudget - summaryChars;
    const countForRows = remainingCount - 1;
    if (budgetForRows >= 0 && countForRows >= 0) {
      const sharedCols = sharedColumnsForTable(unit.tableId, docChunks, analyzedValueIndex);
      const crossingsByIndex = new Map<number, number>();
      const identicalRows: DocumentFragment[] = [];
      let restRows: DocumentFragment[] = [];
      for (const rowFragment of unit.recoveredRows) {
        const crossings = countCrossings(rowFragment, docChunks, analyzedValueIndex);
        crossingsByIndex.set(rowFragment.chunkIndex, crossings);
        const stored = docChunks.find(c => c.chunkIndex === rowFragment.chunkIndex);
        const isIdentical = crossings > 0 && stored && findIdenticalAnalyzedRow(stored, analyzedRows, sharedCols);
        if (isIdentical) identicalRows.push(rowFragment);
        else restRows.push(rowFragment);
      }
      const byRestOrder = (a: DocumentFragment, b: DocumentFragment) => {
        const ca = crossingsByIndex.get(a.chunkIndex) ?? 0;
        const cb = crossingsByIndex.get(b.chunkIndex) ?? 0;
        return ca !== cb ? cb - ca : b.score - a.score;
      };
      restRows.sort(byRestOrder);

      const packedRows: DocumentFragment[] = [];
      let usedRowChars = 0;
      let belongingUsed = 0;
      let collapsedCount = 0;
      let structural: { columns: string[]; rowsTotal: number } | undefined;

      if (identicalRows.length > 0) {
        const aggregated = buildContextFragment(identicalRows, docChunks, sharedCols, like, unit.score);
        if (aggregated.fragment.text.length <= budgetForRows && packedRows.length < countForRows) {
          packedRows.push(aggregated.fragment);
          usedRowChars += aggregated.fragment.text.length;
          collapsedCount = identicalRows.length;
          structural = { columns: aggregated.columns, rowsTotal: allRowChunks.length };
        } else {
          // Caso patológico: ni la línea agregada cupo. Las idénticas vuelven
          // a competir como cualquier otra fila, sin colapsar — mejor una
          // fila entera que ninguna. Sin colapso real, no hay dato estructural
          // que reportar (structural queda undefined).
          restRows = [...restRows, ...identicalRows].sort(byRestOrder);
        }
      }

      // F-74 P2: `rowsLeftOut` — las filas RECUPERADAS que no entraron. Los dos
      // caminos van bajo el mismo número porque para quien lee el aviso
      // significan lo mismo ("no se comparó por tamaño"), y el nivel del
      // tableLog ya distingue el caso extremo: el `continue` salta una fila que
      // no cabe y sigue probando, el `break` se lleva de golpe todo lo que
      // queda por detrás.
      //
      // SOLO recuperadas, a propósito. Las filas que Pinecone nunca devolvió no
      // se quedaron fuera "por tamaño": no llegaron a competir. Contarlas
      // inflaría el aviso con un problema distinto (el del retrieval).
      //
      // Las idénticas NO se cuentan cuando el colapso entró: están
      // representadas en la línea de contexto, no perdidas. Si el colapso NO
      // cupo (caso patológico de arriba) vuelven a `restRows` y compiten como
      // cualquiera, así que se cuentan igual que el resto.
      let rowsLeftOut = 0;
      for (let ri = 0; ri < restRows.length; ri++) {
        const rowFragment = restRows[ri];
        if (packedRows.length >= countForRows) {
          rowsLeftOut += restRows.length - ri;
          break;
        }
        if (usedRowChars + rowFragment.text.length > budgetForRows) {
          rowsLeftOut++;
          continue;
        }
        packedRows.push(rowFragment);
        usedRowChars += rowFragment.text.length;
        if ((crossingsByIndex.get(rowFragment.chunkIndex) ?? 0) > 0) belongingUsed++;
      }
      if (packedRows.length > 0) {
        return { level: 2, fragments: [...packedRows, summaryFragment], usedChars: summaryChars + usedRowChars, belongingUsed, collapsedCount, structural, rowsLeftOut };
      }
    }
    // Nivel 3: no cupo NINGUNA fila. Es el extremo del mismo fenómeno, así que
    // va bajo la misma clave — se quedan fuera todas las recuperadas.
    if (summaryChars <= remainingBudget && remainingCount >= 1) {
      return { level: 3, fragments: [summaryFragment], usedChars: summaryChars, belongingUsed: 0, collapsedCount: 0, rowsLeftOut: unit.recoveredRows.length };
    }
  }

  return null;
}

interface TableLevelLog {
  tableId: string;
  sheetName: string | null;
  /** '3-forzado' (F-43): último recurso cuando la tabla no tiene
   *  table_summary (inalcanzable hoy — toda tabla con tableId lo tiene por
   *  construcción, ver chunking.ts) y ni siquiera su fila más corta cabría
   *  por la vía normal. Entra igual, forzada, como única fila sin resumen —
   *  no es nivel 2 (eso implicaría resumen) ni nivel 3 (eso implicaría CERO
   *  filas): etiquetarlo como cualquiera de los dos habría hecho mentir al
   *  log justo en el caso raro que existe para detectar. */
  level: 1 | 2 | 3 | '3-forzado';
  rowsUsed: number;
  rowsTotal: number;
  /** Solo tiene sentido en nivel 2: de las filas usadas, cuántas entraron
   *  por pertenencia — F-42, cruce de VALOR, no solo de columna — en vez de
   *  por hueco tras agotarse ese grupo. */
  belongingUsed: number;
  /** F-44: filas REALES representadas por la línea de contexto colapsada (0
   *  si no hubo colapso). rowsUsed las incluye — sin esto, rowsUsed contaría
   *  solo las filas que entraron sueltas y parecería que faltan las que en
   *  realidad están, resumidas, en una sola línea. */
  collapsedCount: number;
  /** F-74 P2: filas RECUPERADAS que no entraron. 0 en nivel 1. */
  rowsLeftOut: number;
  /** F-74 P2: cuántas filas de la tabla devolvió Pinecone. Es el DENOMINADOR
   *  del aviso, y NO es rowsTotal: las filas que nunca fueron candidatas no se
   *  quedaron fuera «por tamaño», no llegaron a competir. */
  rowsRecovered: number;
  chars: number;
}

/**
 * Recorre las unidades en orden de score y las mete enteras hasta agotar
 * presupuesto (3000 caracteres) o tope (25 "piezas": filas + resúmenes +
 * fragmentos de prosa, mismo tope y mismo significado que antes de F-41).
 *
 * Garantía de no devolver la selección vacía (la que ya tenía
 * selectFragmentsWithinBudget): acotada a la primera unidad, y sin forzar
 * nunca una tabla entera por encima del presupuesto — una tabla grande (p.
 * ej. 90 filas) forzada completa desbordaría el presupuesto en un orden de
 * magnitud, no en el margen acotado que la garantía original toleraba para
 * un único fragmento. Por eso una tabla como primera unidad pasa por la
 * cascada normal (1→2→3) igual que cualquier otra: con el presupuesto
 * íntegro de 3000 caracteres por delante, el nivel 3 (solo el resumen, unos
 * pocos cientos de caracteres) cabe prácticamente siempre. Solo si ni eso
 * cupiera se fuerza el resumen solo (o, a falta de resumen, la fila
 * recuperada más corta) como último recurso.
 */
// Exportada el 29/09/2026 (B.281), con `buildUnits`: el caso decisivo de `dejoFuera` pasa por aquí.
export function selectUnitsWithinBudget(
  units: Unit[],
  docChunks: StoredChunk[],
  like: DocumentFragment,
  analyzedValueIndex: Map<string, Set<string>>,
  analyzedRows: StoredChunk[],
  /** F-73: el presupuesto entra por parámetro. Antes se leía
   *  FRAGMENT_BUDGET_CHARS_QUICK directo del módulo, lo que impedía que el
   *  exhaustivo tuviera uno propio sin duplicar la función. */
  budgetChars: number,
): { selected: DocumentFragment[]; tableLog: TableLevelLog[]; unitsIn: number; unitsOut: number; structuralOverlaps: StructuralOverlap[] } {
  const selected: DocumentFragment[] = [];
  const tableLog: TableLevelLog[] = [];
  const structuralOverlaps: StructuralOverlap[] = [];
  let usedChars = 0;
  let unitsIn = 0;

  for (let i = 0; i < units.length; i++) {
    if (selected.length >= MAX_FRAGMENTS_PER_DOC_QUICK) break;
    const unit = units[i];
    const remainingBudget = budgetChars - usedChars;
    const remainingCount = MAX_FRAGMENTS_PER_DOC_QUICK - selected.length;

    if (unit.kind === 'prose') {
      const forceInclude = i === 0 && selected.length === 0;
      if (forceInclude || (unit.fragment.text.length <= remainingBudget && remainingCount >= 1)) {
        selected.push(unit.fragment);
        usedChars += unit.fragment.text.length;
        unitsIn++;
      }
      continue;
    }

    const assembled = assembleTable(unit, docChunks, like, remainingBudget, remainingCount, analyzedValueIndex, analyzedRows);
    if (assembled) {
      selected.push(...assembled.fragments);
      usedChars += assembled.usedChars;
      unitsIn++;
      const rowsTotal = docChunks.filter(c => c.tableId === unit.tableId && c.chunkType === 'table_row').length;
      // F-44: rowsUsed cuenta filas REALES representadas, no fragmentos — la
      // línea agregada es un fragmento pero representa collapsedCount filas.
      const individualRowsUsed = assembled.fragments.filter(f => {
        const stored = docChunks.find(c => c.chunkIndex === f.chunkIndex);
        return stored?.chunkType === 'table_row';
      }).length;
      const rowsUsed = individualRowsUsed + assembled.collapsedCount;
      tableLog.push({
        tableId: unit.tableId,
        sheetName: unit.sheetName,
        level: assembled.level,
        rowsUsed,
        rowsTotal,
        belongingUsed: assembled.belongingUsed,
        collapsedCount: assembled.collapsedCount,
        rowsLeftOut: assembled.rowsLeftOut,
        rowsRecovered: unit.recoveredRows.length,
        chars: assembled.usedChars,
      });
      if (assembled.structural) {
        structuralOverlaps.push({
          tableId: unit.tableId,
          sheetName: unit.sheetName,
          columns: assembled.structural.columns,
          collapsedCount: assembled.collapsedCount,
          rowsTotal: assembled.structural.rowsTotal,
        });
      }
      continue;
    }

    if (i === 0 && selected.length === 0) {
      const summaryChunk = docChunks.find(c => c.tableId === unit.tableId && c.chunkType === 'table_summary');
      const rowsTotal = docChunks.filter(c => c.tableId === unit.tableId && c.chunkType === 'table_row').length;
      if (summaryChunk) {
        const f = toSyntheticFragment(summaryChunk, like, unit.score);
        selected.push(f);
        usedChars += f.text.length;
        unitsIn++;
        tableLog.push({ tableId: unit.tableId, sheetName: unit.sheetName, level: 3, rowsUsed: 0, rowsTotal, belongingUsed: 0, collapsedCount: 0, rowsLeftOut: unit.recoveredRows.length, rowsRecovered: unit.recoveredRows.length, chars: f.text.length });
      } else if (unit.recoveredRows.length > 0) {
        const shortest = [...unit.recoveredRows].sort((a, b) => a.text.length - b.text.length)[0];
        selected.push(shortest);
        usedChars += shortest.text.length;
        unitsIn++;
        tableLog.push({ tableId: unit.tableId, sheetName: unit.sheetName, level: '3-forzado', rowsUsed: 1, rowsTotal, belongingUsed: 0, collapsedCount: 0, rowsLeftOut: Math.max(0, unit.recoveredRows.length - 1), rowsRecovered: unit.recoveredRows.length, chars: shortest.text.length });
      }
    }
  }

  return { selected, tableLog, unitsIn, unitsOut: units.length - unitsIn, structuralOverlaps };
}
