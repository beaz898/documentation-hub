import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  compararConDescarte, documentosAComparar, marcarPorTramo, textoActual,
  type DescarteConCitas, type HallazgoComparable, type TextoActual,
} from './descarte-por-tramo';
import {
  marcarLasDelRapido, marcarSinTumbar, lineaDelReconocimiento, SIN_DESCARTES, type DescartesDeLaOrg, type Marcable,
} from './marcar-descartes-del-rapido';
import { posicionDeLaCita, type PosicionDelHallazgo } from './posicion-de-las-citas';
import { prepararTexto, ubicarCita } from './ubicar-cita';
import { generateContentHash } from './hash-check';
import { huellaDeDescarte } from './descartes';

/**
 * PASO 6 DE LOS DESCARTES POR TRAMO (07/12/2026): la regla del director sobre textos sintéticos, para que cada número
 * (el 40 %, la cita mínima de 40, el ≥) tenga un caso que lo decide. Los textos son letras sin espacios ni signos:
 * `normalize` los deja igual, y cada posición es la del texto.
 */
function letras(semilla: number, n: number): string {
  let x = semilla;
  let s = '';
  for (let i = 0; i < n; i++) { x = (x * 1103515245 + 12345) % 2147483648; s += String.fromCharCode(97 + (x >> 16) % 26); }
  return s;
}
const TN = letras(7, 400);   // el analizado
const TE = letras(11, 400);  // el candidato
const N = 'aaaaaaaa-0000-0000-0000-000000000000';
const E = 'bbbbbbbb-0000-0000-0000-000000000000';
const OTRO = 'cccccccc-0000-0000-0000-000000000000';
const lado = (t: string) => ({ normalizado: prepararTexto(t), huella: generateContentHash(t), trozos: [] });
const textos = new Map<string, TextoActual>([[N, textoActual(TN)], [E, textoActual(TE)]]);

/** Un hallazgo publicado con sus dos citas y su posición, medida como la mide el paso 2. */
function hallazgo(citaN: string, citaE: string, extra: Partial<HallazgoComparable> = {}): HallazgoComparable {
  const posicion: PosicionDelHallazgo = { nuevo: posicionDeLaCita(lado(TN), citaN), existente: posicionDeLaCita(lado(TE), citaE) };
  return { newDocSays: citaN, existingDocSays: citaE, existingDocumentId: E, posicion, ...extra };
}
/** Un descarte de N y E, con sus citas en el orden canónico (N < E). */
const descarte = (citaN: string, citaE: string, huella = 'f'.repeat(64)): DescarteConCitas =>
  ({ huella, doc_a: N, cita_a: citaN, doc_b: E, cita_b: citaE });

const H = hallazgo(TN.slice(0, 100), TE.slice(200, 300));

describe('los textos sintéticos', () => {
  it('cada cita que se usa está una sola vez', () => {
    for (const [t, c] of [[TN, TN.slice(80, 130)], [TN, TN.slice(81, 131)], [TE, TE.slice(200, 300)], [TN, TN.slice(0, 39)]]) {
      const u = ubicarCita(t, c);
      expect(u.estado === 'ubicada' && u.apariciones.length).toBe(1);
    }
  });
});

describe('compararConDescarte — la regla', () => {
  it('el 40 % exacto llega (20 de 50 en un lado, el otro entero)', () => {
    expect(compararConDescarte(H, N, descarte(TN.slice(80, 130), TE.slice(200, 300)), textos))
      .toEqual({ resultado: 'mismo', porcentajes: { nuevo: 0.4, existente: 1 } });
  });

  it('un carácter menos no llega (19 de 50)', () => {
    expect(compararConDescarte(H, N, descarte(TN.slice(81, 131), TE.slice(200, 300)), textos))
      .toEqual({ resultado: 'distinto', porcentajes: { nuevo: 0.38, existente: 1 } });
  });

  it('entre el 39 y el 40 % tampoco llega (79 de 200)', () => {
    const largo = hallazgo(TN.slice(0, 200), TE.slice(200, 300));
    expect(compararConDescarte(largo, N, descarte(TN.slice(121, 321), TE.slice(200, 300)), textos))
      .toEqual({ resultado: 'distinto', porcentajes: { nuevo: 0.395, existente: 1 } });
  });

  it('tiene que llegar en LOS DOS lados', () => {
    expect(compararConDescarte(H, N, descarte(TN.slice(0, 100), TE.slice(281, 331)), textos))
      .toEqual({ resultado: 'distinto', porcentajes: { nuevo: 1, existente: 0.38 } });
  });

  it('la cita mínima, con la opción C (11/12): de 20 a 39 llega sólo ENTERA dentro (y lo dice); con 19, no; con 40, por el 40 %', () => {
    // 39 entera dentro de la cita del hallazgo (0-100): llega, y sólo por la corta
    expect(compararConDescarte(H, N, descarte(TN.slice(0, 39), TE.slice(200, 300)), textos))
      .toEqual({ resultado: 'mismo', porcentajes: { nuevo: 1, existente: 1 }, porLaCorta: true });
    // 39 que comparte 30 (77 %) sin estar entera: antes no llegaba por la cita mínima, y sigue sin llegar
    expect(compararConDescarte(H, N, descarte(TN.slice(70, 109), TE.slice(200, 300)), textos)?.resultado).toBe('distinto');
    // 19 entera dentro: por debajo del suelo de 20
    expect(compararConDescarte(H, N, descarte(TN.slice(0, 19), TE.slice(200, 300)), textos)?.resultado).toBe('distinto');
    // 40: por el 40 %, como siempre, sin la marca
    expect(compararConDescarte(H, N, descarte(TN.slice(0, 40), TE.slice(200, 300)), textos))
      .toEqual({ resultado: 'mismo', porcentajes: { nuevo: 1, existente: 1 } });
  });

  it('dos citas iguales en los dos lados son el mismo, aunque sean cortas y la huella no lo vea (mayúsculas)', () => {
    const corto = hallazgo(TN.slice(0, 20), TE.slice(0, 20));
    const d = descarte(TN.slice(0, 20).toUpperCase(), TE.slice(0, 20));
    expect(compararConDescarte(corto, N, d, textos)?.resultado).toBe('mismo');
    expect(huellaDeDescarte({ documentoEnRevision: N, coordenadas: { existingDocumentId: E, newDocSays: TN.slice(0, 20), existingDocSays: TE.slice(0, 20) } }))
      .not.toBe(huellaDeDescarte({ documentoEnRevision: N, coordenadas: { existingDocumentId: E, newDocSays: d.cita_a, existingDocSays: d.cita_b } }));
  });

  it('iguales en un solo lado y cortas no basta si el otro lado no está entero dentro (con la opción C, si lo está, sí)', () => {
    expect(compararConDescarte(hallazgo(TN.slice(0, 20), TE.slice(0, 20)), N, descarte(TN.slice(0, 20), TE.slice(1, 21)), textos)?.resultado)
      .toBe('distinto');
    expect(compararConDescarte(hallazgo(TN.slice(0, 20), TE.slice(0, 20)), N, descarte(TN.slice(0, 20), TE.slice(0, 21)), textos)?.resultado)
      .toBe('mismo');
  });

  it('el descarte guardado al revés (el analizado es el id mayor) se lee por sus documentos, no por su orden', () => {
    const alReves = { ...H, existingDocumentId: N };
    const d: DescarteConCitas = { huella: 'f'.repeat(64), doc_a: N, cita_a: TE.slice(200, 300), doc_b: E, cita_b: TN.slice(80, 130) };
    const t = new Map<string, TextoActual>([[E, textoActual(TN)], [N, textoActual(TE)]]);
    expect(compararConDescarte(alReves, E, d, t)).toEqual({ resultado: 'mismo', porcentajes: { nuevo: 0.4, existente: 1 } });
  });
});

describe('compararConDescarte — ante la duda, se enseña', () => {
  const d = descarte(TN.slice(0, 100), TE.slice(200, 300));
  it('el texto de hoy no es el de la posición guardada', () => {
    const otro = new Map(textos).set(E, textoActual(TE + 'x'));
    expect(compararConDescarte(H, N, d, otro)).toEqual({ resultado: 'sin_comprobar' });
  });
  it('la cita del descarte ya no está en el texto', () => {
    expect(compararConDescarte(H, N, descarte(TN.slice(0, 100), 'zzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzz'), textos)).toEqual({ resultado: 'sin_comprobar' });
  });
  it('la cita publicada no estaba ubicada (fila de tabla, no encontrada) o no tiene posición', () => {
    const fila = { ...H, posicion: { ...H.posicion!, existente: { estado: 'fila_de_tabla' as const, huellaDelTexto: generateContentHash(TE) } } };
    expect(compararConDescarte(fila, N, d, textos)).toEqual({ resultado: 'sin_comprobar' });
    expect(compararConDescarte({ ...H, posicion: undefined }, N, d, textos)).toEqual({ resultado: 'sin_comprobar' });
  });
  it('sin el texto de un lado', () => {
    expect(compararConDescarte(H, N, d, new Map([[N, textoActual(TN)]]))).toEqual({ resultado: 'sin_comprobar' });
  });
  it('no se compara: otros documentos, el mismo documento a los dos lados, lo tabular, o sin documento en revisión', () => {
    expect(compararConDescarte(H, N, { ...d, doc_b: OTRO }, textos)).toBeNull();
    expect(compararConDescarte(H, N, { ...d, doc_b: N }, textos)).toBeNull();
    expect(compararConDescarte({ ...H, existingDocumentId: N }, N, { ...d, doc_a: N, doc_b: N }, textos)).toBeNull();
    expect(compararConDescarte({ ...H, origen: 'diff_tabular' }, N, d, textos)).toBeNull();
    expect(compararConDescarte(H, null, d, textos)).toBeNull();
  });
});

describe('marcarPorTramo', () => {
  const debajo = descarte(TN.slice(81, 131), TE.slice(200, 300), '1'.repeat(64));
  const llega = descarte(TN.slice(80, 130), TE.slice(200, 300), '2'.repeat(64));
  const mejor = descarte(TN.slice(10, 90), TE.slice(200, 300), '3'.repeat(64));

  it('marca con el descarte de mejor porcentaje en su lado más bajo, y no toca nada más del hallazgo', () => {
    const r = marcarPorTramo([H], { documentoEnRevision: N, descartes: [debajo, llega, mejor], textos });
    // El rastro lleva el mejor; el hallazgo, TODOS los que lo reconocen (para que «restaurar» los borre todos).
    expect(r.lista).toEqual([{ ...H, dismissed: true, descartesQueLoReconocen: ['2'.repeat(64), '3'.repeat(64)] }]);
    expect(r.reconocidos).toEqual([{ indice: 0, huellaDelDescarte: '3'.repeat(64), porcentajes: { nuevo: 1, existente: 1 } }]);
    expect([r.porDebajo, r.sinComprobar]).toEqual([0, 0]);
  });

  it('cuenta por hallazgo: por debajo, sin comprobar, y nada si no tiene descartes de su par', () => {
    const sinPos = { ...H, posicion: undefined };
    const ajeno = { ...H, existingDocumentId: OTRO };
    const r = marcarPorTramo<HallazgoComparable & { dismissed?: boolean }>([H, sinPos, ajeno], { documentoEnRevision: N, descartes: [debajo], textos });
    expect(r.lista.map(h => h.dismissed)).toEqual([undefined, undefined, undefined]);
    expect([r.reconocidos.length, r.porDebajo, r.sinComprobar]).toEqual([0, 1, 1]);
  });

  it('el ya reconocido por la huella no se cuenta, pero gana las huellas de los otros que lo reconocen', () => {
    const yaTachado = { ...H, dismissed: true, descartesQueLoReconocen: ['a'.repeat(64)] };
    const r = marcarPorTramo([yaTachado], { documentoEnRevision: N, descartes: [debajo, llega, mejor], textos });
    expect([r.reconocidos.length, r.porDebajo, r.sinComprobar]).toEqual([0, 0, 0]);
    expect(r.lista[0].descartesQueLoReconocen).toEqual(['a'.repeat(64), '2'.repeat(64), '3'.repeat(64)]);
    expect(r.lista[0].dismissed).toBe(true);
  });

  it('el ya tachado sin ningún otro que lo reconozca sale tal cual', () => {
    const yaTachado = { ...H, dismissed: true, descartesQueLoReconocen: ['a'.repeat(64)] };
    const r = marcarPorTramo([yaTachado], { documentoEnRevision: N, descartes: [debajo], textos });
    expect(r.lista[0]).toBe(yaTachado);
    expect([r.porDebajo, r.sinComprobar]).toEqual([0, 0]);
  });

  it('las huellas no se repiten', () => {
    const yaTachado = { ...H, dismissed: true, descartesQueLoReconocen: ['2'.repeat(64)] };
    const r = marcarPorTramo([yaTachado], { documentoEnRevision: N, descartes: [llega], textos });
    expect(r.lista[0].descartesQueLoReconocen).toEqual(['2'.repeat(64)]);
  });

  it('documentosAComparar: los dos documentos de los hallazgos con algún descarte de su par, y nada más', () => {
    expect(documentosAComparar([H, { ...H, existingDocumentId: OTRO }], N, [llega]).sort()).toEqual([N, E]);
    expect(documentosAComparar([{ ...H, existingDocumentId: OTRO }], N, [llega])).toEqual([]);
    expect(documentosAComparar([H], null, [llega])).toEqual([]);
  });
});

describe('marcarLasDelRapido', () => {
  const llega = descarte(TN.slice(80, 130), TE.slice(200, 300), '2'.repeat(64));
  const porHuella = huellaDeDescarte({ documentoEnRevision: N, coordenadas: { existingDocumentId: E, newDocSays: 'x'.repeat(50), existingDocSays: 'y'.repeat(50) } })!;
  const yaDescartado = { ...hallazgo(TN.slice(300, 350), TE.slice(300, 350)), newDocSays: 'x'.repeat(50), existingDocSays: 'y'.repeat(50) } as Marcable;
  const pedidos: string[][] = [];
  const leer = async (ids: string[]) => { pedidos.push(ids); return new Map(ids.filter(i => i === E).map(i => [i, TE] as [string, string])); };

  it('la huella primero, después el tramo con el texto recién analizado (no se relee) y el candidato leído; los cuatro contadores', async () => {
    pedidos.length = 0;
    const r = await marcarLasDelRapido({ discrepancies: [H as Marcable, yaDescartado], minorInconsistencies: [] }, {
      documentoEnRevision: N, descartes: { huellas: new Set([porHuella]), conCitas: [llega] }, leerTextos: leer, analizado: { id: N, texto: TN },
    });
    expect(r.discrepancies!.map(h => h.dismissed)).toEqual([true, true]);
    expect(r.discrepancies!.map(h => h.descartesQueLoReconocen)).toEqual([['2'.repeat(64)], [porHuella]]);
    expect(r.minorInconsistencies).toEqual([]);
    expect(pedidos).toEqual([[E]]);
    expect(r.contadores).toEqual({
      'descartes.reconocidos_por_huella': 1, 'descartes.reconocidos_por_tramo': 1, 'descartes.tramo_por_debajo': 0, 'descartes.tramo_sin_comprobar': 0,
      'descartes.por_cita_corta': 0,
    });
    expect(r.reconocidos).toEqual([{ indice: 0, lista: 'discrepancies', huellaDelDescarte: '2'.repeat(64), porcentajes: { nuevo: 0.4, existente: 1 } }]);
  });

  it('el tachado por la huella también gana las huellas de los descartes que lo reconocen por tramo, aunque no quede ninguno pendiente', async () => {
    pedidos.length = 0;
    const mismasCitas = hallazgo(TN.slice(80, 130), TE.slice(200, 300)) as Marcable;
    const suHuella = huellaDeDescarte({ documentoEnRevision: N, coordenadas: { existingDocumentId: E, newDocSays: mismasCitas.newDocSays!, existingDocSays: mismasCitas.existingDocSays! } })!;
    const r = await marcarLasDelRapido({ discrepancies: [mismasCitas] }, {
      documentoEnRevision: N, descartes: { huellas: new Set([suHuella]), conCitas: [llega] }, leerTextos: leer, analizado: { id: N, texto: TN },
    });
    expect(pedidos).toEqual([[E]]);
    expect(r.discrepancies![0].descartesQueLoReconocen).toEqual([suHuella, '2'.repeat(64)]);
    expect(Object.values(r.contadores)).toEqual([1, 0, 0, 0, 0]);
  });

  it('si la lectura de los textos lanza, no se tacha nada por tramo y se cuenta sin comprobar', async () => {
    const r = await marcarLasDelRapido({ discrepancies: [H as Marcable] }, {
      documentoEnRevision: N, descartes: { huellas: new Set(['2'.repeat(64)]), conCitas: [llega] },
      leerTextos: async () => { throw new Error('caída'); }, analizado: { id: N, texto: TN },
    });
    expect(r.discrepancies![0].dismissed).toBeUndefined();
    expect(r.contadores['descartes.tramo_sin_comprobar']).toBe(1);
  });

  it('sin descartes con citas (o al reabrir un exhaustivo) no se lee ningún texto, y los contadores salen a cero', async () => {
    pedidos.length = 0;
    const r = await marcarLasDelRapido({ discrepancies: [H as Marcable] }, { documentoEnRevision: N, descartes: SIN_DESCARTES, leerTextos: leer });
    expect(pedidos).toEqual([]);
    expect(r.discrepancies).toEqual([H]);
    expect(Object.values(r.contadores)).toEqual([0, 0, 0, 0, 0]);
  });

  it('el grupo (fase 2a de los grupos) sobrevive al marcado: tachada por la huella, por tramo y sin tachar', async () => {
    const g = (k: number) => ({ id: `g${k}`, titulo: `T${k}`, sitio: k * 10, frase: k - 1 });
    const libre = hallazgo(TN.slice(300, 350), TE.slice(0, 50)) as Marcable;
    const lista = [{ ...H, grupo: g(1) }, { ...yaDescartado, grupo: g(2) }, { ...libre, grupo: g(3) }] as unknown as Marcable[];
    const r = await marcarLasDelRapido({ discrepancies: lista }, {
      documentoEnRevision: N, descartes: { huellas: new Set([porHuella]), conCitas: [llega] }, leerTextos: leer, analizado: { id: N, texto: TN },
    });
    expect(r.discrepancies!.map(h => h.dismissed)).toEqual([true, true, undefined]);
    expect(r.discrepancies!.map(h => (h as { grupo?: unknown }).grupo)).toEqual([g(1), g(2), g(3)]);
    const s = await marcarSinTumbar({ discrepancies: lista }, {
      documentoEnRevision: N, leerDescartes: async () => { throw new Error('caída'); }, conTramo: true, leerTextos: leer,
    });
    expect(s.discrepancies!.map(h => (h as { grupo?: unknown }).grupo)).toEqual([g(1), g(2), g(3)]);
  });

  it('el rastro: qué descarte y los dos porcentajes, sin texto', () => {
    expect(lineaDelReconocimiento('id-1', { indice: 2, lista: 'minorInconsistencies', huellaDelDescarte: 'ab', porcentajes: { nuevo: 0.4, existente: 1 } }))
      .toBe('[descartes] reconocido por tramo | analisis=id-1 | minorInconsistencies[2] | descarte=ab | nuevo=40.0 % | existente=100.0 %');
  });
});

describe('marcarSinTumbar — una pieza de marcado no tumba un análisis', () => {
  const llega = descarte(TN.slice(80, 130), TE.slice(200, 300), '2'.repeat(64));
  const porHuella = huellaDeDescarte({ documentoEnRevision: N, coordenadas: { existingDocumentId: E, newDocSays: 'x'.repeat(50), existingDocSays: 'y'.repeat(50) } })!;
  const yaDescartado = { ...hallazgo(TN.slice(300, 350), TE.slice(300, 350)), newDocSays: 'x'.repeat(50), existingDocSays: 'y'.repeat(50) } as Marcable;
  const conLosDos = async (): Promise<DescartesDeLaOrg> => ({ huellas: new Set([porHuella]), conCitas: [llega] });
  const leerBien = async (ids: string[]) => new Map(ids.filter(i => i === E).map(i => [i, TE] as [string, string]));
  // Un texto que no es texto hace lanzar al tramo (fuera de la lectura protegida), y no a la huella.
  const leerRoto = async () => new Map([[E, 42 as unknown as string]]);
  const base = { documentoEnRevision: N, analizado: { id: N, texto: TN } };

  it('sin fallos: lo mismo que marcarLasDelRapido, y los dos fallo_* a cero', async () => {
    const r = await marcarSinTumbar({ discrepancies: [H as Marcable, yaDescartado] }, { ...base, leerDescartes: conLosDos, conTramo: true, leerTextos: leerBien });
    expect(r.discrepancies!.map(h => h.dismissed)).toEqual([true, true]);
    expect(r.contadores['descartes.reconocidos_por_tramo']).toBe(1);
    expect(r.contadores['descartes.fallo_solo_huella']).toBe(0);
    expect(r.contadores['descartes.fallo_sin_marcar']).toBe(0);
  });

  it('si lanza el tramo, se marca sólo por la huella y se cuenta', async () => {
    const r = await marcarSinTumbar({ discrepancies: [H as Marcable, yaDescartado] }, { ...base, leerDescartes: conLosDos, conTramo: true, leerTextos: leerRoto });
    expect(r.discrepancies!.map(h => h.dismissed)).toEqual([undefined, true]);
    expect(r.contadores).toEqual({
      'descartes.reconocidos_por_huella': 1, 'descartes.reconocidos_por_tramo': 0, 'descartes.tramo_por_debajo': 0, 'descartes.tramo_sin_comprobar': 0,
      'descartes.por_cita_corta': 0,
      'descartes.fallo_solo_huella': 1, 'descartes.fallo_sin_marcar': 0,
    });
  });

  it('si lanza también la huella, sale sin marcar, tal cual, y se cuenta', async () => {
    const roto = [null as unknown as Marcable, yaDescartado];
    const r = await marcarSinTumbar({ discrepancies: roto }, { ...base, leerDescartes: conLosDos, conTramo: true, leerTextos: leerBien });
    expect(r.discrepancies).toBe(roto);
    expect(r.contadores).toEqual({ 'descartes.fallo_solo_huella': 0, 'descartes.fallo_sin_marcar': 1 });
  });

  it('si lanza la lectura de los descartes, sale sin marcar y se cuenta', async () => {
    const lista = [yaDescartado];
    const r = await marcarSinTumbar({ discrepancies: lista }, {
      ...base, leerDescartes: async () => { throw new Error('caída'); }, conTramo: true, leerTextos: leerBien,
    });
    expect(r.discrepancies).toBe(lista);
    expect(r.contadores).toEqual({ 'descartes.fallo_solo_huella': 0, 'descartes.fallo_sin_marcar': 1 });
  });

  it('sin tramo (reabrir un exhaustivo): no lee textos, marca por la huella', async () => {
    const pedidos: string[][] = [];
    const r = await marcarSinTumbar({ discrepancies: [H as Marcable, yaDescartado] }, {
      documentoEnRevision: N, leerDescartes: conLosDos, conTramo: false, leerTextos: async ids => { pedidos.push(ids); return new Map(); },
    });
    expect(pedidos).toEqual([]);
    expect(r.discrepancies!.map(h => h.dismissed)).toEqual([undefined, true]);
  });
});

describe('el cableado (se lee el código: las rutas no se ejecutan en vitest)', () => {
  const rapido = readFileSync('app/api/analyze-v2/route.ts', 'utf8');
  // Desde el 10/12 (fase 3b) el marcado de lo guardado vive en `marcar-analisis-guardado.ts`, y lo llaman la bandeja y
  // «Requiere decisión».
  const bandeja = readFileSync('lib/analysis/marcar-analisis-guardado.ts', 'utf8');
  const rutasDeLoGuardado = [
    readFileSync('app/api/documents/[id]/analysis/route.ts', 'utf8'),
    readFileSync('app/api/analysis-results/[id]/route.ts', 'utf8'),
  ];

  it('analyze-v2 guarda el análisis SIN marcar, con los contadores, y responde con las listas marcadas', () => {
    expect(rapido).toContain('analysis: { ...analysis, pipelineCounters: mergeCounters(analysis.pipelineCounters, contadoresDeLosTrozos, marcado.contadores, puerta.contadores) },');
    expect(rapido).toContain('discrepancies: marcado.discrepancies,');
    expect(rapido).toContain('minorInconsistencies: marcado.minorInconsistencies,');
    // Desde el 07/12 (paso 4), el documento de los descartes (`documento-de-los-descartes.test.ts`).
    expect(rapido).toContain('analizado: descartesDe.documento ? { id: descartesDe.documento, texto: stripSegmentationMarkers(text) } : undefined,');
    expect(rapido.indexOf('const marcado = await marcarSinTumbar(')).toBeLessThan(rapido.indexOf('const saveResult = await saveAnalysisResult('));
    expect(rapido).toContain('leerDescartes: () => leerDescartesConCitas(supabase, orgId),');
    expect(rapido).toContain('conTramo: true,');
  });

  it('al reabrir, el tramo sólo en los rápidos; los exhaustivos, por la huella', () => {
    expect(bandeja).toContain('const marcado = await marcarSinTumbar(');
    expect(bandeja).toContain(`conTramo: fila.analysis_type === 'quick',`);
    expect(bandeja).toContain('leerDescartes: () => leerDescartesConCitas(supabase, orgId),');
    for (const ruta of rutasDeLoGuardado) expect(ruta).toContain('await marcarAnalisisGuardado(supabase, org.orgId, ');
  });

  it('ninguna ruta llama a las piezas que pueden lanzar sin la protección', () => {
    for (const ruta of [rapido, bandeja, ...rutasDeLoGuardado]) {
      expect(ruta).not.toMatch(/await (marcarLasDelRapido|leerDescartesConCitas)\(/);
    }
  });

  it('el exhaustivo queda como estaba: el worker sigue leyendo sólo las huellas', () => {
    const worker = readFileSync('worker/src/index.ts', 'utf8');
    expect(worker).toContain(`import { leerDescartes } from '../../lib/analysis/descartes';`);
    expect(worker).not.toMatch(/marcar-descartes-del-rapido|descarte-por-tramo/);
  });
});
