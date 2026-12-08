import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { huellaDeDescarte } from './descartes';
import type { DescarteConCitas } from './descarte-por-tramo';
import { SIN_DESCARTES, type DescartesDeLaOrg } from './marcar-descartes-del-rapido';
import { posicionDeLaCita, preparar } from './posicion-de-las-citas';
import { problemasDeLaBandeja, type AnalisisDeLaBandeja } from './problemas-de-la-bandeja';

/**
 * LA CIFRA DE LA BANDEJA (fase 2a de los grupos, 08/12/2026): marcada al leer con el marcado del reabrir, sin leer
 * ningún texto para un documento sin descartes con citas, y sin tumbar nada. Textos sintéticos, como en
 * `descarte-por-tramo.test.ts`: letras sin espacios, que `normalize` deja igual.
 */
function letras(semilla: number, n: number): string {
  let x = semilla;
  let s = '';
  for (let i = 0; i < n; i++) { x = (x * 1103515245 + 12345) % 2147483648; s += String.fromCharCode(97 + (x >> 16) % 26); }
  return s;
}
const TN = letras(7, 400);
const TE = letras(11, 400);
const N = 'aaaaaaaa-0000-0000-0000-000000000000';
const E = 'bbbbbbbb-0000-0000-0000-000000000000';
const OTRO = 'cccccccc-0000-0000-0000-000000000000';

/** Una contradicción del rápido con su posición (como la mide el paso 2) y su grupo. */
const punto = (n0: number, e0: number, grupo: string, extra: Record<string, unknown> = {}) => {
  const citaN = TN.slice(n0, n0 + 50), citaE = TE.slice(e0, e0 + 50);
  return {
    newDocSays: citaN, existingDocSays: citaE, existingDocumentId: E, confirmedBy: 'juicio', grupo: { id: grupo, titulo: grupo },
    posicion: { nuevo: posicionDeLaCita(preparar({ texto: TN, trozos: [] }), citaN), existente: posicionDeLaCita(preparar({ texto: TE, trozos: [] }), citaE) },
    ...extra,
  };
};
const huella = (p: ReturnType<typeof punto>) =>
  huellaDeDescarte({ documentoEnRevision: N, coordenadas: { existingDocumentId: E, newDocSays: p.newDocSays, existingDocSays: p.existingDocSays } })!;
const conCitas = (p: ReturnType<typeof punto>, h = 'f'.repeat(64), docB = E): DescarteConCitas =>
  ({ huella: h, doc_a: N, cita_a: p.newDocSays, doc_b: docB, cita_b: p.existingDocSays });

const A1 = punto(0, 0, 'A'), A2 = punto(100, 100, 'A'), B1 = punto(200, 200, 'B');
const rapido = (discrepancies: unknown[], documento = N): AnalisisDeLaBandeja => ({ documento, analysis: { discrepancies }, tipo: 'quick' });

function lecturas(descartes: DescartesDeLaOrg | (() => Promise<DescartesDeLaOrg>)) {
  const pedidosDescartes: number[] = [];
  const pedidosTextos: string[][] = [];
  return {
    pedidosDescartes, pedidosTextos,
    leerDescartes: async () => { pedidosDescartes.push(1); return typeof descartes === 'function' ? descartes() : descartes; },
    leerTextos: async (ids: string[]) => { pedidosTextos.push(ids); return new Map(ids.map(id => [id, id === N ? TN : TE] as [string, string])); },
    reloj: () => 1000,
  };
}
const vacio = (): DescartesDeLaOrg => ({ huellas: new Set(), conCitas: [] });

describe('problemasDeLaBandeja', () => {
  afterEach(() => vi.restoreAllMocks());
  const callar = () => { vi.spyOn(console, 'log').mockImplementation(() => {}); vi.spyOn(console, 'warn').mockImplementation(() => {}); };

  it('sin descartes: cuenta los grupos, lee los descartes UNA vez para toda la bandeja y ningún texto', async () => {
    callar();
    const l = lecturas(vacio());
    const x = rapido([A1, A2, B1]), y = rapido([B1]);
    const r = await problemasDeLaBandeja([x, y], l);
    expect([r.get(x), r.get(y)]).toEqual([{ problemas: 2, marcado: true }, { problemas: 1, marcado: true }]);
    expect(l.pedidosDescartes).toEqual([1]);
    expect(l.pedidosTextos).toEqual([]);
  });

  it('sin contradicciones (o sin análisis) no lee ni los descartes', async () => {
    callar();
    const l = lecturas(vacio());
    const x = rapido([]), y: AnalisisDeLaBandeja = { documento: N, analysis: null, tipo: 'quick' };
    const r = await problemasDeLaBandeja([x, y], l);
    expect([r.get(x), r.get(y)]).toEqual([{ problemas: 0, marcado: true }, null]);
    expect(l.pedidosDescartes).toEqual([]);
  });

  it('por la huella: un grupo descartado entero no cuenta, uno descartado a medias sí; sin leer textos', async () => {
    callar();
    const l = lecturas({ huellas: new Set([huella(A1), huella(B1)]), conCitas: [] });
    const x = rapido([A1, A2, B1]);
    expect((await problemasDeLaBandeja([x], l)).get(x)).toEqual({ problemas: 1, marcado: true });
    expect(l.pedidosTextos).toEqual([]);
  });

  it('por tramo: lee los textos de la pareja, una sola consulta aunque la pidan dos análisis, y descarta', async () => {
    callar();
    const l = lecturas({ huellas: new Set(['f'.repeat(64)]), conCitas: [conCitas(punto(0, 0, 'X'))] });
    const x = rapido([A1, B1]), y = rapido([A1]);
    const r = await problemasDeLaBandeja([x, y], l);
    expect([r.get(x), r.get(y)]).toEqual([{ problemas: 1, marcado: true }, { problemas: 0, marcado: true }]);
    expect(l.pedidosTextos).toEqual([[N, E]]);
  });

  it('un descarte con citas de OTRA pareja no cuesta ninguna lectura de texto', async () => {
    callar();
    const l = lecturas({ huellas: new Set(['f'.repeat(64)]), conCitas: [conCitas(A1, 'f'.repeat(64), OTRO)] });
    const x = rapido([A1, B1]);
    expect((await problemasDeLaBandeja([x], l)).get(x)).toEqual({ problemas: 2, marcado: true });
    expect(l.pedidosTextos).toEqual([]);
  });

  it('el exhaustivo se marca sólo por la huella, como al reabrir: no lee textos', async () => {
    callar();
    const l = lecturas({ huellas: new Set(['f'.repeat(64)]), conCitas: [conCitas(A1)] });
    const x = { ...rapido([A1, B1]), tipo: 'exhaustive' };
    expect((await problemasDeLaBandeja([x], l)).get(x)).toEqual({ problemas: 2, marcado: true });
    expect(l.pedidosTextos).toEqual([]);
  });

  it('si los descartes no se pudieron leer (SIN_DESCARTES) o la lectura lanza: sin descartar, marcado false, y se cuenta', async () => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    for (const fallo of [SIN_DESCARTES, async () => { throw new Error('caída'); }] as const) {
      log.mockClear();
      const l = lecturas(fallo as DescartesDeLaOrg | (() => Promise<DescartesDeLaOrg>));
      const x = rapido([A1, A2, B1]), y = rapido([B1]);
      const r = await problemasDeLaBandeja([x, y], l);
      expect([r.get(x), r.get(y)]).toEqual([{ problemas: 2, marcado: false }, { problemas: 1, marcado: false }]);
      expect(l.pedidosDescartes).toEqual([1]);
      expect(log.mock.calls[0][0]).toContain('| degradados=2 |');
    }
  });

  it('si el marcado lanza o sólo marca por la huella: la cifra sin descartar, marcado false, y se cuenta', async () => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});
    const lanza = async () => { throw new Error('caída'); };
    const soloHuella = async () => ({
      discrepancies: [{ ...A1, dismissed: true }, B1], minorInconsistencies: undefined, reconocidos: [],
      contadores: { 'descartes.fallo_solo_huella': 1, 'descartes.fallo_sin_marcar': 0 },
    });
    for (const marcar of [lanza, soloHuella]) {
      log.mockClear();
      const x = rapido([A1, B1]);
      const r = await problemasDeLaBandeja([x], { ...lecturas(vacio()), marcar: marcar as never });
      expect(r.get(x)).toEqual({ problemas: 2, marcado: false });
      expect(log.mock.calls[0][0]).toContain('| degradados=1 |');
    }
  });

  it('un jsonb raro (nulos o cadenas entre las contradicciones) no tumba: se cuentan sólo los objetos', async () => {
    callar();
    const x = rapido([null, A1, 'x', B1]);
    expect((await problemasDeLaBandeja([x], lecturas(vacio()))).get(x)).toEqual({ problemas: 2, marcado: true });
  });

  it('el registro: una línea, sólo números; con_textos cuenta sólo los análisis que pidieron textos', async () => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});
    const l = lecturas({ huellas: new Set(['f'.repeat(64)]), conCitas: [conCitas(A1)] });
    const exhaustivo = { ...rapido([B1]), tipo: 'exhaustive' };
    await problemasDeLaBandeja([rapido([A1, B1]), exhaustivo, rapido([]), { documento: N, analysis: null, tipo: null }], l);
    expect(log.mock.calls.map(c => c[0])).toEqual([
      `[bandeja] problemas | analisis=4 | marcados=2 | con_textos=1 | consultas_de_texto=1 | caracteres=800 | tramo_sin_comprobar=0 | degradados=0 | ms=0`,
    ]);
  });
});

describe('el cableado de la bandeja (se lee el código)', () => {
  const ruta = readFileSync('app/api/documents/review-list/route.ts', 'utf8');
  it('review-list pide analysis_type, llama a la pieza con las lecturas del marcado y devuelve la cifra junto a lo de hoy', () => {
    expect(ruta).toContain("'style_problems_found, recommendation, created_at, analysis_type'");
    expect(ruta).toContain('await problemasDeLaBandeja(aMarcar, {');
    expect(ruta).toContain('leerDescartes: () => leerDescartesConCitas(supabase, orgId),');
    expect(ruta).toContain('leerTextos: (ids) => leerTextosActuales(supabase, orgId, ids),');
    expect(ruta).toContain('problems: problemasDe.get(a)?.problemas ?? null,');
    expect(ruta).toContain('contradictions: a.contradictions_found,');
  });
  it('la cuenta no se escribe dos veces: la pieza de la bandeja usa contarProblemas', () => {
    expect(readFileSync('lib/analysis/problemas-de-la-bandeja.ts', 'utf8')).toContain("import { contarProblemas");
  });
});
