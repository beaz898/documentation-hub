'use client';

// La tarjeta de un problema, la de siempre. Sacada de ChatPanel.tsx el 09/12/2026 sin cambio de comportamiento (fase
// 2b de los grupos): la usan ChatPanel para las secciones de siempre y ContradiccionesPorGrupo para los problemas de un
// solo punto.

import { useTranslations } from 'next-intl';
import type { Problem } from './problems';
import { mostrarAccionesDeFila, ofreceSalto } from './problems';
import type { TypeMeta } from './ChatPanel';
import ProblemDetail from './ProblemDetail';

interface Props {
  p: Problem;
  meta: TypeMeta;
  typeLabel: string;
  sending: boolean;
  getDocSourceBadge: (docName?: string) => { label: string; color: string } | null;
  onGoToProblem: (p: Problem) => void;
  onSolveOne: (p: Problem) => void;
  onDismissProblem: (p: Problem) => void;
}

export default function TarjetaDeProblema({
  p, meta, typeLabel, sending, getDocSourceBadge, onGoToProblem, onSolveOne, onDismissProblem,
}: Props) {
  const t = useTranslations('analysis');
  const srcBadge = getDocSourceBadge(p.relatedDoc);
  const isClickable = ofreceSalto(p);
  return (
    <div
      onClick={isClickable ? () => onGoToProblem(p) : undefined}
      title={isClickable ? t('goToFragment') : undefined}
      style={{
        padding: '8px 10px', borderRadius: 7,
        background: meta.bg, borderLeft: `3px solid ${meta.color}`,
        cursor: isClickable ? 'pointer' : 'default',
        transition: 'background 0.12s',
      }}
      onMouseEnter={e => { if (isClickable) e.currentTarget.style.background = meta.border; }}
      onMouseLeave={e => { if (isClickable) e.currentTarget.style.background = meta.bg; }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 3, flexWrap: 'wrap' }}>
        <span style={{ fontSize: 9, fontWeight: 600, textTransform: 'uppercase', color: meta.color, letterSpacing: 0.3 }}>
          {typeLabel}
        </span>
        {srcBadge && (
          <span style={{
            fontSize: 8, fontWeight: 600, textTransform: 'uppercase', letterSpacing: 0.3,
            padding: '1px 5px', borderRadius: 3,
            background: `${srcBadge.color}1a`, color: srcBadge.color,
            border: `0.5px solid ${srcBadge.color}66`,
          }}>{srcBadge.label}</span>
        )}
        <span style={{ fontSize: 11, fontWeight: 500, color: 'var(--text-primary)', flex: 1, minWidth: 0 }}>{p.title}</span>
        {/* F-88 P2: ver la nota del bloque compacto. */}
        {mostrarAccionesDeFila(p) && (
          <BotonesDelPunto p={p} meta={meta} sending={sending} onSolveOne={onSolveOne} onDismissProblem={onDismissProblem} />
        )}
      </div>
      <ProblemDetail p={p} />
    </div>
  );
}

/** «No es error» y «Resolver» de un punto, los de siempre. Los reutiliza cada punto de un grupo. */
export function BotonesDelPunto({ p, meta, sending, onSolveOne, onDismissProblem }: {
  p: Problem; meta: TypeMeta; sending: boolean; onSolveOne: (p: Problem) => void; onDismissProblem: (p: Problem) => void;
}) {
  const t = useTranslations('analysis');
  return (
    <>
      <button
        onClick={(e) => { e.stopPropagation(); onDismissProblem(p); }}
        title={t('markNotError')}
        style={{
          fontSize: 10, padding: '2px 6px', borderRadius: 4,
          border: '0.5px solid var(--text-muted)', background: 'transparent', color: 'var(--text-muted)',
          cursor: 'pointer', fontWeight: 500, flexShrink: 0,
        }}
      >{t('dismiss')}</button>
      <button
        onClick={(e) => { e.stopPropagation(); onSolveOne(p); }}
        disabled={sending}
        title={t('solve')}
        style={{
          fontSize: 10, padding: '2px 6px', borderRadius: 4,
          border: `0.5px solid ${meta.color}`, background: 'transparent', color: meta.color,
          cursor: sending ? 'not-allowed' : 'pointer',
          fontWeight: 600, flexShrink: 0, opacity: sending ? 0.5 : 1,
        }}
      >{t('solve')}</button>
    </>
  );
}
