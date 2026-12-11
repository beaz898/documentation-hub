import { readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import { extractSegments, joinSegments, stripSegmentationMarkers } from '@/lib/chunking';
import { marcarPorTramo, textoActual, type DescarteConCitas, type TextoActual } from './descarte-por-tramo';
import { agrupar } from './grupos-de-hallazgos';
import { marcarSinTumbar, type Marcable } from './marcar-descartes-del-rapido';
import { recordar } from './memoria-de-hallazgos';
import { normalize } from './normalize';
import { posicionDeLaCita, preparar } from './posicion-de-las-citas';
import type { FinalAnalysis } from './tipos-del-analisis-publicado';

/**
 * LA OPCIÓN C (director, 11/12/2026): una cita de 20 a 39 entera dentro de la otra vale en su lado también para la
 * identidad (memoria y descartes), y en la memoria se queda el mayor número de tarjetas distintas (corrección del 11/12, `que-se-queda.test.ts`).
 * LA PRUEBA OBLIGADA: las 16 tarjetas de NOR-11 de la pasada del 10/12 a las 20:39, con sus citas literales (las de
 * `SQL_CHG_14` y `SQL_CHG_13`, archivadas en claude/Predicciones_34_Conflicto_Normativo.md) sobre los textos de
 * corpus-pruebas/. La primera prueba comprueba que cada cita está en su texto y mide lo que midió `SQL_CHG_14`.
 * Las fechas `desde` son las de la pasada de las 14:10 (SQL_CHG_13); las de T1, T6 y T13, aproximadas: sólo deciden el
 * título y el id del grupo, y aquí se miran sobre la pasada que las trae.
 */
type Contradiccion = FinalAnalysis['discrepancies'][number];
const N11 = 'nor-11';
const C12 = 'cli-12';
const C13 = 'cli-13';

const N70 = 'en un punto de retirada centralizado, ubicado en la clínica de Chamberí';
const N67 = 'un punto de retirada centralizado, ubicado en la clínica de Chamberí';
const N57 = 'ubicado en la clínica de Chamberí, desde donde se coordina';
const N33 = 'ubicado en la clínica de Chamberí';
const L1 = 'El punto de retirada centralizado para las tres clínicas de la red se encuentra en la clínica de Retiro';
const L2 = 'se encuentra en la clínica de Retiro, que es el centro de referencia logística de residuos sanitarios de Dentavia';
const S = 'se encuentra en la clínica de Retiro';
const NEGRO = 'se depositan en el contenedor negro habilitado en cada gabinete';
const QUINTO = 'El Coordinador de Calidad de cada clínica revisa trimestralmente el cumplimiento de los criterios descritos en este apartado mediante observación directa del área de almacenamiento intermedio y de los gabinetes';

const t = (n: number, cand: string, nuevo: string, existente: string, desde: string, juez = false): Contradiccion => ({
  topic: `T${n}`, newDocSays: nuevo, existingDocSays: existente, existingDocumentId: cand,
  existingDocument: cand === C12 ? 'CLI-12_manual-calidad-clinica.docx' : 'CLI-13_instrucciones-clinicas-residuos.docx',
  confirmedBy: 'juicio', confidence: 'alta', memoria: { encontradaPorElJuez: juez, desde },
} as Contradiccion);
const LAS_16 = (): Contradiccion[] => [
  t(1, C13, 'los contenedores de residuos del grupo III no pueden permanecer en el área de almacenamiento intermedio más de 72 horas desde el momento en que se cierran',
    'ningún contenedor de residuos del grupo III debe permanecer en el almacén intermedio más de 7 días naturales desde que se cierra', '2026-10-26T12:28:00.000Z', true),
  t(2, C13, N70, L1, '2026-10-26T12:30:24.695Z', true),
  t(3, C13, 'que se depositan en bolsa de color amarillo dentro del contenedor correspondiente de cada gabinete', NEGRO, '2026-10-26T12:31:58.323Z'),
  t(4, C13, 'se depositan siempre en el contenedor o bolsa de color amarillo', NEGRO, '2026-10-26T12:30:24.695Z'),
  t(5, C13, N33, S, '2026-10-26T22:36:40.706Z'),
  t(6, C13, 'En ningún caso se depositan en el contenedor negro de zona común', NEGRO, '2026-10-26T12:28:43.224Z', true),
  t(7, C12, QUINTO, 'Las auditorías internas las realiza siempre personal ajeno al área auditada, habitualmente el Coordinador de Calidad de otra clínica de la red, para garantizar independencia de criterio.', '2026-10-26T12:28:43.224Z'),
  t(8, C13, N67, S, '2026-10-28T07:48:53.212Z'),
  t(9, C13, N33, L1, '2026-10-26T22:37:46.890Z'),
  t(10, C12, `${QUINTO},`, 'El Coordinador de Calidad de la propia clínica participa en la auditoría como interlocutor, pero no como auditor de su propia área.', '2026-10-26T12:30:24.695Z', true),
  t(11, C12, 'con independencia de la experiencia previa acreditada en otro centro sanitario',
    'su expediente formativo individual le acompaña íntegramente, y el Coordinador de Calidad de la clínica de destino revisa si la formación recibida sigue siendo válida', '2026-11-03T07:13:48.596Z'),
  t(12, C13, N70, S, '2026-10-28T07:34:17.403Z'),
  t(13, C13, N57, L2, '2026-10-26T12:30:00.000Z'),
  t(14, C13, 'se depositan en bolsa de color amarillo', NEGRO, '2026-10-28T07:36:30.760Z'),
  t(15, C13, N33, L2, '2026-10-26T12:28:43.224Z'),
  t(16, C13, 'la fecha de apertura del contenedor y el código de residuo aplicable',
    'basta con mirar la fecha escrita en la etiqueta del contenedor al colocarlo en el almacén y comparar con la fecha de hoy', '2026-12-10T13:08:50.597Z'),
];
// Lo que midió SQL_CHG_14 (11/12, 10:32): analizado y candidato de T1 a T16, normalizados.
const MEDIDAS = [[154, 128], [70, 103], [98, 63], [63, 63], [33, 36], [64, 63], [210, 183], [67, 36], [33, 103], [210, 129], [78, 164], [70, 36], [57, 112], [39, 63], [33, 112], [68, 120]];
const SE_QUEDAN = ['T1', 'T2', 'T3', 'T4', 'T6', 'T7', 'T10', 'T11', 'T13', 'T16'];

let TEXTOS = new Map<string, string>();
beforeAll(async () => {
  const texto = async (n: string) => stripSegmentationMarkers(joinSegments(await extractSegments(readFileSync(`corpus-pruebas/${n}`), n)));
  TEXTOS = new Map([
    [N11, await texto('NOR-11_gestion-de-residuos-sanitarios.docx')],
    [C12, await texto('CLI-12_manual-calidad-clinica.docx')],
    [C13, await texto('CLI-13_instrucciones-clinicas-residuos.docx')],
  ]);
}, 60_000);

const candidatos = () => new Map([[C12, TEXTOS.get(C12)!], [C13, TEXTOS.get(C13)!]]);
/** La pasada como la guarda el producto: con su posición y su grupo (ids g1, g2…). */
function guardada(lista: Contradiccion[]): Contradiccion[] {
  const pa = preparar({ texto: TEXTOS.get(N11)!, trozos: [] });
  const con = lista.map(d => ({ ...d, posicion: { nuevo: posicionDeLaCita(pa, d.newDocSays), existente: posicionDeLaCita(preparar({ texto: TEXTOS.get(d.existingDocumentId!)!, trozos: [] }), d.existingDocSays) } }));
  let k = 0;
  return agrupar({ discrepancias: con, analizado: TEXTOS.get(N11)!, candidatos: candidatos(), nuevoId: () => `g${++k}` }).discrepancies;
}
const correr = (memoria: Contradiccion[], nuevas: Contradiccion[] = []) => recordar({
  nuevas, memoria: [{ creado: '2026-12-10T19:39:00.000Z', discrepancias: memoria }], documento: N11, analizado: TEXTOS.get(N11)!, candidatos: candidatos(), ahora: '2026-12-11T12:00:00.000Z',
});

describe('las 16 de NOR-11 (10/12, 20:39)', () => {
  it('cada cita está en su texto y mide lo que midió SQL_CHG_14', () => {
    const g = guardada(LAS_16());
    for (const d of g) {
      expect(d.posicion?.nuevo.estado, `${d.topic} analizado`).toBe('ubicada');
      expect(d.posicion?.existente.estado, `${d.topic} candidato`).toBe('ubicada');
    }
    expect(LAS_16().map(d => [normalize(d.newDocSays).length, normalize(d.existingDocSays).length])).toEqual(MEDIDAS);
    // y son los 6 problemas guardados, con el lugar en 7
    expect(new Set(g.map(d => d.grupo?.id)).size).toBe(6);
  });

  it('con la C dan las 10 de SQL_CHG_14, en el orden de la lista; T2 y T13 se quedan separadas', () => {
    const r = correr(guardada(LAS_16()));
    expect(r.discrepancies.map(d => d.topic)).toEqual(SE_QUEDAN);
    expect(r.contadores).toMatchObject({ 'memoria.recordados': 10, 'memoria.reencontrados': 0, 'memoria.nuevos': 0, 'memoria.fundidos_por_cita_corta': 6 });
    const g = agrupar({ discrepancias: r.discrepancies, analizado: TEXTOS.get(N11)!, candidatos: candidatos(), nuevoId: () => 'nuevo' });
    expect([g.tarjetas, g.grupos, g.mayor, g.contadores['grupos.sueltas_sin_comparar']]).toEqual([10, 6, 3, 0]);
    const lugar = g.discrepancies.filter(d => d.topic === 'T2' || d.topic === 'T13');
    expect(lugar[0].grupo?.id).toBe(lugar[1].grupo?.id);
  });

  it('se queda la de citas más largas, con la fecha más antigua de las fundidas, y el grupo no pierde su id', () => {
    const r = correr(guardada(LAS_16()));
    const de = (x: string) => r.discrepancies.find(d => d.topic === x)!;
    expect([de('T2').newDocSays, de('T2').existingDocSays]).toEqual([N70, L1]);
    expect([de('T13').newDocSays, de('T13').existingDocSays]).toEqual([N57, L2]);
    // T2 junta T5, T8, T9 y T12; la más antigua de las cinco es la suya. T13 junta T15, que es más antigua que ella.
    expect(de('T13').memoria?.desde).toBe('2026-10-26T12:28:43.224Z');
    const g = agrupar({ discrepancias: r.discrepancies, analizado: TEXTOS.get(N11)!, candidatos: candidatos(), nuevoId: () => 'nuevo' });
    expect(g.contadores['grupos.ids_heredados']).toBe(6);
    expect(g.discrepancies.some(d => d.grupo?.id === 'nuevo')).toBe(false);
  });

  it('el mismo resultado con la lista en otro orden: al revés, y con las cortas delante', () => {
    const base = guardada(LAS_16());
    const cortasDelante = [...base].sort((x, y) => (normalize(x.newDocSays).length + normalize(x.existingDocSays).length) - (normalize(y.newDocSays).length + normalize(y.existingDocSays).length));
    // Y veinte barajadas con semilla fija (corrección de la C, 11/12: el mismo resultado barajando, con varios órdenes).
    let s = 11122026;
    const azar = () => ((s = (s * 1103515245 + 12345) % 2147483648) / 2147483648);
    const barajadas = Array.from({ length: 20 }, () => [...base].map(d => [azar(), d] as const).sort((x, y) => x[0] - y[0]).map(([, d]) => d));
    for (const lista of [[...base].reverse(), cortasDelante, ...barajadas]) {
      const r = correr(lista);
      expect(r.discrepancies.map(d => d.topic).sort()).toEqual([...SE_QUEDAN].sort());
      expect(r.contadores['memoria.fundidos_por_cita_corta']).toBe(6);
    }
  });

  it('una corta que trae el juez no añade tarjeta: es la recordada (la más larga que casa), reencontrada', () => {
    const despues = correr(guardada(LAS_16())).discrepancies;
    const r = correr(despues, [{ ...t(99, C13, N33, S, ''), memoria: undefined }]);
    expect(r.discrepancies.map(d => d.topic)).toEqual(SE_QUEDAN);
    expect(r.discrepancies.find(d => d.memoria?.encontradaPorElJuez)?.topic).toBe('T2');
    expect(r.contadores).toMatchObject({ 'memoria.recordados': 9, 'memoria.reencontrados': 1, 'memoria.nuevos': 0, 'memoria.fundidos_por_cita_corta': 1 });
  });
});

describe('qué se queda al fundir', () => {
  it('la de citas más largas por la SUMA de los dos lados: T13 (57 + 112) y no T12 (70 + 36), aunque el analizado de T12 sea más largo', () => {
    const r = correr(guardada([t(12, C13, N70, S, 'a'), t(13, C13, N57, L2, 'b')]));
    expect(r.discrepancies.map(d => d.topic)).toEqual(['T13']);
  });

  it('la que se queda ocupa el sitio y el grupo de la primera de la lista entre las fundidas', () => {
    const [t5, t1, t2] = guardada([t(5, C13, N33, S, 'a'), LAS_16()[0], t(2, C13, N70, L1, 'b')]);
    const grupo = (id: string) => ({ id, titulo: id, frase: 0 });
    const r = correr([{ ...t5, grupo: grupo('el-de-T5') }, { ...t1, grupo: grupo('el-de-T1') }, { ...t2, grupo: grupo('el-de-T2') }]);
    expect(r.discrepancies.map(d => [d.topic, d.grupo?.id])).toEqual([['T2', 'el-de-T5'], ['T1', 'el-de-T1']]);
  });

  it('dos recordadas que se funden por el 40 % en los dos lados no cuentan como fundidas por la corta', () => {
    const r = correr(guardada([t(2, C13, N70, L1, 'a'), t(8, C13, N67, L1, 'b')]));
    expect(r.discrepancies.map(d => d.topic)).toEqual(['T2']);
    expect(r.contadores['memoria.fundidos_por_cita_corta']).toBe(0);
  });

  it('la misma cita exacta, corta, que trae el juez no cuenta como fundida por la corta', () => {
    const r = correr(guardada([t(5, C13, N33, S, 'a')]), [{ ...t(5, C13, N33, S, ''), memoria: undefined }]);
    expect(r.contadores).toMatchObject({ 'memoria.reencontrados': 1, 'memoria.nuevos': 0, 'memoria.fundidos_por_cita_corta': 0 });
  });
});

describe('la C en los bordes', () => {
  it('19 caracteres no funde; 20 sí', () => {
    const corta = (n: number) => { for (let k = 1; k <= L1.length; k++) if (normalize(L1.slice(0, k)).length === n && !/\s$/.test(L1.slice(0, k))) return L1.slice(0, k); throw new Error(`${n}`); };
    expect(correr(guardada([t(2, C13, N70, L1, 'a'), t(20, C13, N33, corta(19), 'b')])).discrepancies).toHaveLength(2);
    expect(correr(guardada([t(2, C13, N70, L1, 'a'), t(20, C13, N33, corta(20), 'b')])).discrepancies).toHaveLength(1);
  });

  it('una corta que comparte texto sin estar entera dentro no funde', () => {
    const k = TEXTOS.get(C13)!.indexOf(L1);
    const aCaballo = TEXTOS.get(C13)!.slice(k + L1.length - 15, k + L1.length + 18).trim();
    expect(normalize(aCaballo).length).toBeGreaterThanOrEqual(20);
    expect(normalize(aCaballo).length).toBeLessThan(40);
    expect(normalize(L1)).not.toContain(normalize(aCaballo));
    expect(correr(guardada([t(2, C13, N70, L1, 'a'), t(20, C13, N33, aCaballo, 'b')])).discrepancies).toHaveLength(2);
  });
});

describe('los descartes con la C', () => {
  const H11 = 'a'.repeat(64);
  const H12 = 'b'.repeat(64);
  const H13 = 'c'.repeat(64);
  const textos = (): Map<string, TextoActual> => new Map([[N11, textoActual(TEXTOS.get(N11)!)], [C13, textoActual(TEXTOS.get(C13)!)]]);
  const de = (d: Contradiccion, huella: string): DescarteConCitas => ({ huella, doc_a: N11, cita_a: d.newDocSays, doc_b: C13, cita_b: d.existingDocSays });
  const tarjeta = (n: number) => guardada(LAS_16()).find(d => d.topic === `T${n}`)! as Contradiccion & Marcable;

  it('«No es error» sobre la larga reconoce a la corta, y al revés; y sólo por la corta', () => {
    const sobreLaLarga = marcarPorTramo([tarjeta(5)], { documentoEnRevision: N11, descartes: [de(tarjeta(2), H11)], textos: textos() });
    expect([sobreLaLarga.lista[0].dismissed, sobreLaLarga.porLaCorta]).toEqual([true, 1]);
    const sobreLaCorta = marcarPorTramo([tarjeta(2)], { documentoEnRevision: N11, descartes: [de(tarjeta(5), H11)], textos: textos() });
    expect([sobreLaCorta.lista[0].dismissed, sobreLaCorta.porLaCorta]).toEqual([true, 1]);
  });

  it('si otro descarte la reconoce sin la corta (aquí, el de sus mismas citas), no cuenta en por_cita_corta', () => {
    const r = marcarPorTramo([tarjeta(2)], { documentoEnRevision: N11, descartes: [de(tarjeta(5), H11), de(tarjeta(2), H12)], textos: textos() });
    expect([r.lista[0].dismissed, r.reconocidos.length, r.porLaCorta]).toEqual([true, 1, 0]);
  });

  it('T13 no sale tachada por un «No es error» sobre T2: son dos', () => {
    const r = marcarPorTramo([tarjeta(13)], { documentoEnRevision: N11, descartes: [de(tarjeta(2), H11)], textos: textos() });
    expect(r.lista[0].dismissed).toBeUndefined();
  });

  it('restaurar borra todas las huellas que la reconocen: la tarjeta lleva las de la corta y la de la otra recortada', () => {
    const r = marcarPorTramo([tarjeta(2)], { documentoEnRevision: N11, descartes: [de(tarjeta(5), H11), de(tarjeta(12), H12), de(tarjeta(13), H13)], textos: textos() });
    expect(r.lista[0].descartesQueLoReconocen).toEqual([H11, H12]);
    // Sin esas dos (lo que borra restaurar), ya no la reconoce ninguna.
    const tras = marcarPorTramo([tarjeta(2)], { documentoEnRevision: N11, descartes: [de(tarjeta(13), H13)], textos: textos() });
    expect(tras.lista[0].dismissed).toBeUndefined();
  });

  it('el exhaustivo, sin cambio: al reabrirlo no se marca por tramo, y la corta no tacha la larga', async () => {
    const r = await marcarSinTumbar({ discrepancies: [tarjeta(2)] }, {
      documentoEnRevision: N11, conTramo: false, leerTextos: async () => new Map(TEXTOS),
      leerDescartes: async () => ({ huellas: new Set<string>(), conCitas: [de(tarjeta(5), H11)] }),
    });
    expect(r.discrepancies![0].dismissed).toBeUndefined();
    expect(r.contadores['descartes.por_cita_corta']).toBe(0);
    // y el rápido, con lo mismo, la tacha y la cuenta
    const rapido = await marcarSinTumbar({ discrepancies: [tarjeta(2)] }, {
      documentoEnRevision: N11, conTramo: true, leerTextos: async () => new Map(TEXTOS),
      leerDescartes: async () => ({ huellas: new Set<string>(), conCitas: [de(tarjeta(5), H11)] }),
    });
    expect(rapido.discrepancies![0].dismissed).toBe(true);
    expect(rapido.contadores['descartes.por_cita_corta']).toBe(1);
  });
});
