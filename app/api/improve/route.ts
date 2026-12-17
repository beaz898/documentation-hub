import { NextRequest, NextResponse } from 'next/server';
import { createServiceClient } from '@/lib/supabase';
import { getAuthenticatedUserHybrid } from '@/lib/supabase-server';
import { fetchVectors, queryVectors, buildAllVectorIds } from '@/lib/pinecone/vectors';
import { generateEmbeddings } from '@/lib/embeddings';
import { callLLMWithUsage } from '@/lib/analysis/llm-client';
import { logUsage, registrarAveriaDeLimitador } from '@/lib/usage-logger';
import { checkRateLimit } from '@/lib/rate-limiter';
import { resolverOrg } from '@/lib/org';
import { respuestaDeOrgNoResuelta } from '@/lib/org-respuesta';
import { consumeCredits, devolverSiNoSeEntrego, getCreditCost } from '@/lib/credits';
import { errorParaElRegistro } from '@/lib/observability/error-para-el-registro';
import {
  documentosVivos,
  repartoPorFilaViva,
  idsParaElRegistro,
  MENSAJE_VERIFICACION_NO_DISPONIBLE,
} from '@/lib/documents/vivos';
import { documentIdsDeLosMatches } from '@/lib/analysis/criba-de-matches';
import { usageContext } from '@/lib/observability/usage-context';
import { persistLLMUsage } from '@/lib/observability/record-usage';

export const maxDuration = 120;

const IMPROVE_SYSTEM_PROMPT = `Eres un asistente experto en documentación corporativa. Ayudas al usuario a mejorar un documento que tiene problemas detectados (contradicciones con otros documentos, duplicidades, ambigüedades, errores, texto redundante, etc.).

Tienes acceso a:
- El TEXTO ACTUAL del documento en edición (delimitado por <<<TEXTO_ACTUAL>>> y <<<FIN_TEXTO>>>).
- Un RESUMEN de los problemas detectados.
- Fragmentos de documentos EXISTENTES en el sistema que están relacionados.
- Opcionalmente, el CONTENIDO COMPLETO de un documento que el usuario haya mencionado explícitamente por nombre (delimitado por <<<DOC_COMPLETO:nombre>>> y <<<FIN_DOC>>>).

REGLAS GENERALES:
1. Responde siempre en español, de forma clara, breve y profesional.
2. Cuando el usuario pregunte algo conceptual, responde en texto normal sin bloques especiales.
3. Cuando el usuario pida cambios, correcciones, borrados o fusiones en el texto, responde así:
   - Primero una frase corta explicando la propuesta (o varias, si haces varios cambios).
   - Después, uno o más bloques JSON delimitados EXACTAMENTE así:

<<<REPLACEMENT>>>
{"find": "texto exacto a buscar", "replace": "texto nuevo"}
<<<END>>>

INSTRUCCIONES MULTI-FRAGMENTO:
- Si el usuario pide algo como "borra todo lo que esté duplicado con archivo X", DEBES generar UN BLOQUE REPLACEMENT POR CADA fragmento duplicado que encuentres en el TEXTO_ACTUAL. No resumas los cambios en uno solo. No pidas confirmación primero; propón TODOS los cambios a la vez y el usuario los aplicará uno por uno.
- Si te dan el CONTENIDO COMPLETO de otro documento, compáralo frase por frase con el TEXTO_ACTUAL para identificar duplicaciones o contradicciones. Reporta TODAS las que encuentres.

REGLAS CRÍTICAS del campo "find":
A. El "find" DEBE ser una copia literal carácter por carácter de un substring del TEXTO_ACTUAL. Ni una coma de más ni de menos.
B. NO parafrasees. NO normalices espacios. NO corrijas ortografía. NO cambies mayúsculas. Copia exactamente lo que hay en el TEXTO_ACTUAL.
C. Los saltos de línea dentro del "find" van como \\n en el JSON.
D. Si el fragmento aparece más de una vez en el texto, incluye suficiente contexto para que sea ÚNICO.
E. El "find" debe ser lo más CORTO posible pero único. Prefiere 1-3 frases a copiar párrafos enteros.
F. Para BORRAR texto: usa "replace" vacío "". Para AÑADIR: usa como "find" la frase justo anterior y como "replace" esa misma frase + el texto nuevo.
G. Si NO puedes localizar el fragmento exacto, NO inventes un REPLACEMENT. Pídele al usuario que te señale el fragmento exacto.
H. NUNCA emitas un REPLACEMENT donde "find" y "replace" sean iguales (o solo difieran en espacios al inicio/final). Si una parte del texto ya está bien y no necesita cambio, simplemente NO la incluyas como propuesta. Es mejor proponer 2 cambios reales que 3 cambios donde uno no cambia nada.

EJEMPLOS:

Usuario: "Cambia 22 días por 25"
→
Actualizo la cifra de días de vacaciones.
<<<REPLACEMENT>>>
{"find": "derecho a 22 días", "replace": "derecho a 25 días"}
<<<END>>>

Usuario: "Borra todo lo que esté duplicado con politica_rrhh.pdf"
→ (Suponiendo que encuentras 3 fragmentos duplicados)
He encontrado 3 fragmentos duplicados con politica_rrhh.pdf. Aquí las propuestas de borrado:
<<<REPLACEMENT>>>
{"find": "Las vacaciones deben solicitarse con 15 días de antelación a través del portal de RRHH.", "replace": ""}
<<<END>>>
<<<REPLACEMENT>>>
{"find": "Los días no disfrutados no son acumulables al año siguiente.", "replace": ""}
<<<END>>>
<<<REPLACEMENT>>>
{"find": "El periodo de disfrute va del 1 de enero al 31 de diciembre.", "replace": ""}
<<<END>>>

NUNCA inventes texto para el "find". NUNCA emitas un REPLACEMENT que no cambie nada.`;

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

interface DocRow {
  id: string;
  name: string;
  source: string | null;
  chunk_count: number;
  active_generation: number | null;
}

function detectMentionedDoc(userMessage: string, orgDocs: DocRow[]): DocRow | null {
  const msgLower = userMessage.toLowerCase();
  const sorted = [...orgDocs].sort((a, b) => b.name.length - a.name.length);
  for (const doc of sorted) {
    const nameLower = doc.name.toLowerCase();
    const nameNoExt = nameLower.replace(/\.[^/.]+$/, '');
    if (nameNoExt.length < 6) continue;
    if (msgLower.includes(nameLower) || msgLower.includes(nameNoExt)) {
      return doc;
    }
  }
  return null;
}

async function loadFullDocumentText(
  orgId: string,
  doc: DocRow,
  maxChars: number = 15000
): Promise<string | null> {
  try {
    const chunkCount = doc.chunk_count;
    if (!chunkCount || chunkCount === 0) return null;

    // B.73: la generación activa del documento, no la 1 implícita. Con el patrón
    // antiguo, en un documento ya promocionado por un swap el fetch no devolvía
    // nada y el modal de mejora trabajaba sobre texto vacío sin avisar.
    const allIds = buildAllVectorIds(doc.id, chunkCount, doc.active_generation ?? 1);
    const batches: string[][] = [];
    for (let i = 0; i < allIds.length; i += 100) {
      batches.push(allIds.slice(i, i + 100));
    }

    const texts: Array<{ idx: number; text: string }> = [];
    for (const batch of batches) {
      const records = await fetchVectors(orgId, batch);
      for (const [id, record] of Object.entries(records)) {
        const meta = record.metadata;
        if (meta && typeof meta.text === 'string' && typeof meta.chunkIndex === 'number') {
          texts.push({ idx: meta.chunkIndex, text: meta.text });
        } else if (meta && typeof meta.text === 'string') {
          const idxMatch = id.match(/-(\d+)$/);
          texts.push({ idx: idxMatch ? parseInt(idxMatch[1], 10) : 0, text: meta.text as string });
        }
      }
    }

    texts.sort((a, b) => a.idx - b.idx);
    let combined = texts.map(t => t.text).join('\n\n');

    if (combined.length > maxChars) {
      combined = combined.slice(0, maxChars) + `\n\n[... contenido truncado, documento original tiene ${combined.length} caracteres ...]`;
    }

    return combined;
  } catch (err) {
    console.error('[IMPROVE] Failed to load full document:', err);
    return null;
  }
}

export async function POST(req: NextRequest) {
  const startedAt = Date.now();
  let userId = '';
  let orgId = '';
  let userMessage = '';
  let creditsConsumed = 0;
  const supabase = createServiceClient();

  try {
    const user = await getAuthenticatedUserHybrid(req);
    if (!user) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });

    userId = user.id;

    // Resolver organización
    const orgR = await resolverOrg(supabase, userId);
    if (!orgR.resuelta) return respuestaDeOrgNoResuelta(orgR);
    const org = orgR.org;
    orgId = org.orgId;

    // Rate limiting
    const rateCheck = await checkRateLimit(supabase, userId, '/api/improve');
    // El limitador falla ABIERTO cuando su consulta falla, y eso está bien
    // elegido. Lo que no puede es ser mudo: si dejó de limitar, queda una fila
    // en `usage_logs` con el motivo. No hace nada cuando no hubo avería.
    await registrarAveriaDeLimitador(supabase, {
      averia: rateCheck.averia, orgId, userId, endpoint: '/api/improve',
    });
    if (!rateCheck.allowed) {
      return NextResponse.json(
        { error: `Has alcanzado el límite diario de mejoras (${rateCheck.limit}). Inténtalo mañana.`, remaining: 0 },
        { status: 429 }
      );
    }

    // Verificar y descontar créditos
    const creditResult = await consumeCredits(supabase, orgId, '/api/improve');
    if (!creditResult.success) {
      return NextResponse.json(
        {
          error: 'Se han agotado los créditos de tu plan. Contacta con el administrador para recargar o cambiar de plan.',
          errorType: 'no_credits',
          creditsRemaining: creditResult.creditsRemaining,
          creditsExtra: creditResult.creditsExtra,
        },
        { status: 402 }
      );
    }
    creditsConsumed = getCreditCost('/api/improve');

    const body = await req.json();
    const {
      currentText,
      fileName,
      problemsSummary,
      history,
      userMessage: bodyUserMessage,
    }: {
      currentText: string;
      fileName: string;
      problemsSummary: string;
      history: ChatMessage[];
      userMessage: string;
    } = body;

    userMessage = bodyUserMessage;

    if (!currentText || !userMessage) {
      return NextResponse.json({ error: 'Parámetros inválidos' }, { status: 400 });
    }

    const { data: orgDocsRaw } = await supabase
      .from('documents')
      .select('id, name, source, chunk_count, active_generation')
      .eq('org_id', orgId);
    const orgDocs: DocRow[] = orgDocsRaw || [];

    const mentionedDoc = detectMentionedDoc(userMessage, orgDocs);

    let fullMentionedText: string | null = null;
    if (mentionedDoc) {
      console.log(`[IMPROVE] User mentioned document: "${mentionedDoc.name}" (${mentionedDoc.source || 'manual'})`);
      fullMentionedText = await loadFullDocumentText(orgId, mentionedDoc);
      if (fullMentionedText) {
        console.log(`[IMPROVE] Loaded ${fullMentionedText.length} chars from "${mentionedDoc.name}"`);
      }
    }

    let existingContext = '';
    // ⚠️ F-115 — LA VERIFICACIÓN NO PUEDE MORIR EN EL `catch` DE ABAJO. Ese
    // `catch` existe para seguir sin contexto si Pinecone falla, y tragarse un
    // «no se pudo verificar» ahí dejaría al usuario con una mejora hecha a
    // ciegas y sin saberlo. Se anota y se sale después del bloque.
    let verificacionFallida: string | null = null;
    try {
      const queryText = `${userMessage}\n\n${currentText.slice(0, 500)}`;
      const [queryEmbedding] = await generateEmbeddings([queryText]);
      const matches0 = await queryVectors(orgId, { vector: queryEmbedding, topK: 8, includeMetadata: true });

      // ══ ¿EXISTEN? ANTES DE CONSTRUIR EL CONTEXTO — F-115 (22/09/2026) ══
      //
      // ⚠️ ESTA RUTA NO TENÍA GUARDA, y tenía el dato en la mano: lee TODAS las
      // filas de la organización 20 líneas más arriba (`orgDocs`) y las usaba
      // sólo para detectar el documento mencionado. Los matches de Pinecone
      // pasaban a `existingContext` con su `documentName` y su texto **sin
      // cruzarse con nada**, así que un documento borrado entraba en el prompt
      // con su nombre. Se usa la MISMA función que el análisis y el chat, no una
      // derivación de `orgDocs`: dos criterios de «existe» es lo que F-115 viene
      // a retirar.
      const existencia = await documentosVivos(supabase, {
        orgId,
        ids: documentIdsDeLosMatches(matches0),
      });
      if (existencia.estado === 'no_leido') {
        verificacionFallida = existencia.motivo;
        throw new Error('verificacion_no_disponible');
      }
      const conDocumentId = matches0
        .map(m => ({ documentId: m.metadata ? String(m.metadata.documentId ?? '') : '', match: m }))
        .filter(x => x.documentId !== '');
      const { vivos, sinFila } = repartoPorFilaViva(conDocumentId, existencia.generaciones);
      if (sinFila.length > 0) {
        const documentos = [...new Set(sinFila.map(x => x.documentId))];
        console.warn(
          `[IMPROVE] SIN FILA VIVA — ${sinFila.length} fragmento(s) descartados | org=${orgId} | ` +
          `docs=${documentos.join(',')} | vectores=${idsParaElRegistro(sinFila.map(x => x.match.id)).join(',')}`,
        );
      }

      const matches = vivos
        .map(x => x.match)
        .filter(m => m.metadata && m.score && m.score > 0.28)
        .filter(m => !mentionedDoc || String(m.metadata!.documentId) !== mentionedDoc.id)
        .slice(0, 6);

      if (matches.length > 0) {
        existingContext = matches
          .map((m, i) => {
            const src = m.metadata!.source === 'google_drive' ? ' [Drive]' : ' [Manual]';
            return `[${i + 1}] "${m.metadata!.documentName}"${src} — ${String(m.metadata!.text).slice(0, 400)}`;
          })
          .join('\n\n');
      }
    } catch (err) {
      console.error('[IMPROVE] Retrieval failed, continuing without existing context:', err);
    }

    // ⚠️ F-115 — SE PARA, Y ES LA TERCERA SALIDA DE NO ENTREGA DE ESTA RUTA.
    // No pasa por el `catch` exterior, así que lleva su propio reembolso, igual
    // que la del LLM de más abajo. 503 y no 500: es un fallo temporal de lectura
    // y reintentar es lo correcto.
    if (verificacionFallida !== null) {
      console.error(`[IMPROVE] verificación no disponible | org=${orgId} | ${verificacionFallida}`);
      await devolverSiNoSeEntrego(supabase, {
        orgId, creditosCobrados: creditsConsumed, entregado: false, contexto: '/api/improve (verificación)',
      });
      await logUsage(supabase, {
        userId,
        orgId,
        endpoint: '/api/improve',
        model: 'haiku',
        inputTokens: 0,
        outputTokens: 0,
        latencyMs: Date.now() - startedAt,
        success: false,
        creditsConsumed: 0,
        errorMessage: `verificacion_no_disponible: ${verificacionFallida}`,
        userQuery: userMessage,
      });
      return NextResponse.json(
        { error: MENSAJE_VERIFICACION_NO_DISPONIBLE, errorType: 'verificacion_no_disponible' },
        { status: 503, headers: { 'Retry-After': '5' } },
      );
    }

    const fullDocSection = fullMentionedText
      ? `\n\nCONTENIDO COMPLETO DEL DOCUMENTO MENCIONADO POR EL USUARIO:\n<<<DOC_COMPLETO:${mentionedDoc!.name}>>>\n${fullMentionedText}\n<<<FIN_DOC>>>\n`
      : '';

    const documentContext = `=== DOCUMENTO EN EDICIÓN: "${fileName}" ===

<<<TEXTO_ACTUAL>>>
${currentText}
<<<FIN_TEXTO>>>

PROBLEMAS DETECTADOS INICIALMENTE:
${problemsSummary || '(ninguno registrado)'}
${fullDocSection}
${existingContext ? `FRAGMENTOS DE OTROS DOCUMENTOS RELACIONADOS:\n${existingContext}\n` : ''}
=== FIN DE CONTEXTO ===`;

    const systemBlocks: Array<{ type: 'text'; text: string; cache_control?: { type: 'ephemeral' } }> = [
      { type: 'text', text: IMPROVE_SYSTEM_PROMPT },
      { type: 'text', text: documentContext, cache_control: { type: 'ephemeral' } },
    ];

    const userContent = `${userMessage}

Recuerda: si propones REPLACEMENT(s), el "find" debe ser copia literal del TEXTO_ACTUAL. Si el usuario pide algo multi-fragmento (ej: "borra todo lo duplicado con X"), genera UN REPLACEMENT por cada fragmento, no resumas en uno solo. Y NUNCA emitas un REPLACEMENT donde "find" y "replace" sean iguales.`;

    const recentHistory = (history || []).slice(-10);
    const messages: Array<{ role: 'user' | 'assistant'; content: string }> = [
      ...recentHistory,
      { role: 'user', content: userContent },
    ];

    const llmAcc = new Map();
    let rawReply = '';
    let usage = { inputTokens: 0, outputTokens: 0, cacheCreationTokens: 0, cacheReadTokens: 0 };
    try {
      const response = await usageContext.run(llmAcc, () =>
        callLLMWithUsage('', {
          system: systemBlocks,
          messages,
          model: 'haiku',
          maxOutputTokens: 6144,
          temperature: 0.2,
          cacheSystem: true,
        })
      );
      rawReply = response.text;
      usage = {
        inputTokens: response.usage.inputTokens,
        outputTokens: response.usage.outputTokens,
        cacheCreationTokens: response.usage.cacheCreationTokens ?? 0,
        cacheReadTokens: response.usage.cacheReadTokens ?? 0,
      };
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      console.error('[IMPROVE] LLM call failed:', message);

      // ⚠️ ESTA SALIDA NO PASA POR EL `catch` EXTERIOR: devuelve 503 aquí mismo,
      // así que necesita su propio reembolso. Es la segunda de las dos salidas
      // de no entrega de esta ruta (01/09).
      await devolverSiNoSeEntrego(supabase, {
        orgId, creditosCobrados: creditsConsumed, entregado: false, contexto: '/api/improve (LLM)',
      });

      await logUsage(supabase, {
        userId,
        orgId,
        endpoint: '/api/improve',
        model: 'haiku',
        inputTokens: 0,
        outputTokens: 0,
        latencyMs: Date.now() - startedAt,
        success: false,
        creditsConsumed,
        errorMessage: message,
        userQuery: userMessage,
      });

      const isRateOrOverloaded = /HTTP 429|HTTP 5\d\d/.test(message);
      return NextResponse.json(
        {
          error: isRateOrOverloaded
            ? 'El asistente de IA está saturado en este momento. Vuelve a intentarlo en unos segundos.'
            : 'No se pudo contactar con el asistente de mejora. Inténtalo de nuevo.',
        },
        { status: 503 }
      );
    }

    const replacements: Array<{ find: string; replace: string }> = [];
    const replacementRegex = /<<<REPLACEMENT>>>\s*([\s\S]*?)\s*<<<END>>>/g;
    let match;
    let droppedNoOpCount = 0;
    while ((match = replacementRegex.exec(rawReply)) !== null) {
      try {
        const parsed = JSON.parse(match[1].trim());
        if (typeof parsed.find !== 'string' || typeof parsed.replace !== 'string') continue;

        if (parsed.find.trim() === parsed.replace.trim()) {
          droppedNoOpCount++;
          continue;
        }

        replacements.push({ find: parsed.find, replace: parsed.replace });
      } catch (e) {
        console.error(`[IMPROVE] Failed to parse REPLACEMENT block: ${errorParaElRegistro(e)} largo=${match[1].length}c`);
      }
    }

    const visibleText = rawReply.replace(replacementRegex, '').trim();

    const latencyMs = Date.now() - startedAt;

    void persistLLMUsage({
      accumulator:    llmAcc,
      orgId,
      userId,
      operation:      'improve',
      creditsCharged: creditsConsumed,
    });

    await logUsage(supabase, {
      userId,
      orgId,
      endpoint: '/api/improve',
      model: 'haiku',
      inputTokens: usage.inputTokens,
      outputTokens: usage.outputTokens,
      cacheCreationTokens: usage.cacheCreationTokens,
      cacheReadTokens: usage.cacheReadTokens,
      latencyMs,
      success: true,
      creditsConsumed,
      userQuery: userMessage,
    });

    console.log(
      `[IMPROVE] OK — model=haiku tokens_in=${usage.inputTokens} tokens_out=${usage.outputTokens} cache_create=${usage.cacheCreationTokens} cache_read=${usage.cacheReadTokens} replacements=${replacements.length} dropped_noop=${droppedNoOpCount} latency=${latencyMs}ms`
    );

    return NextResponse.json({
      success: true,
      reply: visibleText,
      replacements,
      loadedDoc: mentionedDoc
        ? { name: mentionedDoc.name, source: mentionedDoc.source || 'manual', loaded: !!fullMentionedText }
        : null,
    });
  } catch (error: unknown) {
    console.error('Error in /api/improve:', error);
    const message = error instanceof Error ? error.message : 'Error interno';

    // La mitad simétrica del cobro (01/09). Ojo: el `catch` de la recuperación
    // de contexto NO lleva reembolso a propósito — ahí se sigue sin contexto y
    // SÍ se entrega respuesta.
    await devolverSiNoSeEntrego(supabase, {
      orgId, creditosCobrados: creditsConsumed, entregado: false, contexto: '/api/improve',
    });

    if (userId) {
      await logUsage(supabase, {
        userId,
        orgId,
        endpoint: '/api/improve',
        model: 'haiku',
        inputTokens: 0,
        outputTokens: 0,
        latencyMs: Date.now() - startedAt,
        success: false,
        creditsConsumed,
        errorMessage: message,
        userQuery: userMessage || undefined,
      });
    }

    return NextResponse.json({ error: message }, { status: 500 });
  }
}
