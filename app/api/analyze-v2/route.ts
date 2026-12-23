import { NextRequest, NextResponse } from 'next/server';
import { createServiceClient } from '@/lib/supabase';
import { getAuthenticatedUserHybrid } from '@/lib/supabase-server';
import { chunkText, extractSegments, joinSegments, chunkSegments, stripSegmentationMarkers } from '@/lib/chunking';
import type { ExtractedSegment } from '@/lib/chunking';
import { runAnalysisPipeline } from '@/lib/analysis/pipeline';
import { logUsage, registrarAveriaDeLimitador } from '@/lib/usage-logger';
import { checkRateLimit } from '@/lib/rate-limiter';
import { resolverOrg } from '@/lib/org';
import { respuestaDeOrgNoResuelta } from '@/lib/org-respuesta';
import { consumeCredits, devolverSiNoSeEntrego, getCreditCost, refundCredits } from '@/lib/credits';
import { reembolsoDelAnalisis } from '@/lib/reembolso-por-etapa';
import type { UsageAccumulator } from '@/lib/observability/usage-context';
import { checkUploadLock } from '@/lib/upload-lock';
import { saveAnalysisResult } from '@/lib/persist-analysis';
import { escribirLasParejas, huellaDelTexto, type ParejaPreparada } from '@/lib/analysis/comparaciones-de-parejas';
import { leerDescartesConCitas, leerTextosActuales, lineaDelReconocimiento, marcarSinTumbar } from '@/lib/analysis/marcar-descartes-del-rapido';
import { leerCandidatosDelCorpus, leerMemoria, leerMemoriaPorHuella, recordarSinTumbar, type Contradiccion } from '@/lib/analysis/memoria-de-hallazgos';
import { juntarLoTraido, nadaTraido, type LoTraido } from '@/lib/analysis/lo-ya-comparado';
import { interruptorDelArbitro, llamarAlModelo } from '@/lib/analysis/preguntar-al-arbitro';
import { descartadasParaElArbitro, leerTextosOLanzar } from '@/lib/analysis/descartes-para-el-arbitro';
import { agruparSinTumbar } from '@/lib/analysis/grupos-de-hallazgos';
import { conLoRecordado, lineaDeLoRecordado } from '@/lib/analysis/resumen-con-lo-recordado';
import { mergeCounters, type PipelineCounters } from '@/lib/analysis/counters';
import { caminoDelAnalisis, MENSAJE_DE_OTRA_VERSION, problemasDelAnalisis, puertaDeLaCola } from '@/lib/analysis/puerta-de-la-cola';
import { FRASE_DEL_TEXTO_CAMBIADO } from '@/lib/analysis/frase-de-la-cola';
import { elTextoHaCambiado, esSeguirComparando, filaDeTextoCambiado, mensajeDeLaSubida } from '@/lib/analysis/seguir-comparando';
import { usageContext } from '@/lib/observability/usage-context';
import { persistLLMUsage } from '@/lib/observability/record-usage';
import { generateContentHash } from '@/lib/analysis/hash-check';
import { getStagedForDocument } from '@/lib/document-staged';
import { swapDocumentVectors } from '@/lib/document-swap';
import { haLlegadoOtraVersion } from '@/lib/documents/version-analizada';
import { checkAndAcquireAnalysisLock, releaseAnalysisLock, analysisLockMessage } from '@/lib/analysis-lock';
import { getDocumentChunks, getActiveGeneration, toStoredChunks } from '@/lib/read-chunks';
import type { StoredChunk } from '@/lib/read-chunks';
import { documentoPropietario as documentoPropietarioVerificado } from '@/lib/analysis/propietario';
import { resolverDocumentoDeLosDescartes, sujetosDelAnalisis, unicoExcluido } from '@/lib/analysis/sujetos';
import { estructuraDeLaBandeja, puedeUsarLaEstructura } from '@/lib/analysis/estructura-del-modal';
import { trozosParaElRapido } from '@/lib/analysis/trozos-del-editor';
import { leerSegmentosEnEspera, trozosDelRevisado } from '@/lib/analysis/trozos-del-revisado';
import { resolverOrigenDelFichero } from '@/lib/subida/referencia';
import { secretoDeFirma } from '@/lib/analysis/secreto';
import { pickSampledTexts } from '@/lib/analysis/muestras';
import { horaLimiteDelJuez } from '@/lib/analysis/continuacion-del-juez';
import { errorParaElRegistro } from '@/lib/observability/error-para-el-registro';

// Un job en 'pending'/'processing' mas viejo que esto se considera muerto: el
// worker cayo sin marcarlo 'failed' y bloqueaba el 409 de toda la organizacion
// (B.51; ocurrio en produccion el 13/07/2026 al quedarse Railway sin saldo).
// 20 min con margen: el analisis exhaustivo mas largo registrado tardo 6,1 min.
// Hoy no puede haber 'pending' viejos legitimos: el propio 409 impide encolar
// detras de un analisis vivo, asi que un 'pending' de 20 min significa que el
// worker no lo recogio.
// FASE D: al construir la cola (D8), ELIMINAR el umbral de 'pending' y
// sustituirlo por semantica de cola (encolar varios pending sera lo normal),
// y cambiar este umbral grueso por el heartbeat que el worker toque por etapa.
const STALE_JOB_THRESHOLD_MS = 20 * 60 * 1000;

export const maxDuration = 120;

/**
 * Analyze v2 — pipeline de 4 etapas con LLM-as-judge.
 * Body: { storagePath?, fileName, text?, exhaustive?, excludeFingerprints?, seguirComparando?, huellaDelAnalizado? }
 *
 * Modo rápido: ejecuta el pipeline síncrono y devuelve el resultado.
 * Modo exhaustivo: crea un job en analysis_jobs y devuelve el jobId.
 *   El worker de Railway procesa el job en segundo plano.
 */
export async function POST(req: NextRequest) {
  const startedAt = Date.now();
  let userId = '';
  let orgId = '';
  let creditsConsumed = 0;
  let lockAcquired = false;
  // ⚠️ B.205 — EL REEMBOLSO POR ETAPA (decisión del director, 17/09/2026): si
  // no se gastó nada se devuelve todo; si se gastó algo, nada. Lo decide
  // `reembolsoDelAnalisis` (lib/reembolso-por-etapa.ts) con estas cuatro piezas,
  // y el `finally` sólo ejecuta lo que ella diga:
  //   · `cobroPendiente` — lo cobrado que aún no se ha devuelto por otro
  //     camino. Los incompletos de F-71 lo ponen a 0 al devolver íntegro.
  //   · `trabajoEncolado` — el job exhaustivo existe: su dinero es del worker.
  //   · `analisisIniciado` — el rápido entró en el pipeline.
  //   · `llmAcc` — si se llamó al modelo. Declarado AQUÍ y no junto al pipeline:
  //     dentro del `try` no llegaba al `finally`, que es donde hace falta.
  let cobroPendiente = 0;
  let trabajoEncolado = false;
  let analisisIniciado = false;
  let terminoEnExcepcion = false;
  const llmAcc: UsageAccumulator = new Map();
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

    // Verificar bloqueo de subidas
    const lockCheck = await checkUploadLock(supabase, orgId, userId);
    if (lockCheck.locked) {
      return NextResponse.json(
        { error: `La subida de documentos está bloqueada por ${lockCheck.lockedByEmail || 'otro usuario'}. Espera a que termine.`, errorType: 'upload_locked' },
        { status: 423 }
      );
    }
    
    const body = await req.json();
    const { ref, storagePath: rutaDelCuerpo, fileName: fileNameDelCuerpo, text: directText, exhaustive, excludeFingerprints: rawExcludeFps, batchDocumentIds: rawBatchDocumentIds } = body;
    // 4c-1 (23/12/2026): «Seguir comparando», la tanda siguiente de la cola (`seguir-comparando.ts`).
    const sigue = esSeguirComparando(body);

    // ⚠️ B.204 — el fichero es OPCIONAL aquí (existe la rama de `text` directo),
    // así que la guarda solo corre cuando viene ALGUNA de las dos formas de
    // nombrarlo: una guarda que rechazara su ausencia mataría la otra rama, que
    // es legítima. Si viene, se resuelve antes de llegar a las dos descargas de
    // más abajo, que hoy citan el contenido en los hallazgos que devuelven.
    // Commit 2: lectura dual. La `ref` manda si viene; si no, el camino viejo
    // con la guarda de pertenencia del commit 1, que se retira en el 4.
    const vieneFichero =
      (ref !== undefined && ref !== null) ||
      (rutaDelCuerpo !== undefined && rutaDelCuerpo !== null);

    let storagePath: string | null = null;
    let fileName = fileNameDelCuerpo;

    if (vieneFichero) {
      const origen = resolverOrigenDelFichero(
        { ref }, { userId, orgId },
        'analyze-v2', secretoDeFirma,
      );
      if (!origen.ok) {
        const mensaje = mensajeDeLaSubida({ sigue, motivo: origen.motivo, mensaje: origen.mensaje });
        return NextResponse.json({ error: mensaje, errorType: `ref_${origen.motivo}` }, { status: 403 });
      }
      storagePath = origen.ruta;
      // Por la ref el nombre lo puso el servidor. Por el camino viejo sigue
      // viniendo del cuerpo, que es lo que se acaba en el commit 4.
      fileName = origen.fileName;
    }

    // ════════════════════════════════════════════════════════════════════
    // LOS TRES SUJETOS (F-100 P2, B.163). Hasta el 03/09/2026 esto era UN
    // `documentId` que contestaba a las tres preguntas a la vez. Coincidían
    // siempre… menos en el reanálisis desde el chat, donde el valor es EL
    // HOMÓNIMO: respuesta correcta a «¿contra quién no compararme?» y falsa a
    // «¿de quién es este análisis?».
    //
    // El cliente manda DOS REFERENCIAS y el servidor deriva los tres sujetos —
    // la lista de excluidos NO viaja desde el cliente, que es la cláusula de
    // ORIGEN de F-97.
    // ════════════════════════════════════════════════════════════════════
    const sujetos = sujetosDelAnalisis({
      documentoEnRevision: body.documentoEnRevision,
      documentoAReemplazar: body.documentoAReemplazar,
      documentoPropietario: body.documentoPropietario,
      documentoConEstructura: body.documentoConEstructura,
    });

    // ⚠️ B.198 — LA REFERENCIA PEDIDA SE COMPRUEBA ANTES DE ESCRIBIRLA, con el
    // mismo criterio que `analyze-style` (`propietario.ts`): aceptar una
    // referencia es legítimo (F-95 P1), escribirla sin verificarla no. La
    // bandeja se queda con el análisis MÁS RECIENTE de cada `document_id`, así
    // que una fila con propietario fabricado TAPA el análisis real de otro.
    //
    // ⚠️ SOLO SE COMPRUEBA LA PEDIDA. Cuando el propietario viene de
    // `documentoEnRevision`, la ruta ya lo trata como suyo en todas sus
    // escrituras (siempre con `.eq('org_id', orgId)`), y meterlo aquí añadiría
    // una consulta que, al fallar CERRADA, dejaría de persistir análisis que hoy
    // se persisten. El arreglo no puede empeorar el camino que ya funciona.
    //
    // FALLA CERRADA (F-95 P3): si la consulta no contesta, el análisis se guarda
    // sin propietario. Entre degradar y corromper la atribución de otro, degrada.
    let propietarioComprobado = sujetos.documentoPropietario;
    if (sujetos.documentoEnRevision === null && propietarioComprobado !== null) {
      const { data: doc, error: docError } = await supabase
        .from('documents')
        .select('id')
        .eq('id', propietarioComprobado)
        .eq('org_id', orgId)
        .maybeSingle();
      if (docError) {
        console.warn(`[analyze-v2] no se pudo comprobar el propietario | doc=${propietarioComprobado} | ${docError.message}`);
      }
      propietarioComprobado = documentoPropietarioVerificado({
        idPedido: propietarioComprobado,
        perteneceALaOrg: !docError && doc !== null,
      });
    }

    /** ¿DE QUIÉN ES EL RESULTADO? Solo lo posee un documento que ya existe. */
    const documentoPropietario = propietarioComprobado;
    /** ¿QUÉ DOCUMENTO REVISO? Gobierna su staged, el veto del exhaustivo, su
     *  generación, sus chunks, su hash y el swap. Vacío = no toco a nadie. */
    const documentoEnRevision = sujetos.documentoEnRevision;
    /** B.177: de qué documento se pueden reusar los chunks tipados. SOLO eso:
     *  no sella el hash, no promociona versión, no excluye a nadie. */
    const documentoConEstructura = sujetos.documentoConEstructura;
    /** 07/12/2026: de qué documento son los descartes guardados que se aplican. SÓLO el marcado (`sujetos.ts`). */
    const descartesDe = resolverDocumentoDeLosDescartes({
      enRevision: documentoEnRevision, pedido: body.documentoDeLosDescartes, propietarioComprobado: documentoPropietario,
    });
    if (descartesDe.pedidoRechazado) console.warn('[analyze-v2] documentoDeLosDescartes no es el propietario comprobado: sin marcar por descartes guardados');

    // Auto-exclusión derivada del endpoint (no del caller): un documento que YA
    // existe en el corpus NUNCA se compara consigo mismo.
    // La garantía vive aquí, no en el frontend, para que todo llamador la herede:
    // la bandeja, la cola de Fase D, y el reemplazo manual de D5 ("el análisis de
    // una versión nueva excluye los vectores de su propia versión anterior").
    // En la subida no hay a quién excluir (el doc aún no está indexado) → undefined.
    // ⚠️ CORTE DECLARADO: `documentosExcluidos` es una lista y el pipeline recibe
    // UNO. Se puede hoy porque nunca hay más de uno —las dos referencias son
    // excluyentes por construcción—, y `unicoExcluido` lo grita si deja de serlo.
    const excludeDocumentId = unicoExcluido(sujetos);

    // IDs de otros documentos de la misma tanda de la bandeja de revisión
    // (aún sin validar, pero ya indexados). Solo la bandeja los manda; si el
    // body no trae un array de strings, queda undefined = comportamiento
    // idéntico al de hoy (solo corpus validado).
    const batchDocumentIds: string[] | undefined =
      Array.isArray(rawBatchDocumentIds) && rawBatchDocumentIds.every((v: unknown): v is string => typeof v === 'string')
        ? (rawBatchDocumentIds as string[])
        : undefined;

    // Convertir array de huellas descartadas a Set (si viene del frontend)
    const excludeFingerprints = Array.isArray(rawExcludeFps)
      ? new Set<string>(rawExcludeFps)
      : new Set<string>();

    if (!fileName) {
      return NextResponse.json({ error: 'fileName requerido' }, { status: 400 });
    }

    // 4c-1: seguir es con el MISMO texto. Si no lo es, se dice aquí, antes del límite diario y del cobro.
    if (elTextoHaCambiado({ sigue, texto: directText, huella: body.huellaDelAnalizado })) {
      await logUsage(supabase, filaDeTextoCambiado({ userId, orgId, latencyMs: Date.now() - startedAt }));
      return NextResponse.json({ error: FRASE_DEL_TEXTO_CAMBIADO, errorType: 'texto_cambiado' }, { status: 409 });
    }

    // Rate limiting (límite separado para rápido y exhaustivo)
    const isExhaustive = exhaustive === true;

    // d-2b: ¿el documento tiene una versión nueva en vuelo (staged)? Se lee una
    // sola vez aquí (arriba, antes de cobrar créditos) y sirve para las dos ramas:
    // la exhaustiva la niega (más abajo) y la rápida disparará el swap (C.4d-2b).
    // Solo puede haber staged si el documento ya existe (hay documento en revisión).
    // ⚠️ Y ES `documentoEnRevision`, NO el excluido: con el excluido, un reanálisis
    // desde el chat leería el staged del HOMÓNIMO — vetaría el exhaustivo por una
    // versión en vuelo ajena y, abajo, promocionaría la versión de otro documento.
    const staged = documentoEnRevision
      ? await getStagedForDocument(supabase, documentoEnRevision, orgId)
      : null;

    // d-2b (F-8): con una versión staged pendiente, el exhaustivo queda vetado.
    // El exhaustivo se completa en el worker, que no sabe de swaps: dejaría el
    // staged atascado sin promoción. Mientras haya versión en vuelo, solo el
    // análisis rápido (que sí dispara el swap). Se veta ANTES de consumir
    // créditos para no cobrar por un análisis que rechazamos.
    if (isExhaustive && staged) {
      return NextResponse.json(
        {
          error:
            'Este documento tiene una versión nueva pendiente. El análisis exhaustivo no está disponible mientras haya una versión en vuelo; usa el análisis rápido.',
          errorType: 'staged_pending',
        },
        { status: 409 },
      );
    }

    // El análisis exhaustivo no está disponible en el plan free
    if (isExhaustive) {
      const { data: orgPlan } = await supabase
        .from('organizations')
        .select('plan')
        .eq('id', orgId)
        .single();
      if (orgPlan?.plan === 'free') {
        return NextResponse.json(
          { error: 'El análisis exhaustivo está disponible a partir del plan Starter.' },
          { status: 403 }
        );
      }
    }

    const rateCheck = await checkRateLimit(supabase, userId, '/api/analyze-v2', isExhaustive);
    // El limitador falla ABIERTO cuando su consulta falla, y eso está bien
    // elegido. Lo que no puede es ser mudo: si dejó de limitar, queda una fila
    // en `usage_logs` con el motivo. No hace nada cuando no hubo avería.
    await registrarAveriaDeLimitador(supabase, {
      averia: rateCheck.averia, orgId, userId, endpoint: '/api/analyze-v2',
    });
    if (!rateCheck.allowed) {
      const modeLabel = isExhaustive ? 'análisis exhaustivos' : 'análisis';
      return NextResponse.json(
        { error: `Has alcanzado el límite diario de ${modeLabel} (${rateCheck.limit}). Inténtalo mañana.`, remaining: 0 },
        { status: 429 }
      );
    }

    // Verificar y descontar créditos
    const creditResult = await consumeCredits(supabase, orgId, '/api/analyze-v2', isExhaustive);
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
    creditsConsumed = getCreditCost('/api/analyze-v2', isExhaustive);
    cobroPendiente = creditsConsumed;

    // Semaforo de concurrencia (F-13/F-14): un solo analisis activo por org. Se
    // adquiere aqui, cuando el analisis ya va a ocurrir (pasados los vetos baratos
    // y el cobro), y se libera en el finally. La auto-expiracion por timestamp es la
    // garantia real; el finally es cortesia de latencia. Reemplaza al viejo veto del
    // exhaustivo (que solo miraba analysis_jobs); este cubre rapido Y exhaustivo.
    const lockResult = await checkAndAcquireAnalysisLock(
      supabase,
      orgId,
      userId,
      isExhaustive ? 'exhaustive' : 'quick',
    );
    if (!lockResult.acquired) {
      return NextResponse.json(
        { error: analysisLockMessage(lockResult), errorType: 'analysis_in_progress' },
        { status: 409 },
      );
    }
    lockAcquired = true;

    // Obtener texto: desde storage o directo
    let text: string;
    let extractedSegments: ExtractedSegment[] | null = null;
    if (directText && typeof directText === 'string') {
      text = directText;

      // ⚠️ B.175 — LA ESTRUCTURA DEL ORIGINAL, CUANDO EL TEXTO NO HA CAMBIADO.
      //
      // El reanálisis del modal manda TEXTO, no fichero. Sin `extractSegments`
      // no hay celdas, y sin celdas `emparejarTablas` recibe cero grupos: el
      // diff no emite nada. Medido — el mismo documento, mismo modo exhaustivo:
      // 15 discrepancias por la subida, 4 por el modal, y las 4 del juez leyendo
      // texto aplanado. Lo grave no era el número: era que nadie lo declaraba.
      //
      // El modal SÍ manda la ruta, así que aquí se recupera la estructura.
      //
      // ⚠️ Y LA CONDICIÓN ES EL ARREGLO, NO UN ADORNO: solo si el texto a
      // analizar es EL MISMO que el del fichero. Si el usuario editó, los
      // segmentos describen el original y el texto la edición — el diff emitiría
      // diferencias sobre celdas QUE YA SE CORRIGIERON. Eso no es medio arreglo:
      // es un informe falso con sello de estructura.
      //
      // FALLA HACIA HOY: si el fichero no se puede leer, o el texto cambió, se
      // sigue en plano exactamente como antes. Nada de esto puede empeorar el
      // camino que ya existía.
      if (storagePath) {
        try {
          const { data: fileData } = await supabase.storage.from('documents').download(storagePath);
          if (fileData) {
            const segments = await extractSegments(Buffer.from(await fileData.arrayBuffer()), fileName);
            if (puedeUsarLaEstructura(text, joinSegments(segments))) {
              extractedSegments = segments;
              console.log(`[analyze-v2] estructura del original recuperada | "${fileName}" | ${segments.length} segmento(s)`);
            } else {
              console.log(`[analyze-v2] SIN ESTRUCTURA: el texto difiere del fichero | "${fileName}" — se analiza en plano`);
            }
          }
        } catch (err) {
          console.warn(`[analyze-v2] no se pudo recuperar la estructura del original | "${fileName}" |`, err);
        }
      }
    } else if (storagePath) {
      // El archivo puede no estar completamente escrito en Storage justo tras el upload;
      // reintentamos con espera creciente para evitar falsos "bad XRef" por lectura prematura.
      let extracted: string | null = null;
      let lastErr: unknown = null;
      for (let attempt = 0; attempt < 3; attempt++) {
        if (attempt > 0) await new Promise(r => setTimeout(r, attempt * 400));
        try {
          const { data: fileData, error: dlErr } = await supabase.storage.from('documents').download(storagePath);
          if (dlErr || !fileData) { lastErr = dlErr; continue; }
          const buffer = Buffer.from(await fileData.arrayBuffer());
          const segments = await extractSegments(buffer, fileName);
          extracted = joinSegments(segments);
          extractedSegments = segments;
          break;
        } catch (e) {
          lastErr = e;
        }
      }
      if (extracted === null) {
        const detail = lastErr instanceof Error ? lastErr.message : 'desconocido';
        console.error('[analyze-v2] extracción falló tras reintentos:', detail);
        return NextResponse.json({ error: 'No se pudo leer el archivo para analizarlo.' }, { status: 400 });
      }
      text = extracted;
    } else {
      return NextResponse.json({ error: 'storagePath o text requeridos' }, { status: 400 });
    }

    if (!text || text.trim().length < 50) {
      return NextResponse.json({ error: 'Texto insuficiente' }, { status: 400 });
    }

    // Chunking
    const chunks = chunkText(text, 'temp-id', fileName, orgId);

    // F-20 paso 4b: si el documento ya está indexado y tiene chunks
    // persistidos, esos son la fuente buena — vienen separados fila a fila
    // desde chunkSegments. El chunkText de arriba trabaja sobre full_text, que
    // se guardó sin el marcador de segmentación, así que reagrupa las filas de
    // tabla por longitud (~13 por chunk) y degrada la búsqueda. Cuando no hay
    // chunks (documento nuevo aún sin indexar, o indexado antes de F-20) se
    // sigue usando el troceado de chunkText: mismo comportamiento que antes.
    let storedChunkTexts: string[] | null = null;
    let storedChunks: StoredChunk[] | null = null;
    // 23/12/2026 (arquitecto, 19:26, punto 3): con una versión en espera, los trozos son de ESA versión, nunca de la activa
    // (`trozos-del-revisado.ts`). Sus dos contadores se guardan abajo; sin versión en espera no hay ninguno.
    let contadoresDeLosTrozos: PipelineCounters = {};
    if (documentoEnRevision) {
      const documentId = documentoEnRevision;
      const delRevisado = await trozosDelRevisado({
        conVersionEnEspera: staged !== null, texto: text, nombre: fileName, orgId,
        leerSegmentos: () => leerSegmentosEnEspera(supabase, orgId, documentId),
        leerDeLaActiva: async () => getDocumentChunks(supabase, {
          orgId, documentId, generation: await getActiveGeneration(supabase, { orgId, documentId }),
        }),
      });
      storedChunkTexts = delRevisado.consultas;
      storedChunks = delRevisado.trozos;
      contadoresDeLosTrozos = delRevisado.contadores;
      console.log(`[analyze-v2] trozos del revisado | doc=${documentId} | en_espera=${staged !== null} | n=${storedChunks?.length ?? 0} | del_texto_recibido=${contadoresDeLosTrozos['trozos.del_texto_recibido'] ?? 0}`);
    }

    // ⚠️ B.177 — EL RESCATE DE ESTRUCTURA PARA EL MODAL DE LA BANDEJA.
    //
    // El chat recupera la estructura del FICHERO (arriba, rama `storagePath`).
    // La bandeja no puede: `ingest:395` borra el fichero de Storage al terminar
    // y `documents` no guarda la ruta. Su estructura ya solo existe aquí, en
    // `document_chunks`, que es de donde la lee A3 desde siempre.
    //
    // ⚠️ CON LA MISMA GUARDA QUE EL CHAT, Y POR LA MISMA RAZÓN. El modal es un
    // EDITOR: si el usuario corrigió una celda, los chunks describen el original
    // y el texto la corrección, y el diff emitiría diferencias sobre celdas QUE
    // EL USUARIO YA ARREGLÓ. B.175 lo dice mejor: «un informe falso con sello de
    // estructura, que es peor que no emitir nada». Se reusa
    // `puedeUsarLaEstructura` —el mismo hash que todo lo demás— en vez de
    // inventar aquí una segunda definición de «el mismo texto».
    //
    // FALLA HACIA HOY: si la guarda dice que no, o no hay chunks, se sigue en
    // plano exactamente como antes. Un falso «no» cuesta lo que ya costaba; el
    // que no puede pasar es el falso «sí», y ése exige colisión de hash.
    // Lee la generación ACTIVA: con una versión en espera no se entra.
    if (!storedChunks && !staged && documentoConEstructura) {
      const activeGeneration = await getActiveGeneration(supabase, { orgId, documentId: documentoConEstructura });
      // 07/12/2026 (deuda del 06/12): el texto del editor se compara con el `full_text` del documento, no con los
      // trozos unidos, que no lo reconstruyen en los documentos con secciones partidas (`estructuraDeLaBandeja`).
      const estructura = await estructuraDeLaBandeja(text, {
        trozos: () => getDocumentChunks(supabase, { orgId, documentId: documentoConEstructura, generation: activeGeneration }),
        textoGuardado: async () => (await leerTextosActuales(supabase, orgId, [documentoConEstructura])).get(documentoConEstructura) ?? null,
      });
      if (estructura.trozos) {
        storedChunkTexts = estructura.trozos.map(c => c.text);
        storedChunks = estructura.trozos;
      }
      console.log(
        `[analyze-v2] estructura de la bandeja | doc=${documentoConEstructura} | gen=${activeGeneration} | ` +
        `chunks=${estructura.trozos?.length ?? 0} | usada=${estructura.trozos !== null} | motivo=${estructura.motivo}`,
      );
    }

    // F-24 "el cable": chunks tipados del documento analizado, para que el
    // verificador de hallazgos pueda comparar `cells` de los dos lados. Si el
    // documento ya está indexado, storedChunks (arriba) es la fuente. Si es un
    // documento nuevo aún sin indexar, se derivan aquí de los segments ya
    // extraídos con el mismo camino que usa el indexado (chunkSegments), para
    // no duplicar la lógica de troceado tipado en un segundo sitio.
    let newDocChunks: StoredChunk[] | null = null;
    if (!storedChunks && extractedSegments) {
      const typedChunks = chunkSegments(extractedSegments, 'temp-id', fileName, orgId);
      newDocChunks = toStoredChunks(typedChunks);
    }

    if (isExhaustive) {
      // ── EXHAUSTIVO: crear job y devolver inmediatamente ──────

      // B.51 — Barrer jobs zombis de esta org antes de nada: si el worker murio
      // sin cerrarlos, bloquearian el semaforo indefinidamente. Se marcan
      // 'failed' (no solo se ignoran) para que un worker resucitado no los
      // recoja y acabemos con dos analisis en paralelo de la misma org.
      const staleCutoff = new Date(Date.now() - STALE_JOB_THRESHOLD_MS).toISOString();

      const { data: sweptProcessing } = await supabase
        .from('analysis_jobs')
        .update({ status: 'failed', error_message: 'stale_timeout' })
        .eq('org_id', orgId)
        .eq('status', 'processing')
        .lt('started_at', staleCutoff)
        .select('id');

      const { data: sweptPending } = await supabase
        .from('analysis_jobs')
        .update({ status: 'failed', error_message: 'stale_timeout' })
        .eq('org_id', orgId)
        .eq('status', 'pending')
        .lt('created_at', staleCutoff)
        .select('id, credits_consumed');

      // ⚠️ B.205 — UN JOB BARRIDO EN 'pending' NO LLEGÓ A EMPEZAR: ningún worker
      // lo reclamó, así que no llamó al modelo, y por la regla por etapa se
      // devuelve ENTERO. No hay doble pago posible: reclamar y barrer son dos
      // UPDATE condicionados a 'pending', y sólo uno de los dos casa la fila.
      // ⚠️ LOS BARRIDOS EN 'processing' NO SE DEVUELVEN, Y NO ES UNA DECISIÓN:
      // su acumulador murió con el proceso y no se sabe dónde murieron. La
      // regla no tiene dato para decidir (§5.2).
      for (const barrido of sweptPending ?? []) {
        const credits = Number((barrido as { credits_consumed?: number }).credits_consumed ?? 0);
        if (credits <= 0) continue;
        const r = await refundCredits(supabase, orgId, credits);
        if (r.success) {
          console.warn(`[analyze-v2] B.205: job ${barrido.id} barrido sin empezar — devueltos ${credits} créditos`);
        } else {
          console.error(`[analyze-v2] B.205: job ${barrido.id} barrido sin empezar — FALLO al devolver ${credits} créditos`);
        }
      }

      const sweptCount = (sweptProcessing?.length ?? 0) + (sweptPending?.length ?? 0);
      if (sweptCount > 0) {
        console.log(`[analyze-v2] B.51: ${sweptCount} job(s) zombi marcados como failed (org: ${orgId})`);
      }

      // (El veto de "un analisis a la vez" ya lo hizo el semaforo de concurrencia
      // arriba, que cubre rapido Y exhaustivo — F-13/F-14. El barrido B.51 de arriba
      // se mantiene: limpia jobs zombis de analysis_jobs, cosa distinta del semaforo.)

      // Todos los chunks para exhaustivo
      const sampleTexts = storedChunkTexts ?? chunks.map(c => c.text);

      // Crear el job
      const { data: job, error: jobError } = await supabase
        .from('analysis_jobs')
        .insert({
          org_id: orgId,
          user_id: userId,
          status: 'pending',
          document_name: fileName,
          // F-101: LA RUTA VIAJA AL JOB porque el exhaustivo lo escribe el WORKER,
          // en otro proceso, y su única fuente es esta fila. Sin ella, el análisis
          // más caro del sistema nacería sin dueño — que es donde nacieron los
          // dieciséis. Nula desde la bandeja: allí el dueño es el documento.
          storage_path: typeof storagePath === 'string' ? storagePath : null,
          document_text: stripSegmentationMarkers(text),
          sample_texts: JSON.stringify(sampleTexts),
          exclude_document_id: excludeDocumentId ?? null,
          // ⚠️ LAS DOS COLUMNAS YA EXISTÍAN Y EL WORKER YA LAS LEÍA POR SEPARADO;
          // lo único que estaba mal es que se rellenaban de la MISMA variable.
          // Por eso el worker no se toca en este commit.
          document_id: documentoPropietario,
          exclude_fingerprints: JSON.stringify(Array.from(excludeFingerprints)),
          // F-71 paso 2: la tanda viaja también al exhaustivo. Hasta aquí solo
          // la usaba el rápido (más abajo, en runAnalysisPipeline), así que los
          // dos modos veían conjuntos distintos de documentos. Misma semántica
          // que en el rápido: AMPLÍA el corpus consultado con estos ids aunque
          // estén en 'pendiente'; no lo restringe. `?? []` para que un job sin
          // tanda escriba lista vacía, que es lo que buildCorpusFilter trata
          // como "sin cambio de filtro".
          batch_document_ids: JSON.stringify(batchDocumentIds ?? []),
          credits_consumed: creditsConsumed,
          new_document_chunks: JSON.stringify(storedChunks ?? newDocChunks ?? null),
        })
        .select('id')
        .single();

      if (jobError || !job) {
        console.error(`[analyze-v2] Error creando job: ${errorParaElRegistro(jobError)}`);
        return NextResponse.json({ error: 'Error al encolar el análisis' }, { status: 500 });
      }
      // El job existe: desde aquí sus créditos los gobierna el worker.
      trabajoEncolado = true;

      console.log(`[analyze-v2] Job exhaustivo creado: ${job.id} para "${fileName}" (org: ${orgId})`);

      await logUsage(supabase, {
        userId,
        orgId,
        endpoint: '/api/analyze-v2',
        model: 'haiku',
        inputTokens: 0,
        outputTokens: 0,
        latencyMs: Date.now() - startedAt,
        success: true,
        creditsConsumed,
        userQuery: `${fileName} (exhaustivo → job ${job.id})`,
      });

      return NextResponse.json({
        success: true,
        async: true,
        jobId: job.id,
        message: 'Análisis exhaustivo en cola. Puedes seguir trabajando mientras se procesa.',
      });
    }

    // ── RÁPIDO: ejecutar síncrono como siempre ──────────────────

    const sampleTexts = storedChunkTexts
      ? pickSampledTexts(storedChunkTexts.map(text => ({ text })))
      : pickSampledTexts(chunks);

    const avgChunkSize = chunks.length > 0
      ? Math.round(chunks.reduce((sum, c) => sum + c.text.length, 0) / chunks.length)
      : 0;
    console.log(`[analyze-v2] "${fileName}" — ${chunks.length} chunks, ${sampleTexts.length} samples, ${text.length} chars totales, ${avgChunkSize} chars/chunk de media, ${batchDocumentIds?.length ?? 0} ids de tanda (rápido)`);

    // Desde aquí puede haber llamadas al modelo: si algo lanza, decide el
    // acumulador (ver `reembolsoDelAnalisis`).
    // 07/12/2026: con el texto editado del modal no hay trozos guardados ni del fichero; sin trozos el juez no lee la
    // pareja entera. Se trocea el texto del editor en el momento (`trozosParaElRapido`); la bandeja, igual que hoy.
    const delAnalizado = trozosParaElRapido({
      guardados: storedChunks, delFichero: newDocChunks, documentoEnRevision, texto: stripSegmentationMarkers(text),
    });
    console.log(`[analyze-v2] trozos del analizado | fuente=${delAnalizado.fuente} | n=${delAnalizado.trozos?.length ?? 0}`);
    analisisIniciado = true;
    // 18/12/2026 (punto 4): las parejas que el pipeline prepara con la sombra encendida; se escriben tras guardar.
    let parejasPreparadas: ParejaPreparada[] = [];
    // 21/12/2026 (commit 3c): con la cola, lo hallado en las parejas que salta, traído de donde se compararon.
    let loTraido: LoTraido = nadaTraido();
    const delPipeline = await usageContext.run(llmAcc, () =>
      runAnalysisPipeline({
        newDocumentText: stripSegmentationMarkers(text),
        newDocumentName: fileName,
        sampleTexts,
        orgId,
        excludeDocumentId,
        batchDocumentIds,
        supabase,
        newDocumentChunks: delAnalizado.trozos,
        // 16/12/2026: la continuación del juez tras un corte no puede pasar de aquí (continuacion-del-juez.ts).
        horaLimiteDelJuez: horaLimiteDelJuez(startedAt, maxDuration),
        // 17/12/2026 (fase 1, commit 2b): sólo para `comparaciones_de_parejas`, con la criba en sombra encendida.
        documentoPropietario,
        alPrepararLasParejas: filas => { parejasPreparadas = filas; },
        alTraerLoComparado: t => { loTraido = t; },
      })
    );
    void persistLLMUsage({
      accumulator:    llmAcc,
      orgId,
      userId,
      operation:      'analyze_quick',
      creditsCharged: creditsConsumed,
    });

    // ── LA MEMORIA DEL RÁPIDO (director, 07/12/2026; `memoria-de-hallazgos.ts`) ──
    // DESPUÉS del pipeline, así que la petición del juez no cambia; ANTES de todo lo que lee `analysis` (el portero
    // de calidad, los descartes, el guardado y la respuesta), que ven ya lo recordado. Comprueba contra el texto que se
    // acaba de analizar. Su documento es el PROPIETARIO: las pasadas se leen de la misma columna en que se guarda esta
    // (`document_id`, abajo). No es el de los descartes, que decide sólo el marcado. NO LANZA.
    // `puentes`: las que la memoria funde, que siguen uniendo grupos en esta pasada (un problema no se parte solo, 11/12).
    const puentes: Contradiccion[] = [];
    // 3c (21/12/2026): con la cola, sin documento (la subida del chat) la memoria se lee por la huella del texto, y lo
    // recordable de las parejas que la cola saltó entra como pasadas de más (`lo-ya-comparado.ts`).
    const huellaDeLaCola = delPipeline.cola && !documentoPropietario ? delPipeline.huellaDelAnalizado : undefined;
    const recordado = await recordarSinTumbar(delPipeline, {
      documento: documentoPropietario,
      leerMemoria: doc => leerMemoria(supabase, orgId, doc),
      porHuella: huellaDeLaCola ? { huella: huellaDeLaCola, leer: h => leerMemoriaPorHuella(supabase, orgId, h) } : undefined,
      traidas: loTraido.pasadas,
      leerCandidatos: ids => leerCandidatosDelCorpus(supabase, orgId, ids),
      analizado: stripSegmentationMarkers(text),
      ahora: new Date().toISOString(),
      puentes,
      // EL ÁRBITRO (fase 2, 14/12/2026): sólo con ANALYSIS_ARBITRO=1. Sin crédito de más: va dentro de lo ya cobrado.
      // Hasta 8 s más (las llamadas van a la vez, `preguntar-al-arbitro.ts`), dentro de `maxDuration`. Los descartes, con
      // el documento de los descartes y el texto que se acaba de analizar, como el marcado de abajo, pero fallando cerrado.
      arbitro: interruptorDelArbitro() ? {
        llamar: llamarAlModelo,
        descartadas: descartadasParaElArbitro({
          documentoEnRevision: descartesDe.documento,
          leerDescartes: () => leerDescartesConCitas(supabase, orgId),
          leerTextos: ids => leerTextosOLanzar(supabase, orgId, ids),
          analizado: descartesDe.documento ? { id: descartesDe.documento, texto: stripSegmentationMarkers(text) } : undefined,
        }),
      } : undefined,
    });
    // Los grupos de prosa (08/12/2026, `grupos-de-hallazgos.ts`): con todo lo recordado y antes de guardar. NO LANZA.
    // 3c: antes, lo traído que la memoria no guarda (filas de tabla, solapamientos, menores), detrás de lo de esta pasada.
    const analysis = await agruparSinTumbar(juntarLoTraido(recordado, loTraido.aLaVista), {
      analizado: stripSegmentationMarkers(text),
      leerCandidatos: ids => leerCandidatosDelCorpus(supabase, orgId, ids),
      puentes,
    });

    // F-71: si alguna etapa cayó a su fallback, el análisis está incompleto y
    // NO se cobra. Íntegro, sin proporción al número de etapas caídas: un fallo
    // del proveedor no lo paga el cliente, y un reembolso parcial sería
    // imposible de explicar en una factura.
    // Va aquí, después del pipeline y antes de responder, para que el cliente
    // reciba el aviso y el saldo ya devuelto en la misma respuesta.
    if (analysis.stageFailures && analysis.stageFailures.length > 0 && creditsConsumed > 0) {
      const stages = analysis.stageFailures.map(f => f.stage).join(', ');
      const refund = await refundCredits(supabase, orgId, creditsConsumed);
      if (refund.success) {
        // Ya devuelto: el `finally` no debe devolverlo otra vez.
        cobroPendiente = 0;
        console.warn(`[analyze-v2] Análisis INCOMPLETO (${analysis.stageFailures.length} caídas: ${stages}) — devueltos ${creditsConsumed} créditos (credits_extra ahora: ${refund.creditsExtra})`);
      } else {
        console.error(`[analyze-v2] Análisis INCOMPLETO (${stages}) — FALLO al devolver ${creditsConsumed} créditos a la org ${orgId}`);
      }
    }

    // Construir documentSources para compatibilidad con frontend
    const documentSources: Record<string, 'manual' | 'google_drive'> = {};
    for (const j of analysis.judgments) {
      documentSources[j.documentName] = j.source;
    }

    // Los dos criterios de «hay problemas» (el del chat y el del portero, F-4-rev / F-11), sobre `analysis` YA JUNTADO:
    // lo de esta tanda, lo recordado y lo traído de las tandas anteriores (`problemasDelAnalisis`, `puerta-de-la-cola.ts`).
    const { hasIssues, hasCorpusIssues } = problemasDelAnalisis(analysis);

    // 23/12/2026: Drive puede haber traído otra versión mientras se analizaba ésta. Se vuelve a leer antes de decidir y de
    // guardar, para contarlo; la activación lo comprueba otra vez (`version-analizada.ts`).
    const huellaDeLoAnalizado = huellaDelTexto(text);
    const stagedAlCerrar = staged && documentoEnRevision ? await getStagedForDocument(supabase, documentoEnRevision, orgId) : null;

    // 4a (22/12/2026): con documentos con indicios sin comparar, nada se activa ni se añade solo (`puerta-de-la-cola.ts`).
    const puerta = puertaDeLaCola({
      cola: analysis.cola, hasIssues, hasCorpusIssues,
      camino: caminoDelAnalisis({ conVersionEnEspera: staged !== null, documentoEnRevision, documentoPropietario }),
      otraVersion: haLlegadoOtraVersion([staged, stagedAlCerrar], huellaDeLoAnalizado),
    });

    const latencyMs = Date.now() - startedAt;

    await logUsage(supabase, {
      userId,
      orgId,
      endpoint: '/api/analyze-v2',
      model: 'haiku',
      inputTokens: 0,
      outputTokens: 0,
      latencyMs,
      success: true,
      creditsConsumed,
      userQuery: `${fileName} (rápido)`,
    });

    // ── LOS DESCARTES, POR LA HUELLA Y POR TRAMO (F-86 paso 3; paso 6 de los descartes por tramo, 07/12/2026) ──
    //
    // SE DECIDEN AQUÍ, ANTES DE GUARDAR, sólo para que sus CUENTAS (los contadores `descartes.*`) vayan a
    // `pipeline_counters`. El marcado NO entra en el jsonb: se guarda `analysis` tal cual salió del pipeline, y las
    // listas marcadas viajan sólo en la respuesta (abajo). El descarte es estado del USUARIO; escribirlo dentro de
    // `analysis_results.analysis` mezclaría las dos cosas para siempre.
    //
    // El analizado se compara sobre el texto que se acaba de analizar: es sobre el que se midió su `posicion`.
    // El exhaustivo no pasa por aquí: allí el descarte se aplica antes, en el double-check, y queda como estaba.
    // NO LANZA (`marcarSinTumbar`): el análisis ya está cobrado, y un fallo del marcado lo deja sólo por la huella o
    // sin marcar, con su contador `descartes.fallo_*`, pero se guarda y se devuelve igual.
    const marcado = await marcarSinTumbar(
      { discrepancies: analysis.discrepancies, minorInconsistencies: analysis.minorInconsistencies },
      {
        // ⚠️ LA IDENTIDAD DE UNA HUELLA ES EL DOCUMENTO DE LOS DESCARTES: el en revisión en la bandeja, el pedido y
        // comprobado en el rápido del modal (07/12/2026). Nunca el excluido: en el chat no coinciden.
        documentoEnRevision: descartesDe.documento,
        leerDescartes: () => leerDescartesConCitas(supabase, orgId),
        conTramo: true,
        leerTextos: ids => leerTextosActuales(supabase, orgId, ids),
        analizado: descartesDe.documento ? { id: descartesDe.documento, texto: stripSegmentationMarkers(text) } : undefined,
      },
    );

    const saveResult = await saveAnalysisResult(supabase, {
      orgId,
      userId,
      documentName: fileName,
      analysis: { ...analysis, pipelineCounters: mergeCounters(analysis.pipelineCounters, contadoresDeLosTrozos, marcado.contadores, puerta.contadores) },
      analysisType: 'quick',
      documentId: documentoPropietario,
      // F-101: el propietario PRIMARIO. En el camino del chat el documento no
      // existe todavía, pero el FICHERO sí — y el análisis es suyo desde que
      // ocurre. Desde la bandeja llega ausente y manda el documento.
      storagePath: typeof storagePath === 'string' ? storagePath : null,
    });
    if (!saveResult.ok) {
      // Camino sin staged: el usuario recibe su analisis igual (lo tiene en
      // pantalla); perder la fila se loguea con contexto (F-10). El camino CON
      // staged usara saveResult.ok para decidir el swap en el Commit 5b.
      console.error('[analyze-v2] no se pudo persistir el analisis:', saveResult.error);
    }
    // 18/12/2026 (arquitecto, 10:15, punto 4): las parejas comparadas, DESPUÉS de guardar y atadas al id guardado; si el
    // análisis no se guardó, no se escriben (una pareja sólo cuenta si su resultado quedó). No lanza.
    await escribirLasParejas({ supabase, orgId, analisisGuardado: saveResult.ok ? saveResult.id : null, filas: parejasPreparadas });

    // B.5-hash-a: si el analisis vino de la bandeja (hay documentId), el
    // documento ya existe: registramos que ESTE texto es el analizado. En el
    // flujo de subida no hay documentId (el doc aun no existe) y lo escribe
    // ingest al indexar.
    // d-2b (F-7/F-8): con staged, este hash NO se escribe aqui; lo escribe la P2
    // del swap con staged.content_hash (unico escritor). Escribirlo aqui pondria
    // el hash del texto nuevo sobre la fila que aun describe la generacion vieja.
    if (documentoEnRevision && !staged) {
      const { error: hashError } = await supabase
        .from('documents')
        .update({ analyzed_content_hash: generateContentHash(stripSegmentationMarkers(text)) })
        .eq('id', documentoEnRevision)
        .eq('org_id', orgId);
      if (hashError) {
        console.error('[analyze-v2] analyzed_content_hash:', hashError.message);
      }
    }

    // d-2b (F-8/F-10): el disparador. Si el documento tiene version en vuelo
    // (staged) y el analisis SE PERSISTIO, promovemos la version nueva a activa
    // con un swap atomico. El swap solo se dispara sobre analisis persistido
    // (si el save fallo, no se promueve: los hallazgos no existirian). staged y
    // documentId ya estan resueltos arriba (Commit 2). versionPromoted informa
    // al cliente; si el swap falla, respondemos 200 honesto (el analisis SI se
    // hizo y guardo) con versionPromoted:false y mensaje — el staged persiste
    // como marcador reparable y cleanup lo remata (sin boton de reintento, F-6/F-9).
    let versionPromoted: boolean | undefined;
    let versionPromotedMessage: string | undefined;
    if (staged && documentoEnRevision) {
      if (!saveResult.ok) {
        versionPromoted = false;
        versionPromotedMessage =
          'El análisis se completó pero no pudo guardarse. Reinténtalo.';
      } else if (!puerta.portero.activa) {
        // El portero frena: hay problemas de corpus o, con la cola, documentos con
        // indicios sin comparar (4a, `puerta-de-la-cola.ts`). NO se activa. La version
        // vieja sigue sirviendo (coherente); la nueva espera en la bandeja a que
        // el humano decida (aprobar y activar, corregir en Drive, o reanalizar
        // con descartes — F-11). El staged persiste como esa version en espera.
        versionPromoted = false;
        versionPromotedMessage = puerta.portero.mensaje;
        // d-2b (F-12): vincular el staged con el analisis que lo freno, para que la
        // bandeja muestre los contadores de ESTE analisis exacto (no "el ultimo por
        // fecha"). saveResult.ok esta garantizado aqui (esta rama vive dentro del
        // bloque donde el save fue ok). Fallo del update: se loguea, no bloquea (la
        // bandeja caeria a la heuristica por fecha, degradacion suave).
        // 23/12/2026: si ha llegado otra version, NO se ata: este analisis es de la anterior, y la bandeja ofreceria
        // aprobar la nueva como si fuera suyo. Sin puntero, la fila dice «pendiente de análisis».
        if (saveResult.ok && !puerta.portero.otraVersion) {
          const { error: ptrError } = await supabase
            .from('document_staged')
            .update({ analysis_result_id: saveResult.id })
            .eq('document_id', documentoEnRevision)
            .eq('org_id', orgId)
            .eq('content_hash', staged.contentHash);
          if (ptrError) {
            console.error('[analyze-v2] puntero staged->analisis:', ptrError.message);
          }
        }
      } else {
        const swapResult = await swapDocumentVectors(supabase, orgId, documentoEnRevision, 'contenido_validado', huellaDeLoAnalizado);
        if (swapResult.swapped) {
          versionPromoted = true;
        } else {
          versionPromoted = false;
          if (swapResult.otraVersion) {
            // Llegó entre guardar y activar: el análisis ya está guardado y no admite contador. Queda el código.
            console.warn(`[analyze-v2] codigo=VERSION_CAMBIADA_AL_ACTIVAR | org=${orgId} | doc=${documentoEnRevision}`);
            versionPromotedMessage = MENSAJE_DE_OTRA_VERSION;
          } else if (!swapResult.ok) {
            console.error('[analyze-v2] swap fallo:', swapResult.error);
            versionPromotedMessage =
              'El análisis se guardó, pero la nueva versión no se pudo activar. Sigue pendiente y se reintentará automáticamente.';
          }
        }
      }
    }

    // ── LA LECTURA EN EL MODO RÁPIDO (F-86 paso 3) ────────────────────
    //
    // MARCA, NO FILTRA: las listas marcadas se decidieron antes de guardar
    // (`marcado`, arriba) y sólo viajan en la respuesta. El rastro de cada
    // reconocimiento por tramo va aquí, con el id de la fila ya guardada: qué
    // descarte y los dos porcentajes, sin texto del cliente.
    const analisisGuardado = saveResult.ok ? saveResult.id : 'sin_guardar';
    for (const r of marcado.reconocidos) console.log(lineaDelReconocimiento(analisisGuardado, r));
    // Fase 3 (10/12/2026): el resumen y la recomendación con lo recordado, sobre las listas YA MARCADAS y sólo en la
    // respuesta; lo guardado se queda como lo escribió la síntesis (`resumen-con-lo-recordado.ts`).
    const resumen = conLoRecordado({
      summary: analysis.summary, recommendation: analysis.recommendation, discrepancies: marcado.discrepancies,
      // Con la cola, la recomendación se decide con todo lo que se enseña (arquitecto, 21/12, 12:55, punto 2).
      cola: analysis.cola,
    });
    console.log(lineaDeLoRecordado('analyze-v2', analisisGuardado, resumen));

    return NextResponse.json({
      success: true,
      async: false,
      // ⚠️ REGLA 6, MEMORIA DEL FALLO (02/09): si la fila no se pudo escribir, el
      // análisis se entrega igual —el usuario pagó y la información es
      // verdadera— pero MARCADO. Hasta hoy el fallo solo iba a consola y el
      // usuario cerraba creyendo que su análisis estaba en la bandeja.
      //
      // VA EN EL SOBRE Y NO DENTRO DE `analysis`, por dos razones: no es una
      // propiedad del análisis sino del intento de guardarlo —dentro del jsonb
      // solo podría valer `true`, porque si valiera `false` no habría jsonb— y
      // esa lista de abajo es CERRADA, con dos campos ya olvidados en ella
      // (stageFailures y selectionLimits).
      //
      // Qué se hace con esto lo decide `avisosDelAnalisis`, no el pintado.
      guardado: saveResult.ok,
      hasIssues,
      // 4a (22/12/2026): sin problemas Y sin documentos con indicios sin comparar. Sin cola, `!hasIssues`. Lo lee el chat
      // para añadir solo; `hasIssues` se queda como estaba para quien lo lea.
      limpio: puerta.limpio,
      analysisMode: analysis.analysisMode,
      analysis: {
        isDuplicate: analysis.isDuplicate,
        duplicateOf: analysis.duplicateOf,
        duplicateConfidence: analysis.duplicateConfidence,
        overlaps: analysis.overlaps,
        discrepancies: marcado.discrepancies,
        minorInconsistencies: marcado.minorInconsistencies,
        // F-88 paso 2: la estructura agrupada del diff. ENTRA EN ESTA LISTA
        // CERRADA a la vez que nace, que es lo que F-71 documentó no haber
        // hecho con stageFailures — aquel se añadió a FinalAnalysis y al jsonb
        // pero no aquí, y el aviso solo aparecía por la bandeja.
        tableDiffs: analysis.tableDiffs,
        newInformation: analysis.newInformation,
        recommendation: resumen.analysis.recommendation,
        summary: resumen.analysis.summary,
        analysisMode: analysis.analysisMode,
        styleProblems: analysis.styleProblems,
        discardedFindings: analysis.discardedFindings,
        // F-71: esta lista es CERRADA. 38d3fd22 añadió stageFailures a
        // FinalAnalysis y al jsonb pero no aquí, así que el aviso de análisis
        // incompleto solo aparecía por la bandeja —que relee el jsonb entero—
        // y nunca tras una subida.
        stageFailures: analysis.stageFailures,
        // F-74 P2: el alcance declarado, por el mismo camino que el aviso de
        // incompleto — y añadido a la vez para no repetir el olvido de arriba.
        selectionLimits: analysis.selectionLimits,
        // B.244 paso 2 — LA TERCERA DE ESTA LISTA CERRADA, y añadida a los DOS
        // sitios a la vez. Los comentarios de arriba cuentan que a `stageFailures`
        // le pasó justo esto: se añadió al tipo y al jsonb y no aquí, y el aviso
        // sólo salía por una de las dos puertas.
        coberturaDeCandidatos: analysis.coberturaDeCandidatos,
        // 16/12/2026: la marca «límite de longitud» (se cobra; `limite-de-longitud.ts`). En los DOS sitios a la vez.
        limitesDeLongitud: analysis.limitesDeLongitud,
        // 4a (22/12/2026): el N de M de la cola, que pinta 4b («Comparado a fondo con N de M documentos con indicios»).
        // Sólo el rápido la lleva: el exhaustivo (`worker/src/index.ts`) no tiene cola.
        cola: analysis.cola,
        // 4c-1 (23/12/2026): la huella del texto analizado, opaca; «Seguir comparando» la devuelve y se comprueba antes de
        // cobrar. Sólo con la cola: sin ella no hay con qué seguir.
        huellaDelAnalizado: analysis.cola ? analysis.huellaDelAnalizado : undefined,
        // F-82: `pipelineCounters` NO entra en esta lista, y la omisión es
        // DELIBERADA — no el olvido que documenta el comentario de arriba. Son
        // contadores de incidencia (claude/Contrato_Contadores.md): telemetría
        // para agregar entre análisis, no algo que ningún componente pinte. Van
        // a su columna propia por saveAnalysisResult y se leen desde ahí.
        // Si algún día la UI tiene que enseñarlos, añadirlos aquí es lo
        // correcto; hasta entonces, meterlos sería enviar al cliente un objeto
        // que nadie lee en cada respuesta de análisis.
        //
        // F-114: `termometro` TAMPOCO ENTRA, por la MISMA razón y con la misma
        // deliberación — es telemetría de la recuperación (mínimo, máximo,
        // histograma, denominadores, sello del modelo) y ningún componente la
        // pinta. Va dentro del jsonb `analysis` por `saveAnalysisResult` y se
        // lee desde ahí.
        //
        // ⚠️ Y SE DICE AQUÍ PORQUE ESTA LISTA YA SE COMIÓ TRES CAMPOS: los
        // comentarios de arriba cuentan que `stageFailures`, `selectionLimits` y
        // `coberturaDeCandidatos` llegaron tarde a una de las dos puertas. La
        // diferencia entre aquellos y estos dos es que aquellos LOS PINTA la
        // interfaz. Si algún día el termómetro se enseña, se añade aquí y en
        // `worker/src/index.ts` a la vez, no en uno de los dos.
      },
      documentSources,
      versionPromoted,
      versionPromotedMessage,
    });
  } catch (error: unknown) {
    console.error('[analyze-v2] Error:', error);
    const message = error instanceof Error ? error.message : 'Error interno';
    terminoEnExcepcion = true;
    const seDevolvera = reembolsoDelAnalisis({
      cobroPendiente, trabajoEncolado, analisisIniciado, terminoEnExcepcion, acumulador: llmAcc,
    });

    if (userId) {
      await logUsage(supabase, {
        userId,
        orgId,
        endpoint: '/api/analyze-v2',
        model: 'haiku',
        inputTokens: 0,
        outputTokens: 0,
        latencyMs: Date.now() - startedAt,
        success: false,
        // Lo que el `finally` va a devolver no se anota como consumido.
        creditsConsumed: seDevolvera > 0 ? 0 : creditsConsumed,
        errorMessage: message,
      });
    }

    return NextResponse.json({ error: message }, { status: 500 });
  } finally {
    // Cortesia de latencia: libera el semaforo al acabar (bien o mal) para que nadie
    // espere el umbral entero. Solo si lo adquirimos (una salida por veto temprano no
    // lo tomo). La auto-expiracion cubre el caso de que este finally no llegue a correr
    // (serverless puede matar la funcion tras responder) — F-14.
    if (lockAcquired) {
      await releaseAnalysisLock(supabase, orgId, userId);
    }
    // ⚠️ B.205 — UN SOLO SITIO PARA DEVOLVER, y en el `finally` porque las
    // salidas antes de empezar son SEIS y cuatro de ellas son `return`: un
    // reembolso por salida es una lista que el próximo `return` olvidará.
    // Cuánto, lo decide la regla por etapa; aquí sólo se ejecuta.
    const aDevolver = reembolsoDelAnalisis({
      cobroPendiente, trabajoEncolado, analisisIniciado, terminoEnExcepcion, acumulador: llmAcc,
    });
    await devolverSiNoSeEntrego(supabase, {
      orgId,
      creditosCobrados: aDevolver,
      entregado: false,
      contexto: '/api/analyze-v2',
    });
  }
}
