'use client';

import { useTranslations } from 'next-intl';
import CollapsibleSection from '../CollapsibleSection';
import { contarProblemas } from '@/lib/analysis/cuenta-de-problemas';

// LAS CONTRADICCIONES DE LA VENTANA DEL ANÁLISIS (director, 10/12/2026, fase 3c). Sacado de `AnalysisModal.tsx` con el
// aspecto de siempre. Lo que cambia: la cifra es la de la bandeja y el modal (`contarProblemas`: por problema, sin las
// «posible» ni lo descartado), en los dos modos; y en el exhaustivo lo descartado sale TACHADO, como en «Mejorar con
// IA», y no cuenta. `dismissed` lo pone el marcado del servidor (bandeja, «Requiere decisión» y respuesta del rápido).
// En el rápido, si todo está descartado, la sección no sale: «0 problemas» no es un aviso.

export interface ContradiccionDeLaVentana {
  topic: string;
  newDocSays: string;
  existingDocSays: string;
  existingDocument: string;
  confidence?: 'alta' | 'posible';
  severity?: 'contradiction' | 'minor_inconsistency';
  dismissed?: boolean;
  grupo?: { id: string };
}

export default function ContradiccionesDeLaVentana({ discrepancias, isExhaustive }: {
  discrepancias: ContradiccionDeLaVentana[];
  isExhaustive: boolean;
}) {
  const t = useTranslations('analysis');
  const problemas = contarProblemas(discrepancias);
  if (discrepancias.length === 0 || (!isExhaustive && problemas === 0)) return null;

  return (
    <CollapsibleSection title={t('contradictions')} count={problemas} color="var(--danger)" defaultOpen={false}>
      {!isExhaustive ? (
        <div style={{
          padding: '10px 14px', borderRadius: 10,
          background: 'var(--danger-light)', border: '0.5px solid var(--danger)',
        }}>
          <p style={{ fontSize: 12, color: 'var(--danger-text)', lineHeight: 1.5, margin: 0 }}>
            {t('quickContradictionsDesc', { count: problemas })}
          </p>
          <p style={{ fontSize: 12, color: 'var(--danger-text)', lineHeight: 1.5, margin: '6px 0 0 0' }}>
            {t('quickExhaustivePrompt')}
          </p>
        </div>
      ) : (
        discrepancias.filter(d => d.confidence !== 'posible').map((d, i) => {
          const tachado = d.dismissed ? 'line-through' : undefined;
          return (
            <div key={i} style={{
              padding: '8px 12px', borderRadius: 8, marginBottom: 6,
              background: 'var(--danger-light)', border: '0.5px solid var(--danger)', opacity: d.dismissed ? 0.6 : 1,
            }}>
              <p style={{ fontSize: 12, fontWeight: 500, color: 'var(--danger-text)', margin: '0 0 4px 0', textDecoration: tachado }}>{d.topic}</p>
              <p style={{ fontSize: 11, color: 'var(--danger-text)', textDecoration: tachado }}>
                {t('labelNew')}: &quot;{d.newDocSays}&quot;
              </p>
              <p style={{ fontSize: 11, color: 'var(--danger-text)', textDecoration: tachado }}>
                {t('labelExisting', { doc: d.existingDocument })}: &quot;{d.existingDocSays}&quot;
              </p>
            </div>
          );
        })
      )}
    </CollapsibleSection>
  );
}
