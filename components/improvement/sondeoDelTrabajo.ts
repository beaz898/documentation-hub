// ============================================================
// Polling interno (no usa el hook porque estamos dentro de un hook)
// ============================================================
//
// Movido tal cual desde `useCrossDocAnalysis.ts` el 07/12/2026, para que el hook no pase de 400 líneas con el botón
// del rápido. No cambia nada de lo que hace.

/** Intervalo de polling en ms. */
const POLL_INTERVAL = 5000;

/** Tiempo máximo de espera en ms (10 minutos). */
const MAX_POLL_WAIT = 600_000;

export interface JobStatus {
  id: string;
  status: 'pending' | 'processing' | 'completed' | 'completed_with_errors' | 'failed';
  result: Record<string, unknown> | null;
  /** B.143: `false` si el worker no pudo guardar el resultado. AUSENTE = se
   *  asume guardado (ver `guardadoDeJob`). UNO DE LOS DOS CONSUMIDORES DE
   *  POLLING — el otro es el de `useCrossDocAnalysis`, y los dos tienen que
   *  recogerlo o el aviso existiria por un camino y no por el otro. */
  guardado?: boolean;
  errorMessage: string | null;
}

export async function pollJobUntilDone(
  jobId: string,
  onProgress?: (status: JobStatus['status'], elapsed: number) => void,
): Promise<JobStatus> {
  const start = Date.now();

  while (true) {
    const elapsed = Date.now() - start;
    if (elapsed > MAX_POLL_WAIT) {
      throw new Error('El reanálisis ha superado el tiempo máximo de espera.');
    }

    try {
      const res = await fetch(`/api/analysis-jobs/${jobId}`, {
        credentials: 'include',
      });

      if (!res.ok) {
        throw new Error(`Error consultando estado (HTTP ${res.status})`);
      }

      const job: JobStatus = await res.json();

      // F-71: incompleto también termina el polling; el aviso va en el result.
      if (job.status === 'completed' || job.status === 'completed_with_errors') return job;
      if (job.status === 'failed') {
        throw new Error(job.errorMessage || 'El reanálisis falló.');
      }

      onProgress?.(job.status, elapsed);
    } catch (err) {
      const message = err instanceof Error ? err.message : '';
      if (message.includes('tiempo máximo') || message.includes('falló')) throw err;
      console.warn('[useCrossDocAnalysis] Error transitorio en polling:', message);
    }

    await new Promise(r => setTimeout(r, POLL_INTERVAL));
  }
}
