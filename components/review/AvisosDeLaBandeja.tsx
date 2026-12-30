import type { CSSProperties, ReactNode } from 'react';
import type { ReviewAnalysisSummary } from '@/hooks/review/useReviewAnalysis';
import type { ResumenDeIndexado } from '@/hooks/review/useIndexarSeleccion';

const COLORES = {
  bueno: { background: '#dcfce7', color: '#166534' },
  aviso: { background: '#fef3c7', color: '#92400e' },
  info: { background: '#dbeafe', color: '#1e40af' },
} as const;

function Caja({ tono, children }: { tono: keyof typeof COLORES; children: ReactNode }) {
  const estilo: CSSProperties = {
    marginBottom: 16, padding: '10px 12px', borderRadius: 8, fontSize: 12, border: '0.5px solid var(--border)', ...COLORES[tono],
  };
  return <div style={estilo}>{children}</div>;
}

function Lista({ de }: { de: ReadonlyArray<{ documentId: string; documentName: string; message: string }> }) {
  if (de.length === 0) return null;
  return (
    <ul style={{ margin: '6px 0 0', paddingLeft: 18 }}>
      {de.map((e) => <li key={e.documentId}>{e.documentName}: {e.message}</li>)}
    </ul>
  );
}

/** Los avisos de la bandeja (4c-3, 23/12/2026). Salen también con la lista vacía: activar la última versión la vacía. */
export default function AvisosDeLaBandeja({ error, activada, analisis, indexado }: {
  error: string | null;
  /** Algo ha salido bien con una versión nueva: se ha activado (sola o a mano) o se ha descartado. */
  activada: string | null;
  analisis: ReviewAnalysisSummary | null;
  indexado: ResumenDeIndexado | null;
}) {
  const bloqueados = analisis?.blocked ?? 0;
  return (
    <>
      {error && <Caja tono="aviso">{error}</Caja>}
      {activada && <Caja tono="bueno">{activada}</Caja>}

      {analisis && (
        <Caja tono={analisis.failed > 0 || analisis.sinActivar.length > 0 ? 'aviso' : bloqueados > 0 ? 'info' : 'bueno'}>
          {analisis.analyzed} analizado{analisis.analyzed === 1 ? '' : 's'}
          {analisis.failed > 0 && `, ${analisis.failed} con error`}
          {bloqueados > 0 && `, ${bloqueados} sin analizar (hay un análisis en curso)`}
          {/* F-71 paso 2: incompleto NO es error — el análisis existe y sus
              créditos se devolvieron. Se dice aparte, como blocked. */}
          {analisis.incomplete > 0 && `, ${analisis.incomplete} incompleto${analisis.incomplete === 1 ? '' : 's'} (fallaron etapas; no se cobraron)`}
          {bloqueados > 0 && (
            <div style={{ marginTop: 4 }}>{analisis.errors.find((e) => e.blocked)?.message}</div>
          )}
          <Lista de={analisis.errors.filter((e) => !e.blocked)} />
          {/* Lo que dice el servidor de cada versión nueva que no se ha activado. */}
          <Lista de={analisis.sinActivar} />
        </Caja>
      )}

      {/* Resultado de la tanda de indexado. Mismo formato que el del análisis a propósito: la pantalla tiene dos tandas y
          no debe obligar a leerlas de dos maneras distintas. */}
      {indexado && (
        <Caja tono={indexado.fallidos > 0 ? 'aviso' : 'bueno'}>
          {indexado.indexados} añadido{indexado.indexados === 1 ? '' : 's'} al corpus
          {/* Los que fallaron siguen en la bandeja: no hay nada que recuperar, sólo que volver a pulsar. */}
          {indexado.fallidos > 0 && `, ${indexado.fallidos} con error (siguen en la bandeja)`}
          <Lista de={indexado.errores} />
        </Caja>
      )}
    </>
  );
}
