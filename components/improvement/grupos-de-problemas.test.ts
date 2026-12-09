/**
 * Fase 2b de los grupos (09/12/2026): cómo se juntan, se ordenan y se cuentan los problemas de contradicción en la
 * pantalla. Sintético; la cuenta es la de `contarProblemas`, y aquí se prueba que la pantalla le pregunta a ella.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { problemsFromAnalysis, type Problem } from './problems';
import {
  cuentaDeLaSeccion, descartadosDeLasSecciones, problemasDeContradiccion, problemasDelModal, resumenDelSaludo,
  textoDelReanalisis, textoDelSaludo, totalDelFiltro,
} from './grupos-de-problemas';

let n = 0;
const c = (x: Partial<Problem> = {}): Problem => {
  n += 1;
  return { id: `disc-${n}`, type: 'contradiccion', title: `T${n}`, description: 'd', textRef: `cita ${n}`, relatedDoc: 'CLI-12', ...x };
};
const g = (id: string, sitio: number | undefined, frase: number | undefined, titulo = `grupo ${id}`) =>
  ({ id, titulo, ...(sitio !== undefined ? { sitio } : {}), ...(frase !== undefined ? { frase } : {}) });

describe('se juntan por grupo.id', () => {
  it('las del mismo grupo son un problema; sin grupo, cada tarjeta es uno; y las filas de tabla, también', () => {
    const a = c({ grupo: g('a', 10, 0) });
    const b = c({ grupo: g('a', 10, 1) });
    const suelta = c();
    const fila = c({ origen: 'diff_tabular', groupId: 'a' });
    const ps = problemasDeContradiccion([a, suelta, b, fila]);
    expect(ps.map(p => p.puntos.map(x => x.id))).toEqual([[a.id, b.id], [suelta.id], [fila.id]]);
    expect(ps[0].titulo).toBe('grupo a');
    expect(ps[1].titulo).toBe(suelta.title);
  });
});

describe('el orden: por sitio, y los sin sitio al final en el orden de hoy', () => {
  it('no depende del orden de entrada', () => {
    const x = c({ grupo: g('x', 500, 0) });
    const y = c({ grupo: g('y', 20, 0) });
    const z = c({ grupo: g('z', 300, 0) });
    const s1 = c();
    const s2 = c({ grupo: g('s2', undefined, 0) });
    const s3 = c();
    expect(problemasDeContradiccion([s1, x, s2, y, s3, z]).map(p => p.puntos[0].id)).toEqual([y.id, z.id, x.id, s1.id, s2.id, s3.id]);
    expect(problemasDeContradiccion([z, s3, y, s2, x, s1]).map(p => p.puntos[0].id)).toEqual([y.id, z.id, x.id, s3.id, s2.id, s1.id]);
  });

  it('el sitio del problema es el menor de sus puntos', () => {
    const a1 = c({ grupo: g('a', 400, 0) });
    const a2 = c({ grupo: g('a', 100, 1) });
    const b = c({ grupo: g('b', 200, 0) });
    expect(problemasDeContradiccion([a1, b, a2]).map(p => p.clave)).toEqual(['grupo:a', 'grupo:b']);
  });

  it('un sitio 0 va primero, por delante de un problema sin sitio', () => {
    const sin = c();
    const cero = c({ grupo: g('c', 0, 0) });
    expect(problemasDeContradiccion([sin, cero]).map(p => p.puntos[0].id)).toEqual([cero.id, sin.id]);
  });
});

describe('dentro: los puntos por frase, y cada frase del analizado una vez', () => {
  it('la frase la representa la cita más larga, y a ella va el salto', () => {
    const corta = c({ textRef: 'corta', grupo: g('a', 0, 1) });
    const larga = c({ textRef: 'la más larga de la frase', grupo: g('a', 0, 1) });
    const otra = c({ textRef: 'otra frase', grupo: g('a', 0, 0) });
    const [p] = problemasDeContradiccion([corta, larga, otra]);
    expect(p.puntos.map(x => x.id)).toEqual([otra.id, corta.id, larga.id]);
    expect(p.frases.map(f => f.cita)).toEqual(['otra frase', 'la más larga de la frase']);
    expect(p.frases[1].salto.id).toBe(larga.id);
    expect(p.frases[1].puntos.map(x => x.id)).toEqual([corta.id, larga.id]);
  });

  it('con empate de longitud, la primera', () => {
    const uno = c({ textRef: 'aaaa', grupo: g('a', 0, 0) });
    const dos = c({ textRef: 'bbbb', grupo: g('a', 0, 0) });
    expect(problemasDeContradiccion([uno, dos])[0].frases[0].salto.id).toBe(uno.id);
  });

  it('sin frase (guardado antes de la 2a), cada punto es su propia frase, en el orden de hoy y detrás de las numeradas', () => {
    const v1 = c({ grupo: g('a', 5, undefined) });
    const v2 = c({ grupo: g('a', 5, undefined) });
    const nueva = c({ grupo: g('a', 5, 3) });
    const [p] = problemasDeContradiccion([v1, v2, nueva]);
    expect(p.frases.map(f => f.puntos.map(x => x.id))).toEqual([[nueva.id], [v1.id], [v2.id]]);
  });

  it('una tarjeta sin cita no tumba la frase', () => {
    const sin = c({ textRef: undefined, grupo: g('a', 0, 0) });
    expect(problemasDeContradiccion([sin])[0].frases[0].cita).toBe('');
  });
});

describe('activo y las cuentas: las de contarProblemas', () => {
  it('un grupo con algo sin descartar está activo; con todo descartado, no', () => {
    const ps = problemasDeContradiccion([
      c({ grupo: g('a', 0, 0), dismissed: true }), c({ grupo: g('a', 0, 1) }),
      c({ grupo: g('b', 9, 0), dismissed: true }), c({ grupo: g('b', 9, 1), dismissed: true }),
    ]);
    expect(ps.map(p => p.activo)).toEqual([true, false]);
  });

  it('pregunta a contarProblemas: un punto «posible» no activa el grupo', () => {
    const [p] = problemasDeContradiccion([c({ grupo: g('a', 0, 0), dismissed: true }), c({ grupo: g('a', 0, 1), confidence: 'posible' })]);
    expect(p.activo).toBe(false);
  });

  it('la sección cuenta problemas: activos y total', () => {
    const items = [
      c({ grupo: g('a', 0, 0), dismissed: true }), c({ grupo: g('a', 0, 1) }),
      c({ grupo: g('b', 9, 0), dismissed: true }), c({ grupo: g('b', 9, 1), dismissed: true }),
      c(), c({ dismissed: true }),
    ];
    expect(cuentaDeLaSeccion(items)).toEqual({ activos: 2, total: 4 });
  });

  it('el número del modal: sólo contradicciones, por problema y sin lo descartado', () => {
    const problems: Problem[] = [
      c({ grupo: g('a', 0, 0) }), c({ grupo: g('a', 0, 1) }), c({ grupo: g('a', 0, 2) }),
      c({ grupo: g('b', 9, 0), dismissed: true }),
      c({ origen: 'diff_tabular' }),
      c({ type: 'duplicidad' }), c({ type: 'inconsistencia_menor' }), c({ type: 'ortografia' }),
    ];
    expect(problemasDelModal(problems)).toBe(2);
  });
});

describe('el saludo', () => {
  it('los problemas activos en el orden de la pantalla, con sus puntos; lo demás con su cuenta y sin los ceros', () => {
    const problems: Problem[] = [
      // Dos puntos en la misma frase: el saludo cuenta puntos, no frases.
      c({ grupo: g('a', 50, 0, 'Autoclave') }), c({ grupo: g('a', 50, 0, 'Autoclave') }),
      c({ title: 'Suelta' }),
      c({ grupo: g('b', 10, 0, 'Director') }),
      c({ grupo: g('d', 1, 0, 'Todo descartado'), dismissed: true }),
      c({ type: 'duplicidad' }), c({ type: 'duplicidad' }), c({ type: 'duplicidad', dismissed: true }),
      c({ type: 'ortografia' }),
    ];
    expect(resumenDelSaludo(problems, ['contradiccion', 'inconsistencia_menor', 'duplicidad', 'ortografia', 'ambiguedad'])).toEqual({
      problemas: [{ titulo: 'Director', puntos: 1 }, { titulo: 'Autoclave', puntos: 2 }, { titulo: 'Suelta', puntos: 1 }],
      otros: [{ tipo: 'duplicidad', cuenta: 2 }, { tipo: 'ortografia', cuenta: 1 }],
    });
  });
});

describe('el texto del saludo', () => {
  const t = (k: string, v?: Record<string, string | number>) => (v ? `${k}${JSON.stringify(v)}` : k);
  const etiqueta = (tipo: string) => `<${tipo}>`;

  it('con problemas y con lo demás: cabecera, una línea por problema, lo demás en su sección y el cierre', () => {
    expect(textoDelSaludo({
      problemas: [{ titulo: 'Director', puntos: 1 }, { titulo: 'Autoclave', puntos: 4 }],
      otros: [{ tipo: 'duplicidad', cuenta: 5 }, { tipo: 'ortografia', cuenta: 2 }],
    }, t, etiqueta)).toBe([
      'welcomeContradictions{"count":2}',
      'welcomeProblemLine{"index":1,"title":"Director","points":1}\nwelcomeProblemLine{"index":2,"title":"Autoclave","points":4}',
      'welcomeOthers{"list":"<duplicidad> (5) · <ortografia> (2)"}',
      'welcomeClose',
    ].join('\n\n'));
  });

  it('sin contradicciones pero con lo demás, lo dice; sin nada, no saluda', () => {
    expect(textoDelSaludo({ problemas: [], otros: [{ tipo: 'sugerencia', cuenta: 1 }] }, t, etiqueta))
      .toBe('welcomeNoContradictions\n\nwelcomeOthers{"list":"<sugerencia> (1)"}\n\nwelcomeClose');
    expect(textoDelSaludo({ problemas: [{ titulo: 'X', puntos: 1 }], otros: [] }, t, etiqueta))
      .toBe('welcomeContradictions{"count":1}\n\nwelcomeProblemLine{"index":1,"title":"X","points":1}\n\nwelcomeClose');
    expect(textoDelSaludo({ problemas: [], otros: [] }, t, etiqueta)).toBeNull();
  });
});

describe('el mensaje tras «Reanalizar» y el filtro: los mismos números que la pantalla (arquitecto, 09/12)', () => {
  const t = (k: string, v?: Record<string, string | number>) => (v ? `${k}${JSON.stringify(v)}` : k);
  const etiqueta = (tipo: string) => `<${tipo}>`;
  const TIPOS = ['contradiccion', 'inconsistencia_menor', 'duplicidad', 'ortografia'] as const;
  // 3 problemas de contradicción (uno, el grupo a, con un punto descartado) y uno con todo descartado; 6 tarjetas.
  const problems = (): Problem[] => [
    c({ grupo: g('a', 50, 0, 'Autoclave') }), c({ grupo: g('a', 50, 1, 'Autoclave'), dismissed: true }), c({ grupo: g('a', 50, 2, 'Autoclave') }),
    c({ title: 'Suelta' }),
    c({ grupo: g('b', 10, 0, 'Director') }),
    c({ grupo: g('d', 1, 0, 'Todo descartado'), dismissed: true }),
    c({ type: 'duplicidad' }), c({ type: 'duplicidad', dismissed: true }), c({ type: 'inconsistencia_menor' }),
  ];

  it('dice el número de arriba y enumera como el saludo, sin el cierre; los descartados, como las secciones', () => {
    const ps = problems();
    expect(problemasDelModal(ps)).toBe(3);
    expect(textoDelReanalisis(ps, TIPOS, 0, t, etiqueta)).toBe([
      'He reanalizado contradicciones y duplicados contra el corpus.',
      `📋 ${[
        'welcomeContradictions{"count":3}',
        ['Director', 'Autoclave', 'Suelta'].map((x, i) => `welcomeProblemLine{"index":${i + 1},"title":"${x}","points":${x === 'Autoclave' ? 3 : 1}}`).join('\n'),
        'welcomeOthers{"list":"<inconsistencia_menor> (1) · <duplicidad> (1)"}',
      ].join('\n\n')}`,
      '🚫 2 descartados anteriormente.',
    ].join('\n'));
  });

  it('sin contradicciones lo dice; sin descartes no hay línea; el estilo pendiente, como hoy', () => {
    expect(textoDelReanalisis([c({ type: 'duplicidad' })], TIPOS, 1, t, etiqueta)).toBe([
      'He reanalizado contradicciones y duplicados contra el corpus.',
      '📋 welcomeNoContradictions\n\nwelcomeOthers{"list":"<duplicidad> (1)"}',
      '\n💡 1 problema de estilo pendiente. Usa "Reanalizar estilo" para actualizarlos.',
    ].join('\n'));
    expect(textoDelReanalisis([c({ dismissed: true })], TIPOS, 2, t, etiqueta).split('\n').slice(2))
      .toEqual(['🚫 1 descartado anteriormente.', '', '💡 2 problemas de estilo pendientes. Usa "Reanalizar estilo" para actualizarlos.']);
  });

  it('descartados: problemas con todo descartado en Contradicciones, tarjetas en las demás', () => {
    expect(descartadosDeLasSecciones(problems())).toBe(2);
  });

  it('«Todos (n)»: la suma de los totales de las secciones, Contradicciones por problema', () => {
    expect(totalDelFiltro(problems())).toBe(7);
  });

  it('la pantalla les pregunta a ellas (el cableado no lo ve el compilador si se vuelve a contar a mano)', () => {
    expect(readFileSync('components/ImprovementModal.tsx', 'utf8')).toContain('addAssistantMessage(textoDelReanalisis(result.problems, ALL_TYPES,');
    expect(readFileSync('components/improvement/ChatPanel.tsx', 'utf8')).toContain('totalCount={totalDelFiltro(problems)}');
  });
});

describe('el grupo llega a la tarjeta, y los ids no cambian', () => {
  it('problemsFromAnalysis transporta grupo; las posible siguen fuera y los disc-i, como hoy', () => {
    const grupo = g('a', 7, 1);
    const base = { newDocSays: 'n', existingDocSays: 'e', existingDocument: 'CLI-12' };
    const ps = problemsFromAnalysis({ discrepancies: [
      { ...base, topic: 'uno', confidence: 'posible' },
      { ...base, topic: 'dos', grupo },
      { ...base, topic: 'tres' },
    ] });
    expect(ps.map(p => [p.id, p.title, p.grupo])).toEqual([['disc-0', 'dos', grupo], ['disc-1', 'tres', undefined]]);
  });
});
