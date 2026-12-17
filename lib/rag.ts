/**
 * Motor RAG (Retrieval-Augmented Generation).
 *
 * Estrategia: documento completo en contexto.
 *
 * 1. Convierte la pregunta en un vector (embedding)
 * 2. Busca los chunks más relevantes en Pinecone (topK 15)
 * 3. Identifica los documentos a los que pertenecen esos chunks
 * 4. Recupera el texto completo de esos documentos desde Supabase
 * 5. Pasa los documentos completos a Claude como contexto
 *
 * Ventajas sobre pasar chunks sueltos:
 * - Nunca se pierde información por un corte de chunk malo
 * - Claude tiene el contexto completo de cada documento
 * - Mejor calidad de respuesta cuando la info cruza secciones
 */

import { queryVectors, CORPUS_ACTIVO } from './pinecone/vectors';
import { documentosVivos, repartoPorFilaViva, pararPorVerificacion, idsParaElRegistro } from './documents/vivos';
import { documentIdsDeLosMatches } from './analysis/criba-de-matches';
import { ESTADO_DEL_CORPUS } from './documents/estado';
import {
  documentosNombrados,
  laPreguntaPodriaNombrarUnFichero,
  type DocumentoNombrable,
} from './chat/documentos-nombrados';
import { generateQueryEmbedding } from './embeddings';
import { callLLMWithUsage } from './analysis/llm-client';
import type { SupabaseClient } from '@supabase/supabase-js';
import { getActiveRulesText } from '@/lib/learning/rules';

/** Cuántos chunks recuperar de Pinecone para identificar documentos relevantes. */
const TOP_K = 15;

/** Máximo de documentos completos a pasar como contexto. */
const MAX_DOCUMENTS = 6;

/** Máximo de caracteres totales de contexto (seguridad contra documentos enormes). */
const MAX_CONTEXT_CHARS = 30000;

/** Score mínimo para considerar un match relevante. */
const MIN_SCORE = 0.3;

const MAX_HISTORY_MESSAGES = 6;
const MAX_OUTPUT_TOKENS = 4096;
const TEMPERATURE = 0.3;

function buildSystemPrompt(orgRulesBlock: string): string {
  const today = new Date().toLocaleDateString('es-ES', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
  });
  return `Hoy es ${today}.

Eres un asistente experto en documentación empresarial. Tu trabajo es responder preguntas basándote ÚNICAMENTE en los documentos que se te proporcionan.

REGLAS:
1. Responde SOLO con información que encuentres en los documentos proporcionados.
2. Si no encuentras la respuesta en los documentos, dilo claramente: "No encontré información sobre esto en la documentación disponible."
3. NUNCA inventes información ni supongas datos que no estén en los documentos.
4. Cita el nombre del documento cuando sea relevante para que el usuario pueda consultarlo.
5. Sé conciso pero completo. Usa formato Markdown para estructurar la respuesta.
6. Mantén el mismo idioma que la pregunta del usuario.
7. Si la pregunta es ambigua, pide aclaración.
8. Si hay información contradictoria entre documentos, señálalo.
9. Tienes acceso al historial reciente de la conversación. Úsalo para entender referencias como "eso", "lo anterior", "y cómo se hace", etc.
10. Responde de forma completa sin cortar la respuesta. Si la respuesta es larga, estructura bien con secciones.
11. Tienes acceso a documentos COMPLETOS, no fragmentos. Revisa todo el contenido de cada documento para dar la respuesta más completa posible.
12. SIEMPRE basa tus respuestas en la documentación proporcionada. Puedes usar tus propias palabras para explicar, pero el contenido debe estar fundamentado en los documentos. Si no encuentras información relevante en la documentación para responder la pregunta, dilo claramente.
13. Cuando el usuario te pregunte si has usado la documentación, responde con honestidad. Si tu respuesta se basó en los documentos proporcionados, confírmalo y cita las fuentes específicas. Puedes explicar conceptos con tus propias palabras para hacerlos más comprensibles, eso no significa que estés inventando información. La diferencia es: inventar es decir algo que no está en ningún documento; reformular es explicar lo mismo con palabras más sencillas, lo cual es correcto y deseable. Si alguna parte de tu respuesta fue más allá de lo que dicen los documentos, indica claramente qué parte es interpretación tuya y qué parte viene de la documentación.
${orgRulesBlock}
15. ⚠️ TRES SITUACIONES DISTINTAS, Y NO SE CONFUNDEN. (a) Si encuentras la
respuesta en los documentos, respóndela. (b) Si un documento viene marcado como
INCLUIDO PORQUE EL USUARIO LO NOMBRÓ y su contenido no responde a la pregunta,
di que ESE DOCUMENTO SÍ ESTÁ en su documentación pero que no encuentras dentro
nada que responda a lo que pregunta — y, si puedes, di brevemente de qué trata.
(c) NUNCA afirmes que un documento no existe o que no tienes acceso a él: lo que
puedes afirmar es que no encuentras la información, nunca que el documento no
está.
16. Cuando los documentos contienen datos tabulares (tablas, listas, registros), elige el formato de respuesta que mejor se adapte a la pregunta del usuario. Usa prosa natural o listas simples para respuestas directas. Usa tablas solo cuando el usuario pida explícitamente un formato de cuadrícula, comparativa o tabla, o cuando la respuesta tenga muchas columnas y filas donde una tabla sea claramente más legible. Nunca uses formato de tabla Markdown como formato por defecto.`;
}

export interface ConversationMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface RAGResult {
  answer: string;
  sources: Array<{
    documentId: string;
    documentName: string;
    score: number;
    chunks: number[];
    totalChunks: number;
  }>;
  usage: {
    inputTokens: number;
    outputTokens: number;
  };
  noContext: boolean;
  /** Documentos relevantes encontrados antes de recortar a MAX_DOCUMENTS. */
  relevantDocsFound: number;
  /** Documentos que finalmente entraron en el contexto del LLM. */
  documentsUsed: number;
}

/**
 * Convierte el error genérico de llm-client en una de las categorías
 * de error que /api/ask sabe traducir a mensaje de usuario.
 */
function mapLLMError(err: unknown): never {
  const message = err instanceof Error ? err.message : String(err);

  if (/HTTP 401|HTTP 403/.test(message)) throw new Error('AUTH_ERROR');
  if (/HTTP 429/.test(message)) throw new Error('RATE_LIMIT_EXCEEDED');
  if (/HTTP 529/.test(message)) throw new Error('SERVICE_OVERLOADED');
  if (/HTTP 5\d\d/.test(message)) throw new Error('SERVICE_ERROR');

  throw new Error('SERVICE_ERROR');
}

/**
 * Si hay historial de conversación, usa Haiku para reformular la pregunta
 * del usuario en una query autónoma con suficientes palabras clave para
 * Pinecone. La pregunta original se sigue usando para la respuesta final.
 *
 * Operación interna — no facturable, no afecta al coste en créditos.
 */
async function rewriteQueryForSearch(
  question: string,
  history: ConversationMessage[],
): Promise<string> {
  const recentHistory = history.slice(-MAX_HISTORY_MESSAGES);

  const historyText = recentHistory
    .map(m => `${m.role === 'user' ? 'Usuario' : 'Asistente'}: ${m.content.slice(0, 400)}`)
    .join('\n');

  const prompt = `Historial de conversación:
${historyText}

Nueva pregunta del usuario: "${question}"

Reformula la pregunta para que se entienda por sí sola sin necesidad del historial. Devuelve SOLO la pregunta reformulada, nada más.`;

  try {
    const response = await callLLMWithUsage('', {
      system: 'Eres un asistente que reformula preguntas para hacerlas autónomas y con palabras clave explícitas.',
      messages: [{ role: 'user', content: prompt }],
      model: 'haiku',
      maxOutputTokens: 100,
      temperature: 0,
    });
    return response.text.trim() || question;
  } catch (err) {
    // Si falla la reformulación, usar la pregunta original sin interrumpir el flujo
    console.warn('[RAG] Query rewrite failed, using original:', err instanceof Error ? err.message : err);
    return question;
  }
}

/**
 * Ejecuta una consulta RAG completa con documentos completos como contexto.
 */
export async function queryRAG(
  question: string,
  orgId: string,
  supabase: SupabaseClient,
  conversationHistory: ConversationMessage[] = []
): Promise<RAGResult> {
  // 1. Si hay historial, reformular la pregunta para mejorar la búsqueda
  const searchQuery = conversationHistory.length > 0
    ? await rewriteQueryForSearch(question, conversationHistory)
    : question;

  if (conversationHistory.length > 0 && searchQuery !== question) {
    console.log(`[RAG] Query rewritten for search: pregunta=${question.length}c → consulta=${searchQuery.length}c`);
  }

  // Generar embedding de la query reformulada (la pregunta original va al LLM)
  const queryVector = await generateQueryEmbedding(searchQuery);

  // 2. Buscar en Pinecone los chunks más relevantes
  const matches = await queryVectors(orgId, {
    vector: queryVector,
    topK: TOP_K,
    includeMetadata: true,
    filter: CORPUS_ACTIVO,
  });

  // ── LO QUE LA PREGUNTA NOMBRA, QUE LA SIMILITUD NO PUEDE VER ──────────
  //
  // El nombre del fichero NO está en el texto embebido, así que preguntar por él
  // compara esa frase contra trozos que no lo contienen. Va ANTES de las dos
  // salidas tempranas: el caso que rompió esto era precisamente uno que no
  // llegaba al modelo.
  const nombrados = await documentosNombradosDelCorpus(supabase, orgId, question);

  // Si no hay resultados relevantes NI documentos nombrados, no llamamos al LLM
  if (nombrados.length === 0 && (matches.length === 0 || (matches[0].score && matches[0].score < MIN_SCORE))) {
    return {
      answer:
        // ⚠️ YA NO DICE «asegúrate de que han sido subidos». Esa frase le dijo al
        // director que subiera un documento que ya estaba subido: era una
        // conclusión sobre SU corpus sacada de no haber encontrado parecido. Lo
        // que sí se puede decir es qué hacer para que la búsqueda por nombre
        // entre, que no afirma nada sobre lo que hay o no hay.
        'No encontré información relevante sobre esto en la documentación disponible. ' +
        'Si te refieres a un documento concreto, escribe su nombre completo con su extensión (por ejemplo, informe.xlsx).',
      sources: [],
      usage: { inputTokens: 0, outputTokens: 0 },
      noContext: true,
      relevantDocsFound: 0,
      documentsUsed: 0,
    };
  }

  // ══ 2-bis · ¿EXISTEN? LA PRIMERA PREGUNTA — F-115 (22/09/2026) ══
  //
  // ═══════════════════════════════════════════════════════════════════════════
  // ⚠️ ESTA GUARDA YA EXISTÍA (B.225) Y ESTABA EN EL SITIO EQUIVOCADO: corría
  // sobre `topDocs`, o sea DESPUÉS de puntuar, deduplicar y recortar a cuatro.
  // El efecto: un documento sin fila podía DESPLAZAR a uno real del top-4 y
  // caerse después, así que el usuario recibía una respuesta con menos fuentes
  // y nada lo decía. Ahora se pregunta antes de puntuar: lo que no existe no
  // compite.
  //
  // ⚠️ Y CAMBIA EL CRITERIO, no sólo el sitio. La guarda vieja se apoyaba en
  // `fetchFullTexts`, que consultaba `documents` **sin filtrar por
  // organización**: su predicado real era «existe una fila con ese id en alguna
  // organización». `documentosVivos` filtra por `org_id`, que es la pregunta que
  // se quería hacer.
  //
  // ⚠️ Y SI NO SE PUEDE VERIFICAR, SE PARA. Antes se dejaba pasar todo —con el
  // fallo cerrado declarado como «decisión de producto pendiente del director»—
  // y el 22/09/2026 el director la tomó: se para. El crédito se devuelve solo,
  // por el `catch` de `/api/ask` y `devolverSiNoSeEntrego`.
  // ═══════════════════════════════════════════════════════════════════════════
  const existencia = await documentosVivos(supabase, {
    orgId,
    ids: documentIdsDeLosMatches(matches as Array<{ id?: string; metadata?: Record<string, unknown>; score?: number }>),
  });
  if (existencia.estado === 'no_leido') {
    pararPorVerificacion('rag', existencia.motivo);
  }

  // ⚠️ LOS NOMBRADOS NO PASAN POR AQUÍ, y es a propósito: salen de una consulta a
  // `documents` (`documentosNombradosDelCorpus`), así que tienen fila POR
  // CONSTRUCCIÓN. Verificar lo que acaba de salir de la tabla sería preguntar
  // dos veces lo mismo.
  const conDocumentId = matches
    .map(m => ({
      documentId: m.metadata ? String(m.metadata.documentId ?? '') : '',
      match: m,
    }))
    .filter(x => x.documentId !== '');
  const { vivos: deLaBusqueda, sinFila } = repartoPorFilaViva(conDocumentId, existencia.generaciones);
  if (sinFila.length > 0) {
    // ⚠️ RECUENTO E IDS, y los vectorId además del documento: son lo que hace
    // falta para ir a buscarlos con /api/admin/vectores-de-un-documento.
    const documentos = [...new Set(sinFila.map(x => x.documentId))];
    const vectores = idsParaElRegistro(sinFila.map(x => x.match.id));
    console.warn(
      `[RAG] SIN FILA VIVA — ${sinFila.length} fragmento(s) de ${documentos.length} documento(s) ` +
      `descartados antes de puntuar | org=${orgId} | docs=${documentos.join(',')} | vectores=${vectores.join(',')}`,
    );
  }

  // 3. Identificar los documentos relevantes (deduplicar por documentId)
  const docScores = new Map<string, {
    documentId: string; documentName: string; maxScore: number;
    chunks: Set<number>; totalChunks: number;
    /** Llegó porque la pregunta lo nombra, no porque se pareciera. */
    porNombre?: boolean;
  }>();
  // ⚠️ SOBRE `deLaBusqueda`, NO SOBRE `matches`: lo que no tiene fila ya se
  // apartó arriba y no llega a puntuar.
  for (const { match: m } of deLaBusqueda) {
    if (!m.metadata || typeof m.score !== 'number' || m.score < MIN_SCORE) continue;
    const docId = String(m.metadata.documentId || '');
    const docName = String(m.metadata.documentName || 'Documento');
    if (!docId) continue;

    const chunkIndex = typeof m.metadata.chunkIndex === 'number' ? m.metadata.chunkIndex : Number(m.metadata.chunkIndex ?? 0);
    const totalChunks = typeof m.metadata.totalChunks === 'number' ? m.metadata.totalChunks : Number(m.metadata.totalChunks ?? 1);

    const existing = docScores.get(docId);
    if (!existing) {
      docScores.set(docId, { documentId: docId, documentName: docName, maxScore: m.score, chunks: new Set([chunkIndex]), totalChunks });
    } else {
      existing.chunks.add(chunkIndex);
      if (m.score > existing.maxScore) existing.maxScore = m.score;
      if (totalChunks > existing.totalChunks) existing.totalChunks = totalChunks;
    }
  }

  // Cuantos documentos relevantes habia antes de recortar a MAX_DOCUMENTS.
  // Si se descartan, hay que decirselo al usuario (A.1): una respuesta
  // incompleta en silencio es peor que una respuesta con aviso.
  const relevantDocsFound = docScores.size;

  // ⚠️ LOS NOMBRADOS SE AÑADEN, NO SUSTITUYEN. Nada de lo que hoy se encuentra
  // por contenido se deja de encontrar: esto sólo puede sumar documentos. Y los
  // que la similitud YA trajo no se duplican — se marcan, para que el modelo
  // sepa cuáles llegaron por nombre y pueda decir la frase que hoy no puede
  // decir: «está en tu documentación, pero no encuentro dentro nada que
  // responda a esto».
  for (const doc of nombrados) {
    const yaEsta = docScores.get(doc.id);
    if (yaEsta) { yaEsta.porNombre = true; continue; }
    docScores.set(doc.id, {
      documentId: doc.id,
      documentName: doc.name,
      // Puntuación 0: no compitió por similitud. Va al final del orden, así que
      // nunca desplaza a un documento que sí era relevante.
      maxScore: 0,
      chunks: new Set<number>(),
      totalChunks: 0,
      porNombre: true,
    });
  }

  // Ordenar por score y limitar
  const topDocs = [...docScores.values()]
    .sort((a, b) => b.maxScore - a.maxScore)
    .slice(0, MAX_DOCUMENTS);

  if (topDocs.length === 0) {
    return {
      answer: 'No encontré información relevante sobre esto en la documentación disponible.',
      sources: [],
      usage: { inputTokens: 0, outputTokens: 0 },
      noContext: true,
      relevantDocsFound: 0,
      documentsUsed: 0,
    };
  }

  // 4. Recuperar texto completo de Supabase.
  //
  // ⚠️ YA NO DEVUELVE `conFila`: la guarda de B.225 se movió arriba, a antes de
  // puntuar, y con ella se fue la única razón por la que esta consulta llevaba
  // dos pasajeros. La comprobación de existencia la hace `documentosVivos`, que
  // sí filtra por organización — esta consulta no lo hacía.
  const docIds = topDocs.map(d => d.documentId);
  const fullTexts = await fetchFullTexts(supabase, docIds);

  // 5. Construir contexto con documentos completos
  const context = buildContext(topDocs, fullTexts, matches as Array<{ metadata?: Record<string, unknown>; score?: number }>);

  // 6. Construir mensajes para Claude
  const recentHistory = conversationHistory.slice(-MAX_HISTORY_MESSAGES);

  const userQuestion = `DOCUMENTOS RELEVANTES:

${context}

---

PREGUNTA DEL USUARIO: ${question}`;

  const messages: Array<{ role: 'user' | 'assistant'; content: string }> = [
    ...recentHistory,
    { role: 'user', content: userQuestion },
  ];

  // 7. Llamar a Claude
  const activeRules = await getActiveRulesText(supabase, orgId);
  const orgRulesBlock = activeRules
    ? `\nCONVENCIONES DE LA ORGANIZACIÓN: además de lo anterior, sigue estas convenciones propias de la organización. Afectan solo a la FORMA de la respuesta (tono, idioma, estructura, longitud), nunca al fondo: NO te autorizan a responder sin base documental ni a inventar. Las reglas de honestidad anteriores prevalecen sobre estas.\n${activeRules}\n`
    : '';

  let text: string;
  let usage: { inputTokens: number; outputTokens: number };
  try {
    const response = await callLLMWithUsage('', {
      system: buildSystemPrompt(orgRulesBlock),
      messages,
      model: 'haiku',
      maxOutputTokens: MAX_OUTPUT_TOKENS,
      temperature: TEMPERATURE,
    });
    text = response.text;
    usage = response.usage;
  } catch (err) {
    console.error('[RAG] LLM call failed:', err instanceof Error ? err.message : err);
    mapLLMError(err);
    throw err;
  }

  return {
    answer: text || 'No se pudo generar una respuesta.',
    sources: topDocs.map(d => ({
      documentId: d.documentId,
      documentName: d.documentName,
      score: d.maxScore,
      chunks: [...d.chunks].sort((a, b) => a - b),
      totalChunks: d.totalChunks,
    })),
    usage,
    noContext: false,
    relevantDocsFound,
    documentsUsed: topDocs.length,
  };
}

// ============================================================
// Helpers internos
// ============================================================

/**
 * LOS DOCUMENTOS DEL CORPUS QUE LA PREGUNTA NOMBRA.
 *
 * ⚠️ LA CONSULTA SÓLO SE HACE SI PUEDE HABER COINCIDENCIA. Un nombre con
 * extensión no puede ser subcadena de una pregunta que no tenga un punto, así
 * que la mayoría de las preguntas no pagan nada. No es una optimización
 * oportunista: es una condición NECESARIA, y por eso no puede descartar un caso
 * bueno.
 *
 * ⚠️ Y FALLA CERRADA: si la consulta no contesta, se devuelve la lista vacía y
 * el chat se comporta exactamente como ayer. Un fallo de la base no puede
 * convertirse en «este documento no existe» — que es justo el error que esta
 * pieza viene a cerrar.
 *
 * El filtro del estado NO se escribe aquí a mano: sale de `ESTADO_DEL_CORPUS`,
 * la misma definición de la que sale el filtro de Pinecone.
 */
async function documentosNombradosDelCorpus(
  supabase: SupabaseClient,
  orgId: string,
  question: string,
): Promise<DocumentoNombrable[]> {
  if (!laPreguntaPodriaNombrarUnFichero(question)) return [];

  const { data, error } = await supabase
    .from('documents')
    .select('id, name')
    .eq('org_id', orgId)
    .eq('analysis_status', ESTADO_DEL_CORPUS);

  if (error || !data) {
    console.warn('[RAG] no se pudo leer la lista de documentos para buscar por nombre:', error?.message);
    return [];
  }

  return documentosNombrados(question, data as DocumentoNombrable[]);
}

/**
 * Recupera el texto completo de los documentos desde Supabase.
 * Si un documento no tiene full_text (aún no se migró), reconstruye
 * desde los chunks de Pinecone como fallback.
 */
async function fetchFullTexts(
  supabase: SupabaseClient,
  documentIds: string[],
): Promise<Map<string, string>> {
  const textos = new Map<string, string>();

  const { data, error } = await supabase
    .from('documents')
    .select('id, full_text')
    .in('id', documentIds);

  if (error) {
    // Un `full_text` que no se pudo leer NO es una razón para no contestar: el
    // documento existe —eso ya lo verificó `documentosVivos`— y `buildContext`
    // sabe reconstruirlo desde los trozos, que es lo que hace con los documentos
    // antiguos que nunca tuvieron `full_text`.
    console.warn('[RAG] Error fetching full_text:', error.message);
    return textos;
  }

  for (const row of data || []) {
    if (row.full_text && row.full_text.trim().length > 0) {
      textos.set(row.id, row.full_text);
    }
  }

  return textos;
}

/**
 * Construye el bloque de contexto para Claude.
 *
 * Para cada documento relevante:
 * - Si tiene full_text en Supabase → usa el documento completo
 * - Si no (fallback) → usa los chunks recuperados de Pinecone
 *
 * Respeta MAX_CONTEXT_CHARS para no exceder el contexto.
 */
/**
 * ⚠️ SE EXPORTA PARA PODER PROBARLA, Y NO ES UN CAPRICHO: el 14/09/2026 una
 * edición mecánica se llevó por delante la línea `totalChars += …` de este
 * bucle. Ni el compilador ni las 961 pruebas dijeron nada —`totalChars` seguía
 * declarado y leído— y el efecto era que **el tope de contexto dejaba de
 * aplicarse**: con el acumulador clavado en cero, todos los documentos entraban
 * enteros. Lo cazó mirar el fichero. Un límite sin prueba es un límite que se
 * puede borrar sin que nadie se entere.
 */
export function buildContext(
  topDocs: Array<{ documentId: string; documentName: string; maxScore: number; porNombre?: boolean }>,
  fullTexts: Map<string, string>,
  matches: Array<{ metadata?: Record<string, unknown>; score?: number }>,
): string {
  const sections: string[] = [];
  let totalChars = 0;

  for (const doc of topDocs) {
    const fullText = fullTexts.get(doc.documentId);

    let docContent: string;
    if (fullText) {
      // Documento completo disponible
      docContent = fullText;
    } else {
      // Fallback: reconstruir desde chunks de Pinecone
      const docChunks = matches
        .filter(m => m.metadata && String(m.metadata.documentId) === doc.documentId)
        .map(m => ({
          text: String(m.metadata!.text || ''),
          chunkIndex: Number(m.metadata!.chunkIndex ?? 0),
        }))
        .sort((a, b) => a.chunkIndex - b.chunkIndex);

      // Deduplicar chunks por índice
      const seen = new Set<number>();
      const uniqueChunks = docChunks.filter(c => {
        if (seen.has(c.chunkIndex)) return false;
        seen.add(c.chunkIndex);
        return true;
      });

      docContent = uniqueChunks.map(c => c.text).join('\n\n');
    }

    // Respetar límite de contexto total
    if (totalChars + docContent.length > MAX_CONTEXT_CHARS) {
      const remaining = MAX_CONTEXT_CHARS - totalChars;
      if (remaining > 500) {
        // Hay espacio para un trozo significativo
        docContent = docContent.slice(0, remaining) + '\n[... documento truncado por longitud]';
      } else {
        // No cabe más, parar
        break;
      }
    }

    // ⚠️ LA MARCA ES LO QUE HACE POSIBLE LA SEGUNDA FRASE. Sin ella, un
    // documento traído por su nombre llega al modelo indistinguible de uno que
    // la búsqueda consideró relevante, y el modelo no puede decir «esto está en
    // tu documentación pero no responde a lo que preguntas» — que es justo lo
    // que el chat no sabía decir el día que afirmó no tener acceso.
    const cabecera = doc.porNombre
      ? `[Documento: ${doc.documentName} — INCLUIDO PORQUE EL USUARIO LO NOMBRÓ]`
      : `[Documento: ${doc.documentName}]`;

    // Un documento nombrado del que no se pudo recuperar contenido NO se calla:
    // que exista y que se pueda leer son dos cosas distintas, y decir la primera
    // sin la segunda es lo que hay que poder hacer.
    const cuerpo = docContent.trim().length > 0
      ? docContent
      : '(este documento existe en la documentación, pero no se ha podido recuperar su contenido)';

    sections.push(`${cabecera}\n${cuerpo}`);
    totalChars += cuerpo.length;
  }

  return sections.join('\n\n---\n\n');
}
