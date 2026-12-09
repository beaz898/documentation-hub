'use client';

// La subsección «Descartados» de un tipo y su fila tachada, las de siempre. Sacadas de ChatPanel.tsx el 09/12/2026 sin
// cambio de aspecto (fase 2b de los grupos): las usan las secciones de siempre y la de contradicciones, que mete aquí
// los problemas con todo descartado.

import type { ReactNode } from 'react';
import { useTranslations } from 'next-intl';
import type { Problem } from './problems';

export default function Descartados({ cuenta, abierto, alternar, children }: {
  cuenta: number; abierto: boolean; alternar: () => void; children: ReactNode;
}) {
  const t = useTranslations('analysis');
  return (
    <div style={{ marginTop: 4 }}>
      <div
        onClick={alternar}
        style={{
          display: 'flex', alignItems: 'center', gap: 5, padding: '3px 0',
          cursor: 'pointer', userSelect: 'none',
        }}
      >
        <svg
          width="8" height="8" viewBox="0 0 24 24"
          fill="none" stroke="var(--text-muted)" strokeWidth="3"
          style={{
            transform: abierto ? 'rotate(0deg)' : 'rotate(-90deg)',
            transition: 'transform 0.15s ease', flexShrink: 0,
          }}
        >
          <polyline points="6 9 12 15 18 9" />
        </svg>
        <span style={{ fontSize: 10, color: 'var(--text-muted)', fontWeight: 500 }}>
          {t('discardedCount', { count: cuenta })}
        </span>
      </div>
      {abierto && children}
    </div>
  );
}

/** Una tarjeta descartada: su texto tachado y «Restaurar». */
export function FilaDescartada({ texto, p, onDismissProblem }: {
  texto: string; p: Problem; onDismissProblem: (p: Problem) => void;
}) {
  return (
    <div
      style={{
        padding: '6px 10px', borderRadius: 7, marginTop: 3,
        background: 'var(--bg-tertiary)', borderLeft: '3px solid var(--text-muted)',
        opacity: 0.6,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
        <span style={{
          fontSize: 11, fontWeight: 500, flex: 1, minWidth: 0,
          color: 'var(--text-muted)', textDecoration: 'line-through',
        }}>{texto}</span>
        <BotonRestaurar p={p} onDismissProblem={onDismissProblem} />
      </div>
    </div>
  );
}

export function BotonRestaurar({ p, onDismissProblem }: { p: Problem; onDismissProblem: (p: Problem) => void }) {
  const t = useTranslations('analysis');
  return (
    <button
      onClick={(e) => { e.stopPropagation(); onDismissProblem(p); }}
      title={t('restoreError')}
      style={{
        fontSize: 10, padding: '2px 6px', borderRadius: 4,
        border: '0.5px solid #059669',
        background: 'rgba(5,150,105,0.08)', color: '#059669',
        cursor: 'pointer', fontWeight: 500, flexShrink: 0,
      }}
    >{t('restore')}</button>
  );
}
