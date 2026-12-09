'use client';

// Las contradicciones, por problema (director, 08-09/12/2026, fase 2b de los grupos). Calcado de
// SolapamientosPorDocumento.tsx: lo que decide —qué va junto, en qué orden y qué está activo— está en
// grupos-de-problemas.ts; aquí sólo se pinta, con las piezas y los estilos de siempre.
//
//   · Un problema de un punto: la tarjeta de hoy, sin cabecera.
//   · De varios: cabecera con el título del grupo y «n puntos», ABIERTO al entrar. Dentro, cada frase del analizado
//     una vez y debajo las del otro documento, cada una con sus botones de hoy.
//   · Un punto descartado en un grupo con algo activo se queda en su sitio, tachado, con «Restaurar». Un problema con
//     todo descartado va a «Descartados».
// Los botones son de cada punto: «No es error» para el grupo entero es otra fase.

import { useTranslations } from 'next-intl';
import type { Problem } from './problems';
import { mostrarAccionesDeFila, ofreceSalto } from './problems';
import type { TypeMeta } from './ChatPanel';
import { problemasDeContradiccion, type FraseDelAnalizado, type ProblemaDeContradiccion } from './grupos-de-problemas';
import TarjetaDeProblema, { BotonesDelPunto } from './TarjetaDeProblema';
import Descartados, { BotonRestaurar, FilaDescartada } from './Descartados';

interface Props {
  /** Todas las contradicciones visibles, descartadas incluidas. */
  items: Problem[];
  meta: TypeMeta;
  typeLabel: string;
  sending: boolean;
  /** Los grupos que el usuario ha plegado a mano: entran abiertos. */
  subgruposInvertidos: Set<string>;
  toggleSubGroup: (key: string) => void;
  descartadosAbiertos: boolean;
  alternarDescartados: () => void;
  getDocSourceBadge: (docName?: string) => { label: string; color: string } | null;
  onGoToProblem: (p: Problem) => void;
  onSolveOne: (p: Problem) => void;
  onDismissProblem: (p: Problem) => void;
}

export default function ContradiccionesPorGrupo(props: Props) {
  const { items, meta, typeLabel, sending, getDocSourceBadge, onGoToProblem, onSolveOne, onDismissProblem } = props;
  const t = useTranslations('analysis');
  const problemas = problemasDeContradiccion(items);
  const descartados = problemas.filter(g => !g.activo);
  return (
    <>
      {problemas.filter(g => g.activo).map(g => g.puntos.length === 1
        ? (
          <TarjetaDeProblema
            key={g.clave} p={g.puntos[0]} meta={meta} typeLabel={typeLabel} sending={sending}
            getDocSourceBadge={getDocSourceBadge} onGoToProblem={onGoToProblem}
            onSolveOne={onSolveOne} onDismissProblem={onDismissProblem}
          />
        )
        : <GrupoDeVarios key={g.clave} g={g} {...props} />)}
      {descartados.length > 0 && (
        <Descartados cuenta={descartados.length} abierto={props.descartadosAbiertos} alternar={props.alternarDescartados}>
          {descartados.map(g => g.puntos.length === 1
            ? <FilaDescartada key={g.clave} texto={g.puntos[0].title} p={g.puntos[0]} onDismissProblem={onDismissProblem} />
            : (
              <div key={g.clave} style={{ marginTop: 3 }}>
                <span style={{ fontSize: 10, fontWeight: 600, color: 'var(--text-muted)', textDecoration: 'line-through' }}>
                  {g.titulo} · {t('pointCount', { count: g.puntos.length })}
                </span>
                {g.puntos.map(p => <FilaDescartada key={p.id} texto={p.title} p={p} onDismissProblem={onDismissProblem} />)}
              </div>
            ))}
        </Descartados>
      )}
    </>
  );
}

function GrupoDeVarios({ g, meta, sending, subgruposInvertidos, toggleSubGroup, onGoToProblem, onSolveOne, onDismissProblem }: Props & {
  g: ProblemaDeContradiccion;
}) {
  const t = useTranslations('analysis');
  const subKey = `ctr-${g.clave}`;
  const plegado = subgruposInvertidos.has(subKey);
  return (
    <div style={{ marginBottom: 3 }}>
      <div
        onClick={() => toggleSubGroup(subKey)}
        style={{
          display: 'flex', alignItems: 'center', gap: 5,
          padding: '4px 8px', borderRadius: 5, cursor: 'pointer', userSelect: 'none',
          background: meta.bg, marginBottom: 2,
        }}
      >
        <svg width="8" height="8" viewBox="0 0 24 24" fill="none" stroke={meta.color} strokeWidth="3"
          style={{ transform: plegado ? 'rotate(-90deg)' : 'rotate(0deg)', transition: 'transform 0.15s ease', flexShrink: 0 }}>
          <polyline points="6 9 12 15 18 9" />
        </svg>
        <span style={{ fontSize: 10, fontWeight: 600, color: meta.color, flex: 1 }}>
          {g.titulo} · {t('pointCount', { count: g.puntos.length })}
        </span>
      </div>
      {!plegado && g.frases.map(f => (
        <FraseDelGrupo key={f.clave} f={f} meta={meta} sending={sending}
          onGoToProblem={onGoToProblem} onSolveOne={onSolveOne} onDismissProblem={onDismissProblem} />
      ))}
    </div>
  );
}

/** Una frase del analizado, una vez, y debajo lo que dice el otro documento en cada punto. */
function FraseDelGrupo({ f, meta, sending, onGoToProblem, onSolveOne, onDismissProblem }: {
  f: FraseDelAnalizado; meta: TypeMeta; sending: boolean;
  onGoToProblem: (p: Problem) => void; onSolveOne: (p: Problem) => void; onDismissProblem: (p: Problem) => void;
}) {
  const t = useTranslations('analysis');
  const isClickable = ofreceSalto(f.salto);
  return (
    <div
      onClick={isClickable ? () => onGoToProblem(f.salto) : undefined}
      title={isClickable ? t('goToFragment') : undefined}
      style={{
        padding: '7px 10px', borderRadius: 7, marginBottom: 3,
        background: meta.bg, borderLeft: `3px solid ${meta.color}`,
        cursor: isClickable ? 'pointer' : 'default', transition: 'background 0.12s',
      }}
      onMouseEnter={e => { if (isClickable) e.currentTarget.style.background = meta.border; }}
      onMouseLeave={e => { if (isClickable) e.currentTarget.style.background = meta.bg; }}
    >
      <p style={{ fontSize: 10.5, color: 'var(--text-primary)', margin: 0, lineHeight: 1.4 }}>
        {t('detailThisDoc')}: &quot;{f.cita}&quot;
      </p>
      {f.puntos.map(p => (
        <div
          key={p.id}
          style={{
            marginTop: 5, padding: '5px 8px', borderRadius: 5, border: `0.5px solid ${meta.border}`,
            display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', opacity: p.dismissed ? 0.6 : 1,
          }}
        >
          <p style={{
            fontSize: 10, color: p.dismissed ? 'var(--text-muted)' : 'var(--text-secondary)', margin: 0, lineHeight: 1.4,
            flex: 1, minWidth: 0, textDecoration: p.dismissed ? 'line-through' : undefined,
          }}>
            {p.relatedDocSays !== undefined
              ? <>{t('inDocument', { doc: p.relatedDoc ?? '' })}: &quot;{p.relatedDocSays}&quot;</>
              : p.description}
          </p>
          {p.dismissed
            ? <BotonRestaurar p={p} onDismissProblem={onDismissProblem} />
            : mostrarAccionesDeFila(p) && (
              <BotonesDelPunto p={p} meta={meta} sending={sending} onSolveOne={onSolveOne} onDismissProblem={onDismissProblem} />
            )}
        </div>
      ))}
    </div>
  );
}
