'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { getCreditCost } from '@/lib/credits';
import { seleccionQueSigue } from './seleccion-que-sigue';
import type { CifrasDeLaCola } from '@/lib/analysis/frase-de-la-cola';

const MAX_SELECTION = 20;
const ANALYSIS_ENDPOINT = '/api/analyze-v2';

export interface ReviewAnalysisSummary {
  hasDetail: boolean;
  recommendation: 'INDEXAR' | 'REVISAR' | 'NO_INDEXAR' | null;
  analyzedAt: string;
  counts: {
    contradictions: number;
    contradictionsConfirmed: number;
    minorInconsistencies: number;
    duplicates: number;
    overlaps: number;
    styleProblems: number;
    /** Fase 2a/2b de los grupos: las contradicciones por problema y sin lo descartado (`cuenta-de-problemas.ts`).
     *  `null` sin el análisis; ausente si el servidor es anterior. */
    problems?: number | null;
    /** `false` si la cifra salió sin descontar descartes (el marcado falló en el servidor). */
    problemsMarked?: boolean;
  };
  /** 4b (22/12/2026): N, M y X de la cola del análisis guardado (`cifrasDeLaCola`); null sin la cola, ausente si el
   *  servidor es anterior. */
  cola?: CifrasDeLaCola | null;
}

export interface ReviewDocument {
  id: string;
  name: string;
  source: string;
  folder_path: string | null;
  folder_id: string | null;
  analysis_status: string;
  created_at: string;
  stagedPending: boolean;
  stagedGeneration: number | null;
  // F-12: el staged ya se analizo y el portero lo freno por hallazgos de corpus.
  stagedAnalyzed: boolean;
  // Contadores del analisis EXACTO que freno el staged (o null si pendiente).
  stagedAnalysis: ReviewAnalysisSummary | null;
  stagedAnalysisResultId: string | null;
  lastAnalysis: ReviewAnalysisSummary | null;
}

export interface ReviewFolderGroup {
  folderPath: string | null;
  documents: ReviewDocument[];
}

export function useReviewList() {
  const [documents, setDocuments] = useState<ReviewDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  // `enSilencio` (10/12/2026, al cerrar «Mejorar con IA»): sin el estado de carga, que quita la lista de la pantalla,
  // y sin vaciar la selección (`seleccionQueSigue`). Si falla, la lista de antes se queda y sólo lo dice la consola:
  // es la cifra que ya enseñaba la fila antes de existir esta recarga.
  // Devuelve la lista recién leída, o null si falló: quien reabre una ventana tras recargar la necesita ya (4c-3).
  const fetchList = useCallback(async (enSilencio = false): Promise<ReviewDocument[] | null> => {
    if (!enSilencio) {
      setLoading(true);
      setError(null);
    }
    try {
      const res = await fetch('/api/documents/review-list', {
        credentials: 'include',
      });
      if (!res.ok) {
        throw new Error(`Error ${res.status}`);
      }
      const data = await res.json();
      const docs: ReviewDocument[] = Array.isArray(data.documents) ? data.documents : [];
      setDocuments(docs);
      if (enSilencio) setSelectedIds((prev) => seleccionQueSigue(prev, docs.map((d) => d.id)));
      return docs;
    } catch (err) {
      console.error('[useReviewList] fetch:', err);
      if (enSilencio) return null;
      setError('No se pudo cargar la lista de documentos por revisar.');
      setDocuments([]);
      return null;
    } finally {
      if (!enSilencio) setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchList();
  }, [fetchList]);

  // Recarga y limpia la seleccion (nueva tanda desde cero).
  const refetch = useCallback(async () => {
    setSelectedIds(new Set());
    await fetchList();
  }, [fetchList]);

  // Recarga sin tocar la seleccion ni quitar la lista (al cerrar «Mejorar con IA»).
  const recargarEnSilencio = useCallback(() => fetchList(true), [fetchList]);

  // Agrupacion por carpeta (los de "/" o null van a un grupo folderPath: null).
  const groups = useMemo<ReviewFolderGroup[]>(() => {
    const byFolder = new Map<string, ReviewDocument[]>();
    const NO_FOLDER = '__NO_FOLDER__'; // clave interna para "sin carpeta"
    for (const doc of documents) {
      const raw = doc.folder_path;
      const key = !raw || raw === '/' ? NO_FOLDER : raw;
      const arr = byFolder.get(key);
      if (arr) arr.push(doc);
      else byFolder.set(key, [doc]);
    }
    const result: ReviewFolderGroup[] = [];
    for (const [key, docs] of byFolder) {
      result.push({ folderPath: key === NO_FOLDER ? null : key, documents: docs });
    }
    // "Sin carpeta" al final; el resto por nombre de carpeta.
    result.sort((a, b) => {
      if (a.folderPath === null) return 1;
      if (b.folderPath === null) return -1;
      return a.folderPath.localeCompare(b.folderPath);
    });
    return result;
  }, [documents]);

  const limitReached = selectedIds.size >= MAX_SELECTION;

  const toggleDocument = useCallback((id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else if (next.size < MAX_SELECTION) {
        next.add(id);
      }
      return next;
    });
  }, []);

  // Selecciona todos los de una carpeta hasta agotar el limite global.
  const toggleFolder = useCallback(
    (folderPath: string | null) => {
      setSelectedIds((prev) => {
        const group = groups.find((g) => g.folderPath === folderPath);
        if (!group) return prev;
        const groupIds = group.documents.map((d) => d.id);
        const allSelected = groupIds.every((id) => prev.has(id));
        const next = new Set(prev);
        if (allSelected) {
          // Deseleccionar la carpeta entera.
          for (const id of groupIds) next.delete(id);
        } else {
          // Seleccionar hasta el limite.
          for (const id of groupIds) {
            if (next.size >= MAX_SELECTION) break;
            next.add(id);
          }
        }
        return next;
      });
    },
    [groups],
  );

  // Selecciona los primeros MAX_SELECTION de toda la lista (o deselecciona todo).
  const toggleAll = useCallback(() => {
    setSelectedIds((prev) => {
      if (prev.size > 0) return new Set();
      const next = new Set<string>();
      for (const doc of documents) {
        if (next.size >= MAX_SELECTION) break;
        next.add(doc.id);
      }
      return next;
    });
  }, [documents]);

  /**
   * Los documentos seleccionados, en el orden de la lista.
   *
   * ⚠️ VIVE AQUÍ Y NO EN LA PÁGINA porque ya hay DOS consumidores —la tanda de
   * análisis y la de indexado— y el segundo iba a copiar el `flatMap().filter()`
   * del primero. Dos derivaciones de «quién está seleccionado» coinciden
   * siempre… hasta que una de las dos aprenda a saltarse algo.
   */
  const selectedDocs = useMemo(
    () => groups.flatMap((g) => g.documents).filter((d) => selectedIds.has(d.id)),
    [groups, selectedIds],
  );

  const selectedCount = selectedIds.size;
  const estimatedCost = selectedCount * getCreditCost(ANALYSIS_ENDPOINT, false);
  // F-71 paso 2: getCreditCost ya sabe el coste exhaustivo (30); solo habia
  // que pedirselo con isExhaustive=true en vez de hardcodear un numero.
  const exhaustiveCost = selectedCount * getCreditCost(ANALYSIS_ENDPOINT, true);
  const totalPending = documents.length;

  return {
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
    maxSelection: MAX_SELECTION,
    toggleDocument,
    toggleFolder,
    toggleAll,
    refetch,
    recargarEnSilencio,
  };
}
