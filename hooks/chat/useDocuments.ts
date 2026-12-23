'use client';

import { useState, useCallback } from 'react';
import { tieneOriginalEnLaNube } from '@/lib/documents/origen-en-la-nube';
import { homonimoParaReemplazar } from '@/lib/documents/nombre-corregido';
import { createClient } from '@/lib/supabase';
import { useJobPolling } from './useJobPolling';
import { anadirSolo } from './limpio-de-la-respuesta';
import { seguirEnElChat } from './seguir-en-el-chat';
import type { SessionInfo, Document, Message, PendingAnalysis, ImprovementTarget } from './types';
import type { CambioEnElCorpus } from '@/lib/chat/aviso-de-corpus-cambiado';

export function useDocuments(
  session: SessionInfo | null,
  addMessage: (msg: Message) => void,
  loadCredits: () => Promise<void>,
  releaseLock: () => Promise<void>,
  // B.221: se PREGUNTA a useChat si hay que avisar; la condicion no se recalcula aqui.
  avisarDelCorpus: (cambio: CambioEnElCorpus) => void,
) {
  const [documents, setDocuments] = useState<Document[]>([]);
  const [docsLoading, setDocsLoading] = useState(true);
  const [pendingAnalysis, setPendingAnalysis] = useState<PendingAnalysis | null>(null);
  const [improvementTarget, setImprovementTarget] = useState<ImprovementTarget | null>(null);
  const [improvementLoading, setImprovementLoading] = useState(false);
  const [analysisProgress, setAnalysisProgress] = useState(0);
  const [analysisPhase, setAnalysisPhase] = useState('');
  const supabase = createClient();
  const { pollJob } = useJobPolling();

  const loadDocuments = useCallback(async () => {
    if (!session) return;
    setDocsLoading(true);
    try {
      const res = await fetch('/api/documents', { credentials: 'include' });
      if (res.ok) {
        const data = await res.json();
        setDocuments(data.documents || []);
      }
    } catch (err) { console.error('Error loading documents:', err); }
    finally { setDocsLoading(false); }
  }, [session]);

  /** `true` sólo si el documento ha entrado en el corpus. */
  async function indexDocument(
    storagePath: string,
    fileName: string,
    fileSize: number,
    force = false,
    analysisStatus: 'analizado' | 'pendiente' = 'pendiente',
    ref?: string,
  ): Promise<boolean> {
    if (!session) return false;
    const res = await fetch('/api/ingest', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      // B.204 — `ref` es lo que el servidor usa para LEER; `storagePath` viaja
      // durante la ventana de lectura dual y se retira en el commit 4.
      body: JSON.stringify({ ref, storagePath, fileName, fileSize, force, analysisStatus }),
    });

    if (res.status === 409) {
      const data = await res.json();
      if (data.collision) {
        const confirmed = window.confirm(
          `Ya existe un documento manual llamado "${fileName}".\n\n` +
          `¿Quieres reemplazarlo por el nuevo?\n\n` +
          `(Los documentos de Google Drive con el mismo nombre NO se tocarán.)`
        );
        if (confirmed) {
          return indexDocument(storagePath, fileName, fileSize, true, analysisStatus, ref);
        } else {
          await supabase.storage.from('documents').remove([storagePath]);
          addMessage({ id: crypto.randomUUID(), role: 'assistant', content: `**${fileName}** descartado. No se ha añadido al corpus.` });
          await releaseLock();
          return false;
        }
      }
    }

    if (!res.ok) {
      const data = await res.json();
      await supabase.storage.from('documents').remove([storagePath]);
      addMessage({ id: crypto.randomUUID(), role: 'error', content: data.error || 'Error procesando' });
      await releaseLock();
      return false;
    }
    const data = await res.json();
    addMessage({
      id: crypto.randomUUID(), role: 'assistant',
      content: data.replaced
        ? `Documento **${data.document.name}** actualizado (${data.document.chunks} fragmentos).`
        : `Documento **${data.document.name}** indexado (${data.document.chunks} fragmentos).`,
    });
    avisarDelCorpus(data.replaced
      ? { forma: 'reemplazado', nombre: data.document.name }
      : { forma: 'anadido', nombre: data.document.name });
    await loadDocuments();
    await releaseLock();
    return true;
  }

  async function handleUpload(file: File) {
    if (!session) return;

    setAnalysisProgress(5);
    setAnalysisPhase('Subiendo documento...');

    // ⚠️ B.204 commit 3 — LA RUTA YA NO LA INVENTA EL CLIENTE. Antes esta línea
    // era `${session.user.id}/${Date.now()}-${file.name}`: el cliente componía
    // la ruta, la mandaba en el cuerpo, y tres endpoints se la creían. Ahora se
    // PIDE AUTORIZACIÓN y el servidor devuelve dónde subir y una `ref` firmada
    // que es lo único que esos tres aceptan para leer.
    //
    // ⚠️ Y VA ANTES DE LA SUBIDA A PROPÓSITO: si la autorización falla, no se ha
    // subido nada y no queda ningún temporal huérfano. Al revés dejaría basura
    // cada vez que fallara.
    let ref: string;
    let storagePath: string;
    try {
      const authRes = await fetch('/api/subidas/autorizar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ fileName: file.name }),
      });
      if (!authRes.ok) {
        const err = await authRes.json().catch(() => ({}));
        throw new Error(err.error || `Error ${authRes.status}`);
      }
      const auth = await authRes.json();
      ref = auth.ref;
      storagePath = auth.ruta;
    } catch (err) {
      setAnalysisProgress(0);
      setAnalysisPhase('');
      addMessage({
        id: crypto.randomUUID(), role: 'error',
        content: `No se pudo autorizar la subida: ${err instanceof Error ? err.message : 'error desconocido'}`,
      });
      await releaseLock();
      throw err instanceof Error ? err : new Error('Error autorizando la subida');
    }

    const { error: uploadError } = await supabase.storage.from('documents').upload(storagePath, file);

    if (uploadError) {
      setAnalysisProgress(0);
      setAnalysisPhase('');
      addMessage({ id: crypto.randomUUID(), role: 'error', content: `Error subiendo archivo: ${uploadError.message}` });
      await releaseLock();
      throw new Error(uploadError.message);
    }

    setAnalysisProgress(15);
    setAnalysisPhase('Analizando documento...');

    let analysisCompleted = false;
    let currentProgress = 15;
    const progressInterval = setInterval(() => {
      currentProgress += 1;
      if (currentProgress >= 30 && currentProgress < 35) setAnalysisPhase(documents.length > 0 ? 'Comparando con el corpus...' : 'Revisando estilo y calidad...');
      if (currentProgress >= 75 && currentProgress < 80) setAnalysisPhase('Generando informe...');
      if (currentProgress >= 92) { clearInterval(progressInterval); return; }
      setAnalysisProgress(currentProgress);
    }, 350);

    try {
      const analyzeRes = await fetch('/api/analyze-v2', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ ref, storagePath, fileName: file.name }),
      });

      clearInterval(progressInterval);

      if (analyzeRes.ok) {
        analysisCompleted = true;
        const analyzeData = await analyzeRes.json();
        setAnalysisProgress(95);
        setAnalysisPhase('Análisis completado');

        // 4a: con documentos con indicios sin comparar, nada se añade solo (`anadirSolo`).
        if (!anadirSolo(analyzeData)) {
          await new Promise(r => setTimeout(r, 500));
          setAnalysisProgress(100);
          await new Promise(r => setTimeout(r, 300));
          setAnalysisProgress(0);
          setAnalysisPhase('');

          setPendingAnalysis({
            fileName: file.name, storagePath, ref, fileSize: file.size,
            analysis: analyzeData.analysis, documentSources: analyzeData.documentSources,
            // Del SOBRE, no de `analysis`: es el estado del guardado, no del
            // análisis. Esta tubería ya ha perdido campos en tránsito, y por eso
            // se recoge en la misma línea en que nace.
            guardado: analyzeData.guardado,
          });
          loadCredits();
          return;
        } else {
          setAnalysisProgress(100);
          setAnalysisPhase('Sin problemas detectados');
          await new Promise(r => setTimeout(r, 500));
          setAnalysisProgress(0);
          setAnalysisPhase('');
          addMessage({ id: crypto.randomUUID(), role: 'assistant', content: `Análisis completado: sin problemas. Añadiendo al corpus...` });
          loadCredits();
        }
      } else {
        clearInterval(progressInterval);
        setAnalysisProgress(0);
        setAnalysisPhase('');

        const datos = await analyzeRes.json().catch(() => ({} as { error?: string }));

        // ⚠️ B.204 commit 4 — UN 403 AQUÍ NO ES «no se pudo analizar»: ES QUE LA
        // SUBIDA NO VALE, y seguir a indexar sería chocar otra vez contra el
        // mismo 403 después de haberle prometido al usuario que se añadía.
        //
        // Hasta hoy esta rama TIRABA el mensaje del servidor y pintaba uno fijo
        // que culpaba a «duplicados/contradicciones» — mudo y además falso para
        // los dos casos que el commit 4 puede provocar: una pestaña cargada
        // antes del commit 3, y una ref de más de dos horas. El servidor ya sabe
        // cuál de los dos es y lo dice; aquí solo había que dejarlo pasar.
        if (analyzeRes.status === 403) {
          addMessage({
            id: crypto.randomUUID(),
            role: 'error',
            content: datos.error || 'La subida ya no es válida. Recarga la página y vuelve a subir el documento.',
          });
          await releaseLock();
          return;
        }

        addMessage({
          id: crypto.randomUUID(),
          role: 'error',
          content: 'No se pudo analizar el documento (duplicados/contradicciones). Se añadirá al corpus sin análisis previo.',
        });
      }
    } catch (e) {
      clearInterval(progressInterval);
      setAnalysisProgress(0);
      setAnalysisPhase('');
      console.error('Analysis failed:', e);
      addMessage({
        id: crypto.randomUUID(),
        role: 'error',
        content: 'No se pudo analizar el documento (error de conexión). Se añadirá al corpus sin análisis previo.',
      });
    }

    setAnalysisProgress(0);
    setAnalysisPhase('');
    await indexDocument(storagePath, file.name, file.size, false, analysisCompleted ? 'analizado' : 'pendiente', ref);
  }

  async function handleAnalysisConfirm() {
    if (!pendingAnalysis) return;
    const { storagePath, ref, fileName, fileSize } = pendingAnalysis;
    setPendingAnalysis(null);
    await indexDocument(storagePath, fileName, fileSize, false, 'analizado', ref);
  }

  async function handleAnalysisCancel() {
    if (!pendingAnalysis) return;
    await supabase.storage.from('documents').remove([pendingAnalysis.storagePath]);
    addMessage({ id: crypto.randomUUID(), role: 'assistant', content: `**${pendingAnalysis.fileName}** descartado. No se ha añadido al corpus.` });
    setPendingAnalysis(null);
    await releaseLock();
  }

  async function handleAnalysisImprove() {
    if (!pendingAnalysis || !session) return;
    const { storagePath, ref, fileName, analysis, documentSources } = pendingAnalysis;
    setImprovementLoading(true);
    try {
      const res = await fetch('/api/extract-text', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ ref, storagePath, fileName }),
      });
      if (!res.ok) {
        const err = await res.json();
        addMessage({ id: crypto.randomUUID(), role: 'error', content: `No se pudo abrir el modo mejora: ${err.error}` });
        return;
      }
      const data = await res.json();
      // ⚠️ B.202 — EL HOMONIMO QUE SE PUEDE REEMPLAZAR NO PUEDE TENER ORIGINAL
      // EN LA NUBE. Aquí decía `d.source !== 'google_drive'`: una lista
      // explícita a la que le faltaba `onedrive`, así que un documento de
      // OneDrive con el mismo nombre SÍ se ofrecía como reemplazable y el
      // servidor lo rechazaba después con un 409. Es el mismo fallo-abierto de
      // F-15 que B.202 retiró del servidor, vivo en el cliente.
      //
      // Se pregunta con la MISMA función que el veto: un proveedor nuevo queda
      // fuera el día uno sin que nadie tenga que añadirlo a ninguna lista.
      // ⚠️ B.218 — SE PREGUNTA POR LOS DOS NOMBRES, no sólo por el de entrada.
      // Hasta el 14/09/2026 esto buscaba `d.name === fileName` y el servidor
      // chocaba contra `fileName (corregido <hoy>)`: dos nombres distintos
      // siempre, así que para el documento que de verdad iba a chocar el diálogo
      // NO PODÍA SALIR. No fallaba el dato —el corregido está en esta misma
      // lista— fallaba la pregunta.
      //
      // El criterio (c) vive en `nombre-corregido.ts` y aquí sólo se le
      // pregunta, con el filtro de lo reemplazable DENTRO para que no quede a un
      // descuido de distancia.
      const existing = homonimoParaReemplazar(
        documents,
        fileName,
        new Date(),
        d => !tieneOriginalEnLaNube(d),
      );

      // 18/12/2026 (arquitecto, 10:15, punto 5): el análisis va ENTERO, también las contradicciones del rápido. Hasta hoy
      // se quitaban aquí (desde el 04/05/2026), y el modal las enseñaba igual tras «Reanalizar» rápido y desde la bandeja:
      // «No es error» se guarda en pantalla y viaja al indexar (`useIndexing`), y «Solventar» va al chat de mejora.
      setImprovementTarget({
        fileName, storagePath, ref, initialText: data.text,
        analysis, documentSources,
        existingDocWithSameName: existing ? { id: existing.id, name: existing.name } : null,
      });
      setPendingAnalysis(null);
    } catch {
      addMessage({ id: crypto.randomUUID(), role: 'error', content: 'Error de conexión al abrir el modo mejora.' });
    } finally {
      setImprovementLoading(false);
    }
  }

  async function handleExhaustiveAnalysis() {
    if (!pendingAnalysis || !session) return;
    const { storagePath, ref, fileName, fileSize } = pendingAnalysis;
    const savedDocumentSources = pendingAnalysis.documentSources;
    const savedAnalysis = pendingAnalysis.analysis;
    setPendingAnalysis(null);

    setAnalysisProgress(5);
    setAnalysisPhase('Enviando análisis exhaustivo...');

    try {
      const analyzeRes = await fetch('/api/analyze-v2', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ ref, storagePath, fileName, exhaustive: true }),
      });

      if (!analyzeRes.ok) {
        setAnalysisProgress(0);
        setAnalysisPhase('');
        const errData = await analyzeRes.json().catch(() => ({ error: 'Error desconocido' }));
        addMessage({ id: crypto.randomUUID(), role: 'error', content: `Error en análisis exhaustivo: ${errData.error || `Error ${analyzeRes.status}`}` });
        setPendingAnalysis({ fileName, storagePath, ref, fileSize, analysis: savedAnalysis, documentSources: savedDocumentSources });
        return;
      }

      const analyzeData = await analyzeRes.json();

      if (analyzeData.async && analyzeData.jobId) {
        // ── Análisis asíncrono: polling hasta que termine ──────
        setAnalysisProgress(10);
        setAnalysisPhase('Análisis exhaustivo en curso...');

        const job = await pollJob(
          analyzeData.jobId,
          (status, elapsed) => {
            const seconds = Math.floor(elapsed / 1000);

            // 'pending' = encolado, el worker aun no lo ha tocado. Puede pasar cuando
            // otro analisis de la misma organizacion esta en curso (veto por org).
            // No mentir diciendo que se esta analizando.
            if (status === 'pending') {
              setAnalysisProgress(5);
              setAnalysisPhase('En cola: hay otro análisis en curso. Empezará en cuanto termine.');
              return;
            }

            // Progreso simulado basado en el tiempo transcurrido
            const simulatedProgress = Math.min(90, 10 + seconds);
            setAnalysisProgress(simulatedProgress);

            if (seconds < 15) setAnalysisPhase('Analizando todos los fragmentos...');
            else if (seconds < 40) setAnalysisPhase('Comparando contra el corpus...');
            else if (seconds < 70) setAnalysisPhase('Verificando contradicciones...');
            else setAnalysisPhase('Generando informe exhaustivo...');
          },
        );

        // Job completado
        setAnalysisProgress(95);
        setAnalysisPhase('Análisis exhaustivo completado');
        await new Promise(r => setTimeout(r, 500));
        setAnalysisProgress(100);
        await new Promise(r => setTimeout(r, 300));
        setAnalysisProgress(0);
        setAnalysisPhase('');

        const result = job.result as Record<string, unknown> | null;
        if (result) {
          setPendingAnalysis({
            fileName, storagePath, ref, fileSize,
            analysis: result as PendingAnalysis['analysis'],
            documentSources: (result.documentSources as PendingAnalysis['documentSources']) ?? savedDocumentSources,
            // B.143: del SOBRE del job, no de `result` —que es el analisis—.
            // Sin esta linea el exhaustivo, que cuesta 30 creditos, seria el
            // unico camino sin aviso.
            guardado: job.guardado,
          });
        } else {
          addMessage({ id: crypto.randomUUID(), role: 'error', content: 'El análisis terminó pero no devolvió resultados.' });
          setPendingAnalysis({ fileName, storagePath, ref, fileSize, analysis: savedAnalysis, documentSources: savedDocumentSources });
        }
        loadCredits();
      } else {
        // Respuesta síncrona (fallback, no debería pasar con exhaustivo)
        setAnalysisProgress(95);
        setAnalysisPhase('Análisis exhaustivo completado');
        await new Promise(r => setTimeout(r, 500));
        setAnalysisProgress(100);
        await new Promise(r => setTimeout(r, 300));
        setAnalysisProgress(0);
        setAnalysisPhase('');

        setPendingAnalysis({
          fileName, storagePath, ref, fileSize,
          analysis: analyzeData.analysis,
          documentSources: analyzeData.documentSources ?? savedDocumentSources,
        });
        loadCredits();
      }
    } catch (err) {
      setAnalysisProgress(0);
      setAnalysisPhase('');
      const message = err instanceof Error ? err.message : 'Error de conexión';
      addMessage({ id: crypto.randomUUID(), role: 'error', content: `Error en análisis exhaustivo: ${message}` });
      setPendingAnalysis({ fileName, storagePath, ref, fileSize, analysis: savedAnalysis, documentSources: savedDocumentSources });
    }
  }

  /** 4c-2 (23/12/2026): la tanda siguiente de la cola, desde la ventana de resultados (`seguir-en-el-chat.ts`). */
  async function handleSeguirComparando() {
    if (!pendingAnalysis || !session) return;
    const antes = pendingAnalysis;
    setPendingAnalysis(null);
    // Mientras compara, la barra avanza sola hasta 92, como en la subida.
    const avance = setInterval(() => setAnalysisProgress(p => (p > 0 && p < 92 ? p + 1 : p)), 700);
    try {
      await seguirEnElChat(antes, {
        pedir: cuerpo => fetch('/api/analyze-v2', {
          method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'include', body: JSON.stringify(cuerpo),
        }),
        anadir: p => indexDocument(p.storagePath, p.fileName, p.fileSize, false, 'analizado', p.ref),
        mostrarVentana: setPendingAnalysis,
        decir: (role, content) => addMessage({ id: crypto.randomUUID(), role, content }),
        progreso: (porcentaje, fase) => { setAnalysisProgress(porcentaje); setAnalysisPhase(fase); },
        recargarCreditos: () => { void loadCredits(); },
      });
    } finally {
      clearInterval(avance);
    }
  }

  async function handleImprovementClose() {
    if (!improvementTarget) return;
    const path = improvementTarget.storagePath;
    const name = improvementTarget.fileName;
    setImprovementTarget(null);

    if (path) {
      // Subida manual: el archivo temporal sigue en Storage y el documento NO está en el corpus.
      try { await supabase.storage.from('documents').remove([path]); } catch { /* ignore */ }
      addMessage({ id: crypto.randomUUID(), role: 'assistant', content: `**${name}** descartado. No se ha añadido al corpus.` });
    } else {
      // Documento ya indexado (bandeja de revisión): no hay archivo temporal que borrar
      // y el documento SIGUE en el corpus. Solo se cerró el modal.
      addMessage({ id: crypto.randomUUID(), role: 'assistant', content: `Se cerró la mejora de **${name}**. El documento sigue en el corpus, sin cambios.` });
    }
    await releaseLock();
  }

  async function handleImprovementIndexed(finalName: string, wasReplaced: boolean) {
    setImprovementTarget(null);
    addMessage({
      id: crypto.randomUUID(), role: 'assistant',
      content: wasReplaced
        ? `Versión corregida indexada, reemplazando el documento original **${finalName}**.`
        : `Versión corregida indexada como **${finalName}**.`,
    });
    avisarDelCorpus(wasReplaced
      ? { forma: 'reemplazado', nombre: finalName }
      : { forma: 'anadido', nombre: finalName });
    await loadDocuments();
    await releaseLock();
  }

  async function handleDelete(id: string) {
    if (!session) return;
    const res = await fetch(`/api/documents?id=${id}`, { method: 'DELETE', credentials: 'include' });
    if (!res.ok) { const d = await res.json(); throw new Error(d.error || 'Error'); }
    // B.221 — y este camino era el UNICO MUDO: borraba, recargaba la lista y no
    // escribia ni un mensaje. Es justo el caso del director.
    const borrado = documents.find(doc => doc.id === id);
    if (borrado) avisarDelCorpus({ forma: 'borrado', nombre: borrado.name });
    await loadDocuments();
  }

  return {
    documents, docsLoading, loadDocuments,
    pendingAnalysis, improvementTarget, improvementLoading,
    analysisProgress, analysisPhase,
    handleUpload, handleDelete,
    handleAnalysisConfirm, handleAnalysisCancel, handleAnalysisImprove, handleExhaustiveAnalysis, handleSeguirComparando,
    handleImprovementClose, handleImprovementIndexed,
  };
}
