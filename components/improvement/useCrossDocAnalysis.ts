'use client';

import { useState, useCallback, useRef } from 'react';
import { guardadoDeJob } from '@/lib/analysis/avisos';
import { avisoDeLimite } from '@/lib/analysis/aviso-de-limite';
import { cifrasDeLaCola, type CifrasDeLaCola } from '@/lib/analysis/frase-de-la-cola';
import { problemsFromAnalysis, type Problem, type RawAnalysis } from './problems';
import { describeJobPhase } from '@/hooks/chat/useJobPolling';
import { pollJobUntilDone } from './sondeoDelTrabajo';
import { alRestaurar } from './al-restaurar';
import { cuerpoDelModo, type ModoDelReanalisis } from './modo-del-reanalisis';
import { makeDiscrepancyFingerprint, marcarDescartes } from './descartes-de-la-sesion';

export interface ReanalyzeResult {
  /** Los problemas del reanálisis, ya marcados: el mensaje del chat los cuenta como el modal (`textoDelReanalisis`). */
  problems: Problem[];
  /** 4c-2: las cifras de la cola de este análisis, para decir por dónde va la comparación. */
  cola: CifrasDeLaCola | null;
}

/** 4c-2 (23/12/2026): el reanálisis no salió. `mensaje`, lo que contestó el servidor; `null` si no contestó. */
export interface ReanalisisFallido {
  fallo: true;
  mensaje: string | null;
}

/**
 * LAS COORDENADAS DE UN DESCARTE (F-86 paso 3). Lo que el servidor necesita
 * para calcular la huella, y lo único que el cliente puede aportar: nunca la
 * huella, que es de servidor.
 */
export interface CoordenadasDeDescarte {
  existingDocumentId: string;
  newDocSays: string;
  existingDocSays: string;
}

export function useCrossDocAnalysis(
  initialAnalysis: RawAnalysis,
  /** B.328: el texto tal como se carga, contra el que se buscan las citas UNA vez. */
  textoInicial: string,
  /** F-101: la ruta del fichero — propietario primario del análisis en revisión. */
  storagePath: string | undefined,
  /** B.204 — la referencia firmada, cuando el fichero vino de una subida. */
  refDeSubida: string | undefined,
  /** F-86 paso 3: el id del documento EN REVISIÓN, presente solo en los caminos
   *  que lo tienen (la bandeja). Con él, cada descarte se registra en el
   *  momento; sin él —la subida desde el chat— se acumulan y viajan a la
   *  indexación, que es cuando el documento nace y su identidad con él. */
  reviewedDocumentId?: string,
) {
  const [crossDocProblems, setCrossDocProblems] = useState<Problem[]>(
    () => problemsFromAnalysis(initialAnalysis, textoInicial)
  );
  // F-71: el aviso de análisis incompleto. Arranca con lo que traiga el
  // análisis inicial y se reemplaza en cada reanálisis, igual que los problemas.
  const [stageFailureCount, setStageFailureCount] = useState<number>(
    () => initialAnalysis.stageFailures?.length ?? 0
  );
  // 16/12/2026: el aviso de límite de longitud, mismo ciclo de vida que el de arriba (`avisoDeLimite`).
  const [limiteDeLongitud, setLimiteDeLongitud] = useState<boolean>(
    () => avisoDeLimite(initialAnalysis)
  );
  // B.143: el aviso de NO GUARDADO, mismo ciclo de vida que el de arriba y
  // decidido por el mismo sitio. Arranca en `false` porque lo que abre este
  // modal ya venia guardado; lo que puede cambiarlo es un reanalisis.
  const [noGuardado, setNoGuardado] = useState(false);
  // F-74 P2: el alcance declarado, mismo ciclo de vida que stageFailureCount.
  const [selectionLimits, setSelectionLimits] = useState<RawAnalysis['selectionLimits']>(
    () => initialAnalysis.selectionLimits
  );

  // B.244 paso 2 — estado HERMANO del de arriba, no un campo dentro: los dos
  // llegan y se refrescan por el mismo camino, y meterlos juntos obligaría a
  // recordar copiar el otro en cada `set`.
  const [coberturaDeCandidatos, setCobertura] = useState<RawAnalysis['coberturaDeCandidatos']>(
    () => initialAnalysis.coberturaDeCandidatos
  );
  // 4b (22/12/2026): las cifras de la cola, hermanas de la cobertura y por el mismo camino.
  const [colaDelAnalisis, setColaDelAnalisis] = useState(() => cifrasDeLaCola(initialAnalysis));
  // 4c-2 (23/12/2026): el texto y la huella del ÚLTIMO análisis. «Seguir comparando» sólo vale con ese texto.
  const [textoAnalizado, setTextoAnalizado] = useState(textoInicial);
  const [huellaDelAnalizado, setHuellaDelAnalizado] = useState<string | null>(() => initialAnalysis.huellaDelAnalizado ?? null);
  // 07/12/2026: QUÉ reanálisis está en curso, para que el botón pulsado diga «Reanalizando…». `reanalyzingAll` se deriva.
  const [modoEnCurso, setModoEnCurso] = useState<ModoDelReanalisis | null>(null);
  const reanalyzingAll = modoEnCurso !== null;
  const [lastError, setLastError] = useState<string | null>(null);
  const [reanalyzePhase, setReanalyzePhase] = useState<string | null>(null);

  /**
   * Huellas de problemas que el usuario marcó como "no es un error".
   * Se acumulan durante toda la sesión del modal de mejora.
   * Se envían al backend para que el double-check no los re-verifique.
   */
  const dismissedFingerprintsRef = useRef<Set<string>>(new Set());

  /**
   * F-86 paso 3 — LAS COORDENADAS DE LO DESCARTADO, por huella de sesión.
   *
   * Existe ADEMÁS del Set de arriba y no en su lugar: aquél identifica dentro
   * de la sesión (y es lo que sigue viajando en `excludeFingerprints`), éste
   * guarda lo que el SERVIDOR necesitará para construir la identidad
   * permanente. Son dos preguntas distintas y por eso son dos estructuras.
   */
  const coordenadasDescartadasRef = useRef<Map<string, CoordenadasDeDescarte>>(new Map());

  const reanalyzeAll = useCallback(
    async (
      currentText: string, fileName: string, documentId: string | null | undefined, modo: ModoDelReanalisis,
    ): Promise<ReanalyzeResult | ReanalisisFallido> => {
      setModoEnCurso(modo);
      setLastError(null);
      setReanalyzePhase('Enviando reanálisis...');
      let mensajeDelServidor: string | null = null;

      try {
        const cuerpo = cuerpoDelModo(modo, reviewedDocumentId, huellaDelAnalizado);
        const crossRes = await fetch('/api/analyze-v2', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          credentials: 'include',
          body: JSON.stringify({
            text: currentText,
            fileName,
            // 07/12/2026 (director): dos botones. El rápido, sobre este mismo texto del editor; el exhaustivo, como
            // estaba. En el rápido, `documentoDeLosDescartes` hace que se apliquen los descartes guardados del
            // documento (por la huella y por tramo); sin él no se aplicaría ninguno.
            ...cuerpo,
            excludeFingerprints: Array.from(dismissedFingerprintsRef.current),
            // ⚠️ F-100 / B.163: esto es «a quién va a SUSTITUIR este texto», no
            // «de quién es este análisis». Se llamaba `documentId` y el servidor
            // lo usaba para las dos cosas, así que el análisis del texto nuevo se
            // guardaba bajo el id del documento VIEJO.
            documentoAReemplazar: documentId ?? undefined,
            // ⚠️ F-101: SIN ESTO ESTE REANÁLISIS NO TIENE PROPIETARIO NINGUNO —
            // el documento nuevo no existe y el homónimo no es su dueño—, y la
            // fila la rechaza el CHECK de la base. El dueño es el fichero.
            ref: refDeSubida ?? undefined,
            storagePath: storagePath ?? undefined,
            // ⚠️ B.198: DESDE LA BANDEJA NO HAY FICHERO, Y SIN ESTO NO HABIA
            // PROPIETARIO NINGUNO: la fila la rechazaba el CHECK y el reanalisis
            // MAS CARO del sistema no se guardaba NUNCA. El id ya estaba aqui
            // —se manda a /api/findings/dismiss unas lineas mas abajo—; lo unico
            // que faltaba era ponerlo en este cuerpo. Es el mismo campo y el
            // mismo nombre que usa el reanalisis de ESTILO (useStyleAnalysis.ts),
            // que por eso si guardaba: dos botones al lado, uno lo mandaba.
            documentoPropietario: reviewedDocumentId ?? undefined,
            // B.177: y ademas, de donde salen las CELDAS. Campo aparte del de
            // arriba a proposito: aquel dice de quien es el resultado, este de
            // donde se reusa la estructura. El servidor comprueba que el texto
            // no se haya editado antes de fiarse de ella.
            documentoConEstructura: reviewedDocumentId ?? undefined,
          }),
        });

        if (!crossRes.ok) {
          const errData = await crossRes.json().catch(() => ({ error: 'Error desconocido' }));
          mensajeDelServidor = typeof errData.error === 'string' ? errData.error : null;
          throw new Error(errData.error || `HTTP ${crossRes.status}`);
        }

        const crossData = await crossRes.json();

        let analysis: RawAnalysis;

        if (crossData.async && crossData.jobId) {
          // ── Reanálisis asíncrono: polling hasta que termine ──────
          setReanalyzePhase('Reanálisis en curso...');

          // F-71 paso 2: las frases por tramos salen ahora de describeJobPhase
          // (hooks/chat/useJobPolling.ts). Mismo texto, un solo sitio — la
          // bandeja necesita las mismas y dos copias se habrían separado.
          const job = await pollJobUntilDone(crossData.jobId, (status, elapsed) => {
            setReanalyzePhase(describeJobPhase(status, elapsed));
          });

          const result = job.result as Record<string, unknown> | null;
          if (!result) {
            throw new Error('El reanálisis terminó pero no devolvió resultados.');
          }
          analysis = result as unknown as RawAnalysis;
          // Del SOBRE del job. El otro consumidor de polling hace lo mismo en
          // `useDocuments`: si solo lo hiciera uno, el aviso saldria en la
          // subida y no en el reanalisis, que es el fallo que esto evita.
          setNoGuardado(!guardadoDeJob(job.guardado));
        } else {
          // Respuesta síncrona: el rápido (y el fallback). El aviso de NO GUARDADO, del sobre, como en el job.
          analysis = crossData?.analysis || crossData || {};
          setNoGuardado(!guardadoDeJob(crossData?.guardado));
        }

        setReanalyzePhase(null);

        // Recoger huellas de "posibles" descartadas por Sonnet
        if (analysis.discrepancies) {
          for (const d of analysis.discrepancies) {
            if (d.confidence === 'posible' && d.newDocSays && d.existingDocument) {
              const fp = makeDiscrepancyFingerprint(d.newDocSays, d.existingDocument);
              dismissedFingerprintsRef.current.add(fp);
            }
          }
        }

        // Generar lista nueva de problemas (reemplazo completo, sin merge)
        // B.328: contra el texto que se acaba de analizar, que es el de este análisis.
        const newProblems = problemsFromAnalysis(analysis, currentText);

        // Marcar como dismissed: en el rápido de la bandeja manda el servidor; si no, la memoria de sesión.
        const withDismissed = marcarDescartes(newProblems, { cuerpo, sesion: dismissedFingerprintsRef.current });

        setStageFailureCount(analysis.stageFailures?.length ?? 0);
        setLimiteDeLongitud(avisoDeLimite(analysis));
        setSelectionLimits(analysis.selectionLimits);
        setCobertura(analysis.coberturaDeCandidatos);
        const cola = cifrasDeLaCola(analysis);
        setColaDelAnalisis(cola);
        setTextoAnalizado(currentText);
        setHuellaDelAnalizado(analysis.huellaDelAnalizado ?? null);
        setCrossDocProblems(withDismissed);

        return { problems: withDismissed, cola };
      } catch (err) {
        console.warn('[useCrossDocAnalysis] reanalyzeAll failed', err);
        const message = err instanceof Error ? err.message : 'Error desconocido';
        setLastError(`No se pudo reanalizar: ${message}`);
        setReanalyzePhase(null);
        return { fallo: true, mensaje: mensajeDelServidor };
      } finally {
        setModoEnCurso(null);
      }
    },
    [reviewedDocumentId, huellaDelAnalizado]
  );

  /**
   * Toggle de "no es un error" en un problema.
   * Añade o quita su huella de la memoria de descartados.
   */
  const dismissProblem = useCallback((problem: Problem) => {
    const { id: problemId, textRef, relatedDoc, relatedDocId, relatedDocSays, huella } = problem;
    let isDismissing = false;

    setCrossDocProblems(prev => {
      const target = prev.find(p => p.id === problemId);
      if (!target) return prev;

      isDismissing = !target.dismissed;

      // Actualizar memoria de descartados
      if (textRef && relatedDoc) {
        const fp = makeDiscrepancyFingerprint(textRef, relatedDoc);
        if (isDismissing) {
          dismissedFingerprintsRef.current.add(fp);
        } else {
          dismissedFingerprintsRef.current.delete(fp);
        }

        // F-86 paso 3: las coordenadas, por si este descarte tiene que
        // sobrevivir. Solo si están COMPLETAS — un hallazgo de un análisis
        // anterior a d13e125f no trae `relatedDocId`, y sin él no hay
        // identidad posible. Se descarta en pantalla igualmente: perder la
        // memoria es peor que no poder guardarla.
        // ── LA RAMA TABULAR (F-94, ficha B) ──────────────────────────
        //
        // Se manda LA HUELLA QUE VINO CON EL HALLAZGO, no el texto de la
        // fila. La calculó el diff con la clave cruda de los dos lados y su
        // columna; aquí solo se devuelve. Mandar el texto sería atar el
        // juicio del usuario al orden de las filas y a columnas que no le
        // importaban — la identidad frágil que F-88 P2 impidió suprimiendo
        // el botón, y que ahora no hace falta impedir porque ya no se usa.
        if (reviewedDocumentId && huella) {
          void fetch('/api/findings/dismiss', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({
              documentId: reviewedDocumentId,
              tipo: 'tabular',
              huella,
              dismissed: isDismissing,
              ...alRestaurar(target, isDismissing),
            }),
          }).catch(() => { /* el descarte de sesión ya está aplicado */ });
        }

        if (relatedDocId && relatedDocSays) {
          if (isDismissing) {
            coordenadasDescartadasRef.current.set(fp, {
              existingDocumentId: relatedDocId,
              newDocSays: textRef,
              existingDocSays: relatedDocSays,
            });
          } else {
            coordenadasDescartadasRef.current.delete(fp);
          }

          // LA ENTRADA DIRECTA: solo cuando el documento en revisión ya existe.
          // Sin `await` a propósito — el usuario no debe esperar a la red para
          // ver tachado lo que acaba de marcar, y si la petición falla lo tiene
          // igualmente en pantalla durante la sesión.
          if (reviewedDocumentId) {
            void fetch('/api/findings/dismiss', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              credentials: 'include',
              body: JSON.stringify({
                documentId: reviewedDocumentId,
                existingDocumentId: relatedDocId,
                newDocSays: textRef,
                existingDocSays: relatedDocSays,
                dismissed: isDismissing,
                // 07/12/2026: al restaurar, las huellas de todos los descartes que lo reconocen (`al-restaurar.ts`).
                ...alRestaurar(target, isDismissing),
              }),
            }).catch(() => { /* el descarte de sesión ya está aplicado */ });
          }
        }
      }

      return prev.map(p => p.id === problemId ? { ...p, dismissed: isDismissing } : p);
    });

    return isDismissing;
  }, [reviewedDocumentId]);

  /** F-86 paso 3: lo que la indexación tiene que llevarse. Vacío en la bandeja,
   *  donde cada descarte ya se registró en el momento. */
  const coordenadasDescartadas = useCallback(
    (): CoordenadasDeDescarte[] => (reviewedDocumentId ? [] : [...coordenadasDescartadasRef.current.values()]),
    [reviewedDocumentId],
  );

  return { crossDocProblems, setCrossDocProblems, reanalyzeAll, reanalyzingAll, modoEnCurso, reanalyzePhase, lastError, dismissProblem, coordenadasDescartadas, stageFailureCount, limiteDeLongitud, noGuardado, selectionLimits, coberturaDeCandidatos, colaDelAnalisis, textoAnalizado, huellaDelAnalizado };
}
