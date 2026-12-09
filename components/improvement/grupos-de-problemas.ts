// LOS PROBLEMAS DE CONTRADICCIÓN, JUNTOS POR GRUPO (director y arquitecto, 08-09/12/2026, fase 2b de los grupos).
//
// Vive fuera del JSX por lo mismo que `solapamientos.ts`: el alcance de Vitest no admite React, y lo que decide la
// pantalla tiene que poder probarse. Sólo PANTALLA: no cambia ningún `Problem`, ni sus ids `disc-i`, ni lo que leen los
// prompts de ImprovementModal. Los botones siguen siendo de cada punto.
//
// QUÉ DECIDE:
//   · un problema son las tarjetas que comparten `grupo.id` (`grupos-de-hallazgos.ts`); una tarjeta sin `grupo` (la de
//     prosa guardada antes de los grupos, la del exhaustivo, cada fila de tabla) es un problema de un punto;
//   · los problemas, por su sitio en el documento analizado (`grupo.sitio`); los que no lo tienen, al final y en el
//     orden de hoy;
//   · dentro, los puntos por `grupo.frase`, y cada frase del analizado UNA vez: la cita más larga de las que la comparten;
//   · si está activo, y cuántos hay, LO CUENTA `contarProblemas` (`lib/analysis/cuenta-de-problemas.ts`), la misma cuenta
//     que la bandeja. No hay otra.

import { contarProblemas } from '@/lib/analysis/cuenta-de-problemas';
import type { Problem, ProblemType } from './problems';

export interface FraseDelAnalizado {
  clave: string;
  /** La cita más larga de las que comparten la frase; con empate, la primera. */
  cita: string;
  /** El punto de esa cita: a él va el salto del editor. */
  salto: Problem;
  puntos: Problem[];
}

export interface ProblemaDeContradiccion {
  clave: string;
  titulo: string;
  /** Todos sus puntos, descartados incluidos, en el orden de sus frases. */
  puntos: Problem[];
  frases: FraseDelAnalizado[];
  /** Algún punto sin descartar (`contarProblemas`). */
  activo: boolean;
}

const ordenar = <T>(xs: T[], valor: (x: T) => number): T[] =>
  xs.map((x, i) => ({ x, i, v: valor(x) }))
    .sort((a, b) => (a.v === b.v ? a.i - b.i : a.v < b.v ? -1 : 1))
    .map(({ x }) => x);

const fraseDe = (p: Problem) => p.grupo?.frase ?? Infinity;

export function problemasDeContradiccion(items: readonly Problem[]): ProblemaDeContradiccion[] {
  const porClave = new Map<string, Problem[]>();
  for (const p of items) {
    const clave = p.grupo?.id ? `grupo:${p.grupo.id}` : `tarjeta:${p.id}`;
    const lista = porClave.get(clave);
    if (lista) lista.push(p); else porClave.set(clave, [p]);
  }
  const problemas = [...porClave].map(([clave, sueltos]) => {
    const puntos = ordenar(sueltos, fraseDe);
    const frases: FraseDelAnalizado[] = [];
    for (const p of puntos) {
      const f = p.grupo?.frase;
      const claveDeFrase = f === undefined ? `${clave}-p:${p.id}` : `${clave}-f:${f}`;
      const ultima = frases[frases.length - 1];
      if (ultima && ultima.clave === claveDeFrase) ultima.puntos.push(p);
      else frases.push({ clave: claveDeFrase, cita: '', salto: p, puntos: [p] });
    }
    for (const f of frases) {
      f.salto = f.puntos.reduce((m, p) => ((p.textRef ?? '').length > (m.textRef ?? '').length ? p : m));
      f.cita = f.salto.textRef ?? '';
    }
    return {
      clave,
      titulo: puntos[0].grupo?.titulo ?? puntos[0].title,
      puntos,
      frases,
      activo: contarProblemas(puntos) > 0,
    };
  });
  return ordenar(problemas, g => Math.min(...g.puntos.map(p => p.grupo?.sitio ?? Infinity)));
}

/** La cuenta de la cabecera de la sección: los problemas activos y, para el «/total», los que habría sin descartes. */
export function cuentaDeLaSeccion(items: readonly Problem[]): { activos: number; total: number } {
  return { activos: contarProblemas(items), total: contarProblemas(items.map(p => ({ ...p, dismissed: false }))) };
}

/** El número de arriba del modal (director, 09/12): SÓLO las contradicciones, por problema y sin lo descartado. */
export function problemasDelModal(problems: readonly Problem[]): number {
  return contarProblemas(problems.filter(p => p.type === 'contradiccion'));
}

export interface ResumenDelSaludo {
  /** Los problemas de contradicción activos, en el orden de la pantalla. */
  problemas: Array<{ titulo: string; puntos: number }>;
  /** Lo demás, cada tipo con su cuenta de hoy (lo no descartado), en el orden de `tipos`; sin los que dan cero. */
  otros: Array<{ tipo: ProblemType; cuenta: number }>;
}

export function resumenDelSaludo(problems: readonly Problem[], tipos: readonly ProblemType[]): ResumenDelSaludo {
  return {
    problemas: problemasDeContradiccion(problems.filter(p => p.type === 'contradiccion'))
      .filter(g => g.activo)
      .map(g => ({ titulo: g.titulo, puntos: g.puntos.length })),
    otros: tipos
      .filter(tipo => tipo !== 'contradiccion')
      .map(tipo => ({ tipo, cuenta: problems.filter(p => p.type === tipo && !p.dismissed).length }))
      .filter(o => o.cuenta > 0),
  };
}

type Traductor = (clave: string, valores?: Record<string, string | number>) => string;

/**
 * El saludo del chat al abrir el modal (director, 09/12): el mismo número que arriba, los problemas en el orden de la
 * pantalla, y lo demás con su cuenta, en su sección. `null` si no hay nada que decir, como hoy. Los textos son de
 * `improvement.welcome*`; `etiqueta` da el nombre de cada sección.
 */
export function textoDelSaludo(r: ResumenDelSaludo, t: Traductor, etiqueta: (tipo: ProblemType) => string): string | null {
  if (r.problemas.length === 0 && r.otros.length === 0) return null;
  const partes = [r.problemas.length > 0 ? t('welcomeContradictions', { count: r.problemas.length }) : t('welcomeNoContradictions')];
  if (r.problemas.length > 0) {
    partes.push(r.problemas.map((p, i) => t('welcomeProblemLine', { index: i + 1, title: p.titulo, points: p.puntos })).join('\n'));
  }
  if (r.otros.length > 0) {
    partes.push(t('welcomeOthers', { list: r.otros.map(o => `${etiqueta(o.tipo)} (${o.cuenta})`).join(' · ') }));
  }
  partes.push(t('welcomeClose'));
  return partes.join('\n\n');
}
