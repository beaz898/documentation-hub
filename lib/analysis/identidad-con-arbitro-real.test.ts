import { readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import { LISTAS_ENTERAS } from '@/app/api/admin/medida-f130/casos-de-la-lista';
import { LISTAS_DEL_14_12 } from '@/app/api/admin/medida-f130/casos-de-la-puerta';
import { H10, P11 } from '@/app/api/admin/medida-f130/tarjetas-del-arbitro';
import { extractSegments, joinSegments, stripSegmentationMarkers } from '@/lib/chunking';
import { deshacerLoJuntado } from './deshacer-lo-juntado';
import { recordar, type Contradiccion, type PasadaRecordada } from './memoria-de-hallazgos';
import { recordarConArbitro } from './recordar-con-arbitro';
import type { LlamarAlArbitro } from './preguntar-al-arbitro';

/**
 * LAS PREDICCIONES DE LA FASE 2 SOBRE LO REAL (director, 14/12/2026, 16:45), con un árbitro FALSO que dice lo que dijo
 * el examen del lugar (las tres, un error). Las tarjetas son las archivadas de la última pasada: NOR-11 del 14/12
 * (08:47), sus 12; NOR-10, la del 11/12, que el archivo da por idéntica a la de las 08:45, salvo la de CLI-13 (sola en
 * su candidato: no puede hacer grupo y no está guardada como tarjeta). La pasada con ids se hace con la fase 1, que es
 * la que la hizo de verdad.
 */
const ARCH: Record<string, string> = {
  'NOR-11': 'NOR-11_gestion-de-residuos-sanitarios.docx', 'NOR-10': 'NOR-10_protocolo-esterilizacion-instrumental.docx',
  'CLI-12': 'CLI-12_manual-calidad-clinica.docx', 'CLI-13': 'CLI-13_instrucciones-clinicas-residuos.docx',
};
const TEXTOS = new Map<string, string>();
beforeAll(async () => {
  for (const n of Object.values(ARCH)) TEXTOS.set(n, stripSegmentationMarkers(joinSegments(await extractSegments(readFileSync(`corpus-pruebas/${n}`), n))));
}, 60_000);

type T = { id: string; titulo: string; analizado: string; candidato: string };
const comoTarjeta = (t: T, cand: string, i: number): Contradiccion => ({
  topic: t.titulo, newDocSays: t.analizado, existingDocSays: t.candidato, existingDocumentId: ARCH[cand], existingDocument: ARCH[cand],
  confirmedBy: 'juicio', memoria: { encontradaPorElJuez: false, desde: `2026-11-${String(10 + i).padStart(2, '0')}T10:00:00.000Z` },
});
const DE_NOR11 = () => LISTAS_DEL_14_12.flatMap(l => l.tarjetas.map(t => [t, /contra (CLI-1\d)/.exec(l.nombre)![1]] as const)).map(([t, c], i) => comoTarjeta(t, c, i));
const DE_NOR10 = () => Object.values(H10).map((t, i) => comoTarjeta(t, 'CLI-12', i));

const contador = (p: string) => { let n = 0; return () => `${p}-${++n}`; };
const todasJuntas = () => {
  const prompts: string[] = [];
  const llamar: LlamarAlArbitro = async prompt => {
    prompts.push(prompt);
    return JSON.stringify({ G1: [[...prompt.matchAll(/^\[([A-Z])\] Título/gm)].map(x => x[1])] });
  };
  return { llamar, prompts };
};
const en = (doc: 'NOR-11' | 'NOR-10') => ({ documento: ARCH[doc], analizado: TEXTOS.get(ARCH[doc])!, candidatos: new Map(['CLI-12', 'CLI-13'].map(c => [ARCH[c], TEXTOS.get(ARCH[c])!])) });
const apagado = (doc: 'NOR-11' | 'NOR-10', memoria: PasadaRecordada[], nuevoId = contador('no')) => recordar({ nuevas: [], memoria, ...en(doc), ahora: '2026-12-14T18:00:00.000Z', nuevoId });
const encendido = (doc: 'NOR-11' | 'NOR-10', memoria: PasadaRecordada[], llamar: LlamarAlArbitro, descartadas: (ts: Contradiccion[]) => Promise<boolean[]> = async ts => ts.map(() => false)) =>
  recordarConArbitro({ nuevas: [], memoria, ...en(doc), ahora: '2026-12-14T18:00:00.000Z', nuevoId: contador('no'), llamar, descartadas });
const pasada = (h: string, discrepancias: Contradiccion[]): PasadaRecordada => ({ creado: `2026-12-14T${h}:00.000Z`, discrepancias });
const ids = (ds: Contradiccion[]) => ds.map(d => [d.topic, d.hallazgo!.id]);
/** La pasada con ids de la fase 1, como la de las 08:47 / 08:45. */
const conIds = (doc: 'NOR-11' | 'NOR-10') => pasada('08:47', apagado(doc, [pasada('08:00', doc === 'NOR-11' ? DE_NOR11() : DE_NOR10())], contador('f1')).discrepancies);

describe('APAGADO Y SIN MARCAS, IGUAL QUE HOY, con todas las listas reales guardadas', () => {
  it('deshacer no toca una ventana sin `juntados` (el mismo objeto): recordar es el de antes, byte a byte', () => {
    const listas = [...LISTAS_ENTERAS.map(l => l.problemas.flat()), ...LISTAS_DEL_14_12.map(l => l.tarjetas), Object.values(P11), Object.values(H10)];
    for (const ts of listas) {
      const v = [pasada('08:00', ts.map((t, i) => comoTarjeta(t, 'CLI-12', i)))];
      expect(deshacerLoJuntado(v).memoria).toBe(v);
      expect(deshacerLoJuntado(v).deshechos).toBe(0);
    }
    for (const doc of ['NOR-11', 'NOR-10'] as const) {
      const v = [conIds(doc)];
      expect(deshacerLoJuntado(v).memoria).toBe(v);
    }
  });
});

describe('las predicciones a) a e), NOR-11 y NOR-10', () => {
  it('a) apagado: 12 y 15 tarjetas, cada una con su id de antes', () => {
    for (const [doc, n] of [['NOR-11', 12], ['NOR-10', 15]] as const) {
      const p = conIds(doc);
      expect(p.discrepancias).toHaveLength(n);
      expect(new Set(p.discrepancias.map(d => d.hallazgo!.id)).size).toBe(n);
      expect(ids(apagado(doc, [p]).discrepancies)).toEqual(ids(p.discrepancias));
    }
  });

  it('b) a e): NOR-11 de 12 a 10 con 3 llamadas y el lugar en T12; otra vez, 0; apagado, 12 con sus ids; encendido, 10 sin llamar', async () => {
    const p0 = conIds('NOR-11');
    const t12 = p0.discrepancias.find(d => d.newDocSays === P11.T12.analizado && d.existingDocSays === P11.T12.candidato)!;
    const b = todasJuntas();
    const rb = await encendido('NOR-11', [p0], b.llamar);
    expect(b.prompts).toHaveLength(3);
    expect(rb.discrepancies).toHaveLength(10);
    const lugar = rb.discrepancies.find(d => d.hallazgo!.juntados)!;
    expect([lugar.topic, lugar.hallazgo!.id]).toEqual([t12.topic, t12.hallazgo!.id]);
    expect(lugar.existingDocSays).toBe(P11.T12.candidato);
    expect(lugar.hallazgo!.juntados!.map(j => j.tarjeta.existingDocSays).sort()).toEqual([P11.T2.candidato, P11.T5.candidato].sort());
    expect(rb.cuentas).toMatchObject({ gruposDeLaPuerta: 1, gruposPreguntados: 1, llamadas: 3, idsJuntados: 2 });

    const pb = pasada('19:00', rb.discrepancies);
    const c = todasJuntas();
    const rc = await encendido('NOR-11', [pb, p0], c.llamar);
    expect(c.prompts).toHaveLength(0);
    expect(ids(rc.discrepancies)).toEqual(ids(rb.discrepancies));

    const pc = pasada('20:00', rc.discrepancies);
    const rd = apagado('NOR-11', [pc, pb, p0]);
    expect(rd.discrepancies).toHaveLength(12);
    expect(ids(rd.discrepancies).sort()).toEqual(ids(p0.discrepancias).sort());

    const e = todasJuntas();
    const re = await encendido('NOR-11', [pasada('21:00', rd.discrepancies), pc, pb, p0], e.llamar);
    expect(e.prompts).toHaveLength(0);
    expect(ids(re.discrepancies)).toEqual(ids(rb.discrepancies));
  });

  it('NOR-10: ningún grupo de la puerta, 0 llamadas, las 15 igual', async () => {
    const p0 = conIds('NOR-10');
    const a = todasJuntas();
    const r = await encendido('NOR-10', [p0], a.llamar);
    expect(a.prompts).toHaveLength(0);
    expect(r.cuentas.gruposDeLaPuerta).toBe(0);
    expect(ids(r.discrepancies)).toEqual(ids(p0.discrepancias));
  });

  it('con alguna de las tres del lugar descartada: una, se juntan las otras dos (11); las tres, como si ninguna (10)', async () => {
    const p0 = conIds('NOR-11');
    // Las tres llevan el mismo título, y T12 la cita del analizado de T2: se distinguen por las dos citas.
    const es = (ts: T[]) => async (ds: Contradiccion[]) => ds.map(d => ts.some(t => t.analizado === d.newDocSays && t.candidato === d.existingDocSays));
    const una = todasJuntas();
    const r1 = await encendido('NOR-11', [p0], una.llamar, es([P11.T2]));
    expect(una.prompts).toHaveLength(3);
    expect(r1.discrepancies).toHaveLength(11);
    expect(r1.cuentas.noJuntaPorDescarte).toBe(2);
    const dos = todasJuntas();
    const r2 = await encendido('NOR-11', [p0], dos.llamar, es([P11.T2, P11.T5]));
    expect(dos.prompts).toHaveLength(3);
    expect(r2.discrepancies).toHaveLength(11);
    const tres = todasJuntas();
    const r3 = await encendido('NOR-11', [p0], tres.llamar, es([P11.T2, P11.T5, P11.T12]));
    expect(tres.prompts).toHaveLength(3);
    expect(r3.discrepancies).toHaveLength(10);
  });
});
