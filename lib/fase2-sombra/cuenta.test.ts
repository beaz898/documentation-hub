import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { contarLaPulsacion, type DocumentoDeLaColaGuardada, type EstadoDeUnaPareja, type EstadoDeLaPareja } from './cuenta';
import { EXIGENCIAS, FRASES, casaConElCodigo, codigoDelNombre } from './exigencias';

const doc = (codigo: string, puesto: number, mejorScore: number, pasajes: [number, number][] | null, alJuez = false): DocumentoDeLaColaGuardada => ({
  documentId: `id-${codigo}`, codigo, puesto, mejorScore, afin: true, alJuez,
  pasajes: pasajes ? pasajes.map(([consulta, trozo]) => ({ consulta, trozo, score: mejorScore })) : null,
});
const estado = (codigo: string, consulta: number, trozo: number, e: EstadoDeLaPareja): EstadoDeUnaPareja => ({ documentId: `id-${codigo}`, consulta, trozo, estado: e });

// NOR-11: los cinco exigidos (CLI-13, CLI-12, FIN-01, RRHH-09, RRHH-10), dos falsos amigos y tres más.
const colaNor11 = [
  doc('OPE-17', 1, 0.95, [[0, 0], [1, 0]]),
  doc('CLI-13', 2, 0.94, [[3, 1]]),
  doc('CLI-21', 3, 0.93, [[4, 0]]),
  doc('FIN-01', 4, 0.92, [[9, 2], [10, 0]]),
  doc('RRHH-09', 5, 0.91, [[2, 2]]),
  doc('RRHH-10', 6, 0.90, [[8, 2]]),
  doc('CLI-12', 7, 0.89, [[13, 5]]),
  doc('OTR-01', 8, 0.88, [[5, 0]]),
  doc('OTR-02', 9, 0.87, [[6, 0]]),
  doc('OTR-03', 10, 0.86, null),
];
const todoMarcado = (): EstadoDeUnaPareja[] => [
  estado('OPE-17', 0, 0, 'no_marcada'), estado('OPE-17', 1, 0, 'no_marcada'),
  estado('CLI-13', 3, 1, 'marcada'), estado('CLI-21', 4, 0, 'no_marcada'),
  estado('FIN-01', 9, 2, 'marcada'), estado('FIN-01', 10, 0, 'marcada'),
  estado('RRHH-09', 2, 2, 'marcada'), estado('RRHH-10', 8, 2, 'marcada'), estado('CLI-12', 13, 5, 'marcada'),
  estado('OTR-01', 5, 0, 'no_marcada'), estado('OTR-02', 6, 0, 'sin_leer'),
];

describe('la cuenta de una pulsación', () => {
  it('la cola por marcas: más marcas primero; empate, el puesto de la criba; los que no tienen pasajes, fuera de la cola', () => {
    const c = contarLaPulsacion('NOR-11', colaNor11, todoMarcado());
    expect(c.cola.filter(d => d.puestoPorMarcas !== null).map(d => d.codigo)).toEqual(['FIN-01', 'CLI-13', 'RRHH-09', 'RRHH-10', 'CLI-12', 'OPE-17', 'CLI-21', 'OTR-01', 'OTR-02']);
    expect(c.cola.find(d => d.codigo === 'OTR-03')).toMatchObject({ puestoPorMarcas: null, tanda: null, parejas: 0 });
    expect(c.cola.find(d => d.codigo === 'OPE-17')).toMatchObject({ puestoPorMarcas: 6, tanda: 2, puestoPorParecido: 1 });
  });

  it('el empate se rompe por el puesto de la criba, aunque el parecido diga otra cosa', () => {
    const c = contarLaPulsacion('NOR-11', [doc('B', 2, 0.95, [[0, 0]]), doc('A', 1, 0.9, [[1, 0]])], []);
    expect(c.cola.map(d => d.codigo)).toEqual(['A', 'B']);
  });

  it('el resumen: guardadas, leídas, marcadas, sin leer y no legibles; documentos con marca frente a la cola', () => {
    const c = contarLaPulsacion('NOR-11', colaNor11, todoMarcado().filter(e => e.documentId !== 'id-OTR-01'));
    expect(c.resumen).toEqual({
      documentosEnLaCola: 10, documentosConPasajes: 9, documentosConAlgunaMarca: 5,
      parejasGuardadas: 11, parejasLeidas: 9, parejasMarcadas: 6, parejasSinLeer: 1, parejasNoLeibles: 1,
    });
  });

  it('encontrar: cumple con las tres del choque marcadas; con una sin marcar, o sin leer, no', () => {
    expect(contarLaPulsacion('NOR-11', colaNor11, todoMarcado()).encontrar.cumple).toBe(true);
    for (const e of ['no_marcada', 'sin_leer'] as const) {
      const est = todoMarcado().map(x => (x.documentId === 'id-RRHH-10' ? { ...x, estado: e } : x));
      const c = contarLaPulsacion('NOR-11', colaNor11, est);
      expect(c.encontrar.cumple).toBe(false);
      expect(c.encontrar.parejas.find(p => p.codigo === 'RRHH-10')?.estado).toBe(e);
    }
  });

  it('encontrar: la marca de otra pareja del mismo documento no vale por la del choque', () => {
    const est = todoMarcado().map(x => (x.documentId === 'id-FIN-01' && x.consulta === 9 ? { ...x, estado: 'no_marcada' as const } : x));
    const c = contarLaPulsacion('NOR-11', colaNor11, est);
    expect(c.encontrar.cumple).toBe(false);
    expect(c.cola.find(d => d.codigo === 'FIN-01')?.marcadas).toBe(1);
  });

  it('encontrar: un documento que no está en la cola, y una pareja que no está guardada, se dicen', () => {
    const cola = colaNor11.filter(d => d.codigo !== 'RRHH-09').map(d => (d.codigo === 'FIN-01' ? doc('FIN-01', 4, 0.92, [[10, 0]]) : d));
    const c = contarLaPulsacion('NOR-11', cola, todoMarcado());
    expect(c.encontrar.parejas.map(p => `${p.codigo}:${p.estado}`)).toEqual(['FIN-01:pareja_no_guardada', 'RRHH-09:documento_fuera_de_la_cola', 'RRHH-10:marcada']);
  });

  it('encontrar en NOR-10: OPE-16 36→1 y AL MENOS UNA de WEB-01', () => {
    const cola = [doc('OPE-16', 1, 0.9, [[36, 1]]), doc('WEB-01', 2, 0.88, [[15, 1], [14, 1], [22, 1]])];
    const base = [estado('OPE-16', 36, 1, 'marcada'), estado('WEB-01', 15, 1, 'no_marcada'), estado('WEB-01', 14, 1, 'no_marcada')];
    expect(contarLaPulsacion('NOR-10', cola, [...base, estado('WEB-01', 22, 1, 'marcada')]).encontrar.cumple).toBe(true);
    expect(contarLaPulsacion('NOR-10', cola, [...base, estado('WEB-01', 22, 1, 'no_marcada')]).encontrar.cumple).toBe(false);
  });

  it('cribar: los cinco exigidos entre los 10 primeros, con su tanda; uno en el 11 no cumple', () => {
    const c = contarLaPulsacion('NOR-11', colaNor11, todoMarcado());
    expect(c.cribar.cumple).toBe(true);
    expect(c.cribar.exigidos.map(e => `${e.codigo}:${e.tanda}`)).toEqual(['CLI-13:1', 'CLI-12:1', 'FIN-01:1', 'RRHH-09:1', 'RRHH-10:1']);
    const relleno = Array.from({ length: 10 }, (_, i) => doc(`R-${i}`, 20 + i, 0.99, [[50 + i, 0]]));
    const est = [...todoMarcado().map(x => (x.documentId === 'id-CLI-12' ? { ...x, estado: 'no_marcada' as const } : x)),
      ...relleno.map((d, i) => estado(d.codigo as string, 50 + i, 0, 'marcada'))];
    const c2 = contarLaPulsacion('NOR-11', [...colaNor11, ...relleno], est);
    expect(c2.cribar.cumple).toBe(false);
    expect(c2.cribar.exigidos.find(e => e.codigo === 'CLI-12')).toMatchObject({ tanda: 'fuera', marcadas: 0 });
  });

  it('las tandas: 1 hasta el 5, 2 del 6 al 10, fuera desde el 11', () => {
    const cola = Array.from({ length: 11 }, (_, i) => doc(`T-${i + 1}`, i + 1, 0.99 - i / 100, [[i, 0]]));
    const c = contarLaPulsacion('NOR-11', cola, []);
    expect([5, 6, 10, 11].map(p => c.cola.find(d => d.puestoPorMarcas === p)?.tanda)).toEqual([1, 2, 2, 'fuera']);
  });

  it('cribar: el que entra entre los 10 sin ninguna marca se dice aparte', () => {
    const est = todoMarcado().map(x => (x.documentId === 'id-CLI-12' ? { ...x, estado: 'no_marcada' as const } : x));
    const c = contarLaPulsacion('NOR-11', colaNor11, est);
    expect(c.cribar.cumple).toBe(true);
    expect(c.cribar.entranSinMarcas).toEqual(['CLI-12']);
    expect(c.cribar.exigidos.find(e => e.codigo === 'CLI-12')?.tanda).toBe(2);
  });

  it('las dos reglas: todos los marcados y los 6 primeros; un documento sin marcas no lo elige ninguna', () => {
    const c = contarLaPulsacion('NOR-11', colaNor11, todoMarcado());
    expect(c.reglas.todosLosMarcados).toEqual({ seleccionados: ['FIN-01', 'CLI-13', 'RRHH-09', 'RRHH-10', 'CLI-12'], cumple: true, faltan: [], ademas: [] });
    const otras = new Set(['id-OPE-17#0', 'id-CLI-21#4', 'id-OTR-01#5']);
    const est = todoMarcado().map(x => (otras.has(`${x.documentId}#${x.consulta}`) ? { ...x, estado: 'marcada' as const } : x));
    const c2 = contarLaPulsacion('NOR-11', colaNor11, est);
    expect(c2.reglas.todosLosMarcados.cumple).toBe(true);
    expect(c2.reglas.todosLosMarcados.ademas).toEqual(['OPE-17', 'CLI-21', 'OTR-01']);
    expect(c2.reglas.seisPrimeros).toEqual({
      seleccionados: ['FIN-01', 'OPE-17', 'CLI-13', 'CLI-21', 'RRHH-09', 'RRHH-10'], cumple: false, faltan: ['CLI-12'], ademas: ['OPE-17', 'CLI-21'],
    });
  });

  it('los falsos amigos: parejas marcadas de las leídas y su puesto; el que no está en la cola, se dice', () => {
    const est = todoMarcado().map(x => (x.documentId === 'id-OPE-17' && x.consulta === 1 ? { ...x, estado: 'marcada' as const } : x));
    const c = contarLaPulsacion('NOR-11', colaNor11, est);
    expect(c.falsosAmigos).toEqual([
      { codigo: 'OPE-17', enLaCola: true, leidas: 2, marcadas: 1, puestoPorMarcas: 2, tanda: 1 },
      { codigo: 'OPE-18', enLaCola: false, leidas: 0, marcadas: 0, puestoPorMarcas: null, tanda: null },
      { codigo: 'CLI-21', enLaCola: true, leidas: 1, marcadas: 0, puestoPorMarcas: 7, tanda: 2 },
    ]);
  });
});

describe('las exigencias, atadas a lo medido', () => {
  const sql = (n: string) => readFileSync(`SQL_ENS_01_el_ensayo_${n}.sql`, 'utf8');
  it('cada frase es la de SQL_ENS_01: la marca del control y el choque con su analizado', () => {
    for (const [codigo, f] of Object.entries(FRASES)) {
      for (const nor of ['NOR-11', 'NOR-10'] as const) {
        const fila = sql(nor).split('\n').find(l => l.includes(`'${codigo}'`) && l.includes("'siembra'"));
        expect(fila, `${codigo} en ${nor}`).toBeDefined();
        expect(fila).toContain(`'${f.marca}'`);
        const choque = f.choque[nor];
        if (choque) expect(fila).toContain(`'${choque}'`);
        else expect(fila).toContain('NULL::text)');
      }
    }
  });
  it('los exigidos son los del punto d del arquitecto (20/12, 20:40), fijados antes de ver ninguna salida', () => {
    expect(EXIGENCIAS['NOR-11'].exigidos).toEqual(['CLI-13', 'CLI-12', 'FIN-01', 'RRHH-09', 'RRHH-10']);
    expect(EXIGENCIAS['NOR-10'].exigidos).toEqual(['CLI-12', 'CLI-01', 'OPE-01', 'OPE-16', 'WEB-01']);
    expect(EXIGENCIAS['NOR-11'].choque.map(p => `${p.codigo} ${p.consulta}→${p.trozo}`)).toEqual(['FIN-01 9→2', 'RRHH-09 2→2', 'RRHH-10 8→2']);
    expect(EXIGENCIAS['NOR-10'].choque.map(p => `${p.codigo} ${p.consulta}→${p.trozo}`)).toEqual(['OPE-16 36→1']);
    expect(EXIGENCIAS['NOR-10'].alMenosUna.map(p => `${p.codigo} ${p.consulta}→${p.trozo}`)).toEqual(['WEB-01 15→1', 'WEB-01 14→1', 'WEB-01 22→1']);
  });
  it('cada pareja exigida es de un control que choca con ese analizado', () => {
    for (const nor of ['NOR-11', 'NOR-10'] as const) {
      for (const p of [...EXIGENCIAS[nor].choque, ...EXIGENCIAS[nor].alMenosUna]) expect(FRASES[p.codigo]?.choque[nor], `${p.codigo} ${nor}`).toBeDefined();
    }
  });
  it('los códigos, con la guarda del dígito', () => {
    expect(casaConElCodigo('CLI-12_protocolo.md', 'CLI-12')).toBe(true);
    expect(casaConElCodigo('CLI-120_otro.md', 'CLI-12')).toBe(false);
    expect(casaConElCodigo('CLI-12', 'CLI-12')).toBe(true);
    expect(codigoDelNombre('RRHH-09_vacaciones.docx')).toBe('RRHH-09');
    expect(codigoDelNombre('sin codigo.txt')).toBeNull();
  });
});
