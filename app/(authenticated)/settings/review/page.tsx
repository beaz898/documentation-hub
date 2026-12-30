'use client';

import { useState } from 'react';
import { useVisualViewportHeight } from '@/hooks/useVisualViewportHeight';
import { useAccount } from '@/contexts/AccountContext';
import { useReviewList } from '@/hooks/review/useReviewList';
import type { ReviewDocument } from '@/hooks/review/useReviewList';
import { useReviewAnalysis } from '@/hooks/review/useReviewAnalysis';
import { useIndexarSeleccion } from '@/hooks/review/useIndexarSeleccion';
import { comoReabrir, seguirEnLaBandeja } from '@/hooks/review/seguir-en-la-bandeja';
import { mensajeDeActivadaAMano, mensajeDeDescartada } from '@/hooks/review/avisos-de-la-decision';
import { FASE_DE_SEGUIR } from '@/hooks/chat/seguir-en-el-chat';
import { seleccionIndexable } from '@/lib/documents/seleccion-indexable';
import AnalysisModal from '@/components/AnalysisModal';
import ImprovementModal from '@/components/ImprovementModal';
import ReviewFolderGroup from '@/components/review/ReviewFolderGroup';
import ReviewSelectionBar from '@/components/review/ReviewSelectionBar';
import AvisosDeLaBandeja from '@/components/review/AvisosDeLaBandeja';
import FeedbackButton from '@/components/feedback/FeedbackButton';
import { uploadLockMessage } from '@/lib/upload-lock-message';

export default function ReviewPage() {
  const vvHeight = useVisualViewportHeight();
  const { credits, refresh: recargarCreditos } = useAccount();
  const {
    groups,
    loading,
    error,
    selectedIds,
    selectedDocs,
    selectedCount,
    estimatedCost,
    exhaustiveCost,
    limitReached,
    totalPending,
    maxSelection,
    toggleDocument,
    toggleFolder,
    toggleAll,
    refetch, recargarEnSilencio,
  } = useReviewList();

  const creditsRemaining = credits?.remaining ?? null;
  // F-71 paso 2: espejo del veto del endpoint (analyze-v2/route.ts:141,
  // 'plan === free'). No hay feature hasExhaustive en PLAN_FEATURES; mientras
  // no la haya, comparar el plan es lo unico que evita ofrecer el boton a
  // quien recibiria un 403. null mientras el resumen de cuenta carga.
  const planAllowsExhaustive = credits ? credits.plan !== 'free' : null;

  const { analyze, analyzing, progress, summary, clearSummary } = useReviewAnalysis();
  const {
    indexar,
    indexando,
    progreso: progresoIndexado,
    resumen: resumenIndexado,
    limpiarResumen: limpiarResumenIndexado,
  } = useIndexarSeleccion();

  // Modal de revision: documento abierto y su analisis guardado.
  const [reviewDoc, setReviewDoc] = useState<{ id: string; name: string } | null>(null);
  const [reviewAnalysis, setReviewAnalysis] = useState<Record<string, unknown> | null>(null);
  const [loadingAnalysis, setLoadingAnalysis] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [reviewStagedDecision, setReviewStagedDecision] = useState(false);
  // 23/12/2026: el id del análisis que enseña la ventana. Aprobar una versión lo exige (`aprobacion-a-mano.ts`).
  const [reviewAnalysisId, setReviewAnalysisId] = useState<string | null>(null);
  const [siguiendo, setSiguiendo] = useState(false);
  const [activada, setActivada] = useState<string | null>(null);

  // Modal de mejora abierto desde la bandeja (el documento ya esta indexado).
  const [improveTarget, setImproveTarget] = useState<{
    id: string;
    name: string;
    text: string;
    analysis: Record<string, unknown>;
    /** B.202: lo contesta el servidor; aquí no se deriva nada. */
    tieneOriginalEnLaNube: boolean;
  } | null>(null);

  // Los avisos de lo último que se hizo. Se borran al empezar CUALQUIER otra cosa: el resumen de una tanda se quedaba debajo
  // del aviso nuevo y lo contradecía (arquitecto, 29/12/2026, 12:07, punto 2).
  const limpiarAvisos = () => {
    setActionError(null);
    setActivada(null);
    clearSummary();
    limpiarResumenIndexado();
  };

  const handleOpenDocument = async (doc: { id: string; name: string; tiene_original_en_la_nube?: boolean }) => {
    setActionError(null);
    setActivada(null);
    setReviewStagedDecision(false);
    setLoadingAnalysis(true);
    setReviewDoc(doc);
    setReviewAnalysis(null);
    setReviewAnalysisId(null);
    try {
      const res = await fetch(`/api/documents/${doc.id}/analysis`, {
        credentials: 'include',
      });
      if (!res.ok) throw new Error(`Error ${res.status}`);
      const data = await res.json();
      if (!data.analysis) {
        setActionError(
          'Este análisis es anterior y no guardó el detalle de las incidencias. Puedes reanalizar el documento para verlas.',
        );
        setReviewDoc(null);
        return;
      }
      setReviewAnalysis(data.analysis);
    } catch (err) {
      console.error('[review] cargar analisis:', err);
      setActionError('No se pudo cargar el análisis de este documento.');
      setReviewDoc(null);
    } finally {
      setLoadingAnalysis(false);
    }
  };

  const handleDecideDocument = async (doc: ReviewDocument) => {
    const resultId = doc.stagedAnalysisResultId;
    if (!resultId) {
      setActionError('No se encontró el análisis de la versión nueva de este documento.');
      return;
    }
    setActionError(null);
    setActivada(null);
    setLoadingAnalysis(true);
    setReviewStagedDecision(true);
    setReviewDoc({ id: doc.id, name: doc.name });
    setReviewAnalysis(null);
    setReviewAnalysisId(null);
    try {
      const res = await fetch(`/api/analysis-results/${resultId}`, {
        credentials: 'include',
      });
      if (!res.ok) throw new Error(`Error ${res.status}`);
      const data = await res.json();
      if (!data.analysis) {
        setActionError('El análisis de la versión nueva no guardó el detalle de las incidencias.');
        setReviewDoc(null);
        setReviewStagedDecision(false);
        return;
      }
      setReviewAnalysis(data.analysis);
      setReviewAnalysisId(data.analysisResultId ?? null);
    } catch (err) {
      console.error('[review] cargar analisis del staged:', err);
      setActionError('No se pudo cargar el análisis de la versión nueva.');
      setReviewDoc(null);
      setReviewStagedDecision(false);
    } finally {
      setLoadingAnalysis(false);
    }
  };

  const closeReviewModal = () => {
    setReviewDoc(null);
    setReviewAnalysis(null);
    setReviewAnalysisId(null);
    setReviewStagedDecision(false);
  };

  // 4c-3: la tanda siguiente de la cola (`seguir-en-la-bandeja.ts`). La ventana se esconde mientras tanto; si algo falla,
  // vuelve como estaba, con el aviso.
  const huellaDelAnalisis = typeof reviewAnalysis?.huellaDelAnalizado === 'string' ? reviewAnalysis.huellaDelAnalizado : null;
  const handleSeguir = async () => {
    if (!reviewDoc || !huellaDelAnalisis || siguiendo) return;
    const { id, name } = reviewDoc;
    limpiarAvisos();
    setSiguiendo(true);
    await seguirEnLaBandeja({ id, name, huella: huellaDelAnalisis }, {
      leerTexto: () => fetch(`/api/documents/${id}/text`, { credentials: 'include' }),
      pedir: (cuerpo) => fetch('/api/analyze-v2', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(cuerpo),
      }),
      cerrarYRecargar: async () => { closeReviewModal(); await recargarEnSilencio(); },
      recargarYReabrir: async () => {
        const lista = await recargarEnSilencio();
        if (!lista) setActionError('El análisis ha terminado, pero no se pudo recargar la lista. Recarga la página.');
        const doc = lista?.find((d) => d.id === id);
        const como = comoReabrir(doc);
        if (!doc || como === 'cerrar') closeReviewModal();
        else if (como === 'decidir') await handleDecideDocument(doc);
        else await handleOpenDocument(doc);
      },
      avisar: (texto, bueno) => { if (bueno) setActivada(texto); else setActionError(texto); },
    });
    setSiguiendo(false);
    void recargarCreditos();
  };

  const handleMarkAnalyzed = async () => {
    if (!reviewDoc) return;
    limpiarAvisos();
    try {
      const res = await fetch(`/api/documents/${reviewDoc.id}/mark-analyzed`, {
        method: 'POST',
        credentials: 'include',
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || `Error ${res.status}`);
      }
      closeReviewModal();
      await refetch();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'No se pudo marcar como analizado.');
    }
  };

  const handleRemoveDocument = async () => {
    if (!reviewDoc) return;
    limpiarAvisos();
    try {
      const res = await fetch(`/api/documents?id=${reviewDoc.id}`, {
        method: 'DELETE',
        credentials: 'include',
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        const lockMsg = uploadLockMessage(res.status, data);
        throw new Error(lockMsg ?? (data.error || `Error ${res.status}`));
      }
      closeReviewModal();
      await refetch();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'No se pudo quitar el documento.');
    }
  };

  // El fallo de activar o de descartar la versión nueva. Si ya no es la que se ve (409), se cierra la ventana y se refresca
  // la lista; el motivo lo pinta quien llama.
  const errorDeLaDecision = async (res: Response): Promise<Error> => {
    const data = await res.json().catch(() => ({}));
    if (data.errorType === 'version_no_revisada') {
      closeReviewModal();
      await recargarEnSilencio();
    }
    return new Error(data.error || `Error ${res.status}`);
  };

  // Activar la version nueva (F-11): mark-analyzed con approveStaged:true. El endpoint
  // dispara swapDocumentVectors (la generacion staged pasa a activa, la vieja se borra)
  // y rellena reviewed_at DESPUES del swap, que lo habia reseteado a NULL en su P2: el
  // humano SI reviso esta version, la aprobo con sus hallazgos a la vista. Por eso el
  // documento sale de la bandeja en vez de reaparecer.
  const handleApproveStaged = async () => {
    if (!reviewDoc) return;
    limpiarAvisos();
    try {
      const res = await fetch(`/api/documents/${reviewDoc.id}/mark-analyzed`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ approveStaged: true, analysisResultId: reviewAnalysisId }),
      });
      if (!res.ok) {
        throw await errorDeLaDecision(res);
      }
      closeReviewModal();
      setActivada(mensajeDeActivadaAMano(reviewDoc.name));
      await refetch();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'No se pudo activar la nueva versión.');
    }
  };

  // Descartar la version nueva (F-11): borra sus vectores y su fila staged. La version
  // activa (vieja) no se toca y sigue sirviendo el chat. Ademas sella el cerrojo del
  // sync (F-16 Q5), asi que la version rechazada no renace en el siguiente sync; si el
  // usuario edita el archivo en Drive, el ciclo empieza de nuevo con normalidad.
  const handleDiscardStaged = async () => {
    if (!reviewDoc) return;
    limpiarAvisos();
    try {
      const res = await fetch(`/api/documents/${reviewDoc.id}/discard-staged`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ analysisResultId: reviewAnalysisId }),
      });
      if (!res.ok) {
        throw await errorDeLaDecision(res);
      }
      closeReviewModal();
      setActivada(mensajeDeDescartada(reviewDoc.name));
      await refetch();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'No se pudo descartar la versión nueva.');
    }
  };

  const handleImprove = async () => {
    if (!reviewDoc || !reviewAnalysis) return;
    const doc = reviewDoc;
    const analysis = reviewAnalysis;
    setActionError(null);
    setLoadingAnalysis(true);
    closeReviewModal();
    try {
      const res = await fetch(`/api/documents/${doc.id}/text`, {
        credentials: 'include',
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || `Error ${res.status}`);
      }
      const data = await res.json();
      if (!data.text) throw new Error('El documento no tiene texto guardado.');
      setImproveTarget({
        id: doc.id, name: doc.name, text: data.text, analysis,
        tieneOriginalEnLaNube: Boolean(
          (doc as { tiene_original_en_la_nube?: boolean }).tiene_original_en_la_nube,
        ),
      });
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'No se pudo abrir el editor de mejora.',
      );
    } finally {
      setLoadingAnalysis(false);
    }
  };

  const runAnalysis = async (exhaustive: boolean) => {
    // La lista de seleccionados la da useReviewList: aqui no se vuelve a derivar.
    if (selectedDocs.length === 0) return;
    limpiarAvisos();
    await analyze(selectedDocs, { exhaustive });
    await refetch();
  };

  const handleAnalyze = () => runAnalysis(false);
  const handleAnalyzeExhaustive = () => runAnalysis(true);

  const handleIndexar = async () => {
    if (selectedDocs.length === 0) return;
    limpiarAvisos();
    await indexar(selectedDocs);
    await refetch();
  };

  return (
    <div style={{ height: vvHeight != null ? `${vvHeight}px` : '100dvh', overflowY: 'auto', display: 'flex', flexDirection: 'column' }}>
      {/* Cabecera */}
      <div
        style={{
          padding: '16px 20px 0',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
        }}
      >
        <div>
          <h1 style={{ fontSize: 18, fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>
            Bandeja de revisión
          </h1>
          <p style={{ fontSize: 13, color: '#6b7280', margin: '2px 0 0' }}>
            Documentos pendientes de analizar. Selecciona los que quieras revisar y analízalos.
          </p>
        </div>
        <FeedbackButton />
      </div>

      {/* Contenido */}
      <div style={{ padding: '16px 20px', flex: 1, display: 'flex', flexDirection: 'column' }}>
        {loading && (
          <div style={{ padding: '40px 0', textAlign: 'center', fontSize: 13, color: 'var(--text-muted)' }}>
            Cargando documentos...
          </div>
        )}

        {!loading && error && (
          <div style={{ padding: '24px 0', textAlign: 'center' }}>
            <p style={{ fontSize: 13, color: '#991b1b', marginBottom: 12 }}>{error}</p>
            <button
              onClick={() => refetch()}
              style={{
                padding: '8px 14px',
                borderRadius: 8,
                border: '0.5px solid var(--border)',
                background: 'var(--bg-secondary)',
                color: 'var(--text-primary)',
                fontSize: 12,
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              Reintentar
            </button>
          </div>
        )}

        {!loading && !error && (
          <AvisosDeLaBandeja error={actionError} activada={activada} analisis={summary} indexado={resumenIndexado} />
        )}

        {!loading && !error && totalPending === 0 && (
          <div style={{ padding: '48px 20px', textAlign: 'center' }}>
            <p style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-primary)', margin: 0 }}>
              No hay documentos por revisar
            </p>
            <p style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 6 }}>
              Todos tus documentos están analizados.
            </p>
          </div>
        )}

        {!loading && !error && totalPending > 0 && (
          <>
            {/* Controles superiores */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: 16,
              }}
            >
              <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                {totalPending} documento{totalPending === 1 ? '' : 's'} pendiente{totalPending === 1 ? '' : 's'}
              </span>
              <button
                onClick={() => toggleAll()}
                style={{
                  padding: '6px 12px',
                  borderRadius: 8,
                  border: '0.5px solid var(--border)',
                  background: 'var(--bg-secondary)',
                  color: 'var(--text-primary)',
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                {selectedCount > 0 ? 'Deseleccionar todo' : 'Seleccionar todo'}
              </button>
            </div>

            {/* Grupos por carpeta */}
            <div style={{ flex: 1 }}>
              {groups.map((group) => (
                <ReviewFolderGroup
                  key={group.folderPath ?? '__no_folder__'}
                  group={group}
                  selectedIds={selectedIds}
                  limitReached={limitReached}
                  onToggleDocument={toggleDocument}
                  onToggleFolder={toggleFolder}
                  onOpenDocument={handleOpenDocument}
                  onDecideDocument={handleDecideDocument}
                />
              ))}
            </div>

            <ReviewSelectionBar
              selectedCount={selectedCount}
              estimatedCost={estimatedCost}
              exhaustiveCost={exhaustiveCost}
              creditsRemaining={creditsRemaining}
              planAllowsExhaustive={planAllowsExhaustive}
              maxSelection={maxSelection}
              analyzing={analyzing}
              progress={progress}
              onAnalyze={handleAnalyze}
              onAnalyzeExhaustive={handleAnalyzeExhaustive}
              // El criterio se pregunta UNA vez, aquí, y la barra sólo lo pinta.
              // La fila le pregunta lo mismo para decidir si abre el modal.
              estadoIndexable={seleccionIndexable(selectedDocs)}
              indexando={indexando}
              progresoIndexado={progresoIndexado}
              onIndexar={handleIndexar}
            />
          </>
        )}
      </div>

      {(loadingAnalysis || siguiendo) && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'rgba(0,0,0,0.2)',
            fontSize: 13,
            color: '#fff',
            zIndex: 50,
          }}
        >
          {siguiendo ? FASE_DE_SEGUIR : 'Cargando análisis...'}
        </div>
      )}

      {reviewDoc && reviewAnalysis && !siguiendo && (
        <AnalysisModal
          fileName={reviewDoc.name}
          analysis={reviewAnalysis}
          mode="review"
          onConfirm={() => {}}
          onCancel={closeReviewModal}
          onImprove={handleImprove}
          onMarkAnalyzed={handleMarkAnalyzed}
          onRemove={handleRemoveDocument}
          stagedDecision={reviewStagedDecision}
          onApproveStaged={handleApproveStaged}
          onDiscardStaged={handleDiscardStaged}
          onSeguir={huellaDelAnalisis ? handleSeguir : undefined}
          aviso={actionError}
        />
      )}

      {improveTarget && (
        <ImprovementModal
          fileName={improveTarget.name}
          initialText={improveTarget.text}
          analysis={improveTarget.analysis as never}
          existingDocWithSameName={{ id: improveTarget.id, name: improveTarget.name }}
          tieneOriginalEnLaNube={improveTarget.tieneOriginalEnLaNube}
          // F-86 paso 3: la bandeja SÍ tiene el id del documento en revisión, así
          // que sus descartes se registran en el momento. El chat no lo pasa.
          reviewedDocumentId={improveTarget.id}
          onClose={() => { setImproveTarget(null); void recargarEnSilencio(); }}
          onIndexed={async () => {
            setImproveTarget(null);
            limpiarAvisos();
            await refetch();
          }}
        />
      )}
    </div>
  );
}
