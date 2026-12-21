import { describe, it, expect } from 'vitest';
import { resumenDeLasAfirmaciones, type PeticionHecha, type SalidaDeUnaPasada } from './pasadas';
import { MANERAS, REGLAS, type Manera, type Regla } from './buscar';
import { SEPTIMO, casosDe, type CuentaDeLaPasada, type MotivoDelCaso } from './contar';
import type { CodigoDelAnalizado } from '../exigencias';

/** Una salida de mentira: todo «no_recuperada» y ningún documento marcado, salvo lo que se diga para frase/5. */
function salida(analizado: CodigoDelAnalizado, frase5: { casos?: Record<string, MotivoDelCaso>; documentos?: string[] } = {}): SalidaDeUnaPasada {
  const casos = casosDe(analizado);
  const porManera = Object.fromEntries(MANERAS.map(m => [m, Object.fromEntries(REGLAS.map(r => {
    const es = m === 'frase' && r === '5';
    return [r, {
      parejas: 0, leidas: 0, sinLeer: 0, marcadas: 0, porcentajeDeMarcas: null, marcadasPorDocumento: {},
      casos: Object.fromEntries(casos.map(c => [c.codigo, (es ? frase5.casos?.[c.codigo] : undefined) ?? 'no_recuperada'])),
      documentosQueChocanMarcados: es ? frase5.documentos ?? [] : [],
    }];
  }))])) as CuentaDeLaPasada['porManera'];
  const desde = { puesto: 3, score: 0.9 };
  return {
    estadoHttp: 200, analizado, porManera,
    casos: casos.map(c => ({
      codigo: c.codigo, candidato: c.candidato, aparte: c.aparte, previo: null,
      trozos: { analizado: [], candidato: [] },
      extraidas: { analizado: { delTrozo: 1, conElDato: 1 }, candidato: { delTrozo: 1, conElDato: 1 } },
      textos: { analizado: [], candidato: [] }, parejasDelCaso: 1,
      porManera: Object.fromEntries(MANERAS.map(m => [m, { desdeElAnalizado: desde, desdeElCandidato: { puesto: 7, score: 0.9 }, porRegla: {} as Record<Regla, MotivoDelCaso> }])) as Record<Manera, { desdeElAnalizado: { puesto: number; score: number } | null; desdeElCandidato: { puesto: number; score: number } | null; porRegla: Record<Regla, MotivoDelCaso> }>,
    })),
  };
}
const todoBien = (a: CodigoDelAnalizado) => salida(a, {
  casos: Object.fromEntries(casosDe(a).map(c => [c.codigo, 'cumple' as const])),
  documentos: casosDe(a).filter(c => !c.aparte).map(c => c.candidato),
});
const tres = (f: (pasada: number, a: CodigoDelAnalizado) => SalidaDeUnaPasada): PeticionHecha[] =>
  [1, 2, 3].flatMap(pasada => (['NOR-11', 'NOR-10'] as const).map(analizado => ({ pasada, analizado, salida: f(pasada, analizado) })));
const fila = (r: ReturnType<typeof resumenDeLasAfirmaciones>, m: Manera, g: Regla) => r.criterio.detalle.find(x => x.manera === m && x.regla === g);

describe('las tres pasadas, juntas', () => {
  it('con todo bien en frase/5, cumplen los dos escalones en frase/5 y ninguno en las demás', () => {
    const r = resumenDeLasAfirmaciones(tres((_, a) => todoBien(a)), 3);
    expect(fila(r, 'frase', '5')).toMatchObject({ estricto: { cumple: true, cumplen: '6 de 6' }, porDocumento: { cumple: true, cumplen: '5 de 5' } });
    expect(fila(r, 'asunto', '5')).toMatchObject({ estricto: { cumple: false, cumplen: '0 de 6' }, porDocumento: { cumple: false, cumplen: '0 de 5' } });
    expect(r.criterio.detalle).toHaveLength(12);
    expect(r.criterio.peticiones).toBe('6 bien de 6');
    expect(r.criterio.tabla[0]).toBe('frase/5: estricto 6 de 6 CUMPLE · por documento 5 de 5 CUMPLE');
  });
  it('TIC-01 cuenta en el estricto y no en el paso por documento', () => {
    const r = resumenDeLasAfirmaciones(tres((p, a) => (p === 2 && a === 'NOR-10'
      ? salida(a, { casos: { 'OPE-16': 'cumple', 'WEB-01': 'cumple', 'TIC-01': 'no_marcada' }, documentos: ['OPE-16', 'WEB-01'] })
      : todoBien(a))), 3);
    expect(fila(r, 'frase', '5')).toMatchObject({ estricto: { cumple: false, cumplen: '5 de 6' }, porDocumento: { cumple: true } });
    expect(fila(r, 'frase', '5')?.estricto.detalle.find(x => x.caso === 'NOR-10 · TIC-01')?.pasadas).toEqual(['cumple', 'no_marcada', 'cumple']);
  });
  it('un documento sin pareja marcada en una pasada no cumple el paso por documento', () => {
    const r = resumenDeLasAfirmaciones(tres((p, a) => (p === 3 && a === 'NOR-11'
      ? salida(a, { casos: Object.fromEntries(casosDe(a).map(c => [c.codigo, 'cumple' as const])), documentos: ['RRHH-09', 'FIN-01'] })
      : todoBien(a))), 3);
    expect(fila(r, 'frase', '5')?.porDocumento).toMatchObject({ cumple: false, cumplen: '4 de 5' });
    expect(fila(r, 'frase', '5')?.porDocumento.detalle.find(x => x.documento === 'NOR-11 · RRHH-10')?.pasadas).toEqual([true, true, false]);
  });
  it('una petición fallida o que falta no cumple, en ninguno de los dos escalones', () => {
    const peticiones = tres((p, a) => (p === 1 && a === 'NOR-11' ? { estadoHttp: 502, error: 'x' } : todoBien(a))).filter(x => !(x.pasada === 3 && x.analizado === 'NOR-10'));
    const r = resumenDeLasAfirmaciones(peticiones, 3);
    expect(r.criterio.peticiones).toBe('4 bien de 6');
    expect(fila(r, 'frase', '5')).toMatchObject({ estricto: { cumple: false, cumplen: '0 de 6' }, porDocumento: { cumple: false, cumplen: '0 de 5' } });
    expect(fila(r, 'frase', '5')?.estricto.detalle.find(x => x.caso === 'NOR-11 · FIN-01')?.pasadas).toEqual(['peticion_fallida', 'cumple', 'cumple']);
  });
  it('un estado distinto de 200 no cuenta aunque traiga cifras', () => {
    const r = resumenDeLasAfirmaciones(tres((p, a) => (p === 2 && a === 'NOR-10' ? { ...todoBien(a), estadoHttp: 502 } : todoBien(a))), 3);
    expect(r.criterio.peticiones).toBe('5 bien de 6');
    expect(fila(r, 'frase', '5')?.estricto.detalle.find(x => x.caso === 'NOR-10 · OPE-16')?.pasadas).toEqual(['cumple', 'peticion_fallida', 'cumple']);
  });
  it('aparte: TIC-01 y el séptimo, con sus puestos de los dos lados por pasada', () => {
    const r = resumenDeLasAfirmaciones(tres((_, a) => todoBien(a)), 3);
    expect(r.aparte.casos.map(c => c.caso)).toEqual([`NOR-11 · ${SEPTIMO.codigo}`, 'NOR-10 · TIC-01']);
    expect(r.aparte.casos[0].porPasada[0]).toMatchObject({ pasada: 1, porManera: { asunto: { desdeElAnalizado: { puesto: 3 }, desdeElCandidato: { puesto: 7 } } } });
    expect(r.aparte.casos[1].porReglaEnLasPasadas.frase['5']).toEqual(['cumple', 'cumple', 'cumple']);
  });
  it('los puestos de los cinco choques que no van aparte, por pasada y manera', () => {
    const r = resumenDeLasAfirmaciones(tres((_, a) => todoBien(a)), 3);
    expect(r.puestosDeLosChoques.map(x => x.caso)).toEqual(['NOR-11 · RRHH-09', 'NOR-11 · RRHH-10', 'NOR-11 · FIN-01', 'NOR-10 · OPE-16', 'NOR-10 · WEB-01']);
    expect(r.puestosDeLosChoques[0].porPasada[0]).toEqual({
      frase: { desdeElAnalizado: 3, desdeElCandidato: 7 }, asunto: { desdeElAnalizado: 3, desdeElCandidato: 7 }, mejor: { desdeElAnalizado: 3, desdeElCandidato: 7 },
    });
  });
  it('el detalle de los casos, sólo de la primera pasada', () => {
    const r = resumenDeLasAfirmaciones(tres((_, a) => todoBien(a)), 3);
    expect(r.porPasada.filter(p => 'casos' in p).map(p => p.pasada)).toEqual([1, 1]);
  });
});
