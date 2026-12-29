import { readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import { extractSegments, joinSegments, stripSegmentationMarkers } from '@/lib/chunking';
import type { CampoDeLaCola } from './cola-de-parejas';
import { agruparSinTumbar } from './grupos-de-hallazgos';
import { juntarLoTraido, nadaTraido, separarLoTraido, type AnalisisGuardado, type LoTraido } from './lo-ya-comparado';
import { recordarSinTumbar, type Contradiccion, type PasadaRecordada } from './memoria-de-hallazgos';
import { caminoDelAnalisis, problemasDelAnalisis, puertaDeLaCola } from './puerta-de-la-cola';
import { conLosHallazgos } from './resumen-de-los-hallazgos';
import type { FinalAnalysis } from './tipos-del-analisis-publicado';

/**
 * LA PUERTA, DE PUNTA A PUNTA (arquitecto, 22/12/2026, 09:15, punto 1). El caso: una contradicción salió en una tanda
 * anterior; esta tanda va vacía o sale limpia y la síntesis dice INDEXAR; N = M. Con la misma cadena que la ruta
 * (`app/api/analyze-v2/route.ts`, de `recordarSinTumbar` a `puertaDeLaCola`), el portero NO activa y `limpio` es false.
 * La ruta no se ejecuta en vitest: la cadena se monta con sus piezas de verdad, y el orden de la ruta se lee abajo.
 * La memoria, con las citas literales de NOR-10 y CLI-12 del corpus, como en `lo-ya-comparado.test.ts`.
 */
let NOR = '';
let CLI_TXT = '';
const CLI = 'cli-12';
beforeAll(async () => {
  const texto = async (nombre: string) => stripSegmentationMarkers(joinSegments(await extractSegments(readFileSync(`corpus-pruebas/${nombre}`), nombre)));
  NOR = await texto('NOR-10_protocolo-esterilizacion-instrumental.docx');
  CLI_TXT = await texto('CLI-12_manual-calidad-clinica.docx');
}, 60_000);

const C1: Contradiccion = {
  topic: 'Responsable último',
  newDocSays: 'El responsable último del cumplimiento de este protocolo en cada centro es el Director Clínico de la clínica correspondiente.',
  existingDocSays: 'El responsable último de la esterilización del instrumental en cada clínica es el Coordinador de Calidad del centro, no el Director Clínico.',
  existingDocument: 'CLI-12_manual-calidad-clinica.docx', existingDocumentId: CLI, confirmedBy: 'juicio',
};
const COMPLETA: CampoDeLaCola = {
  version: 1, tamanoDeLaTanda: 5, conIndicios: 10, comparadas: 10, leidasEnParte: 0, comparadasAntes: 10, enLaTanda: 0,
  fallidasEnLaTanda: 0, pendientes: 0, sinCandidato: 0, lecturaFallida: false,
};
/** Lo que sale del pipeline con la tanda vacía (o limpia): nada nuevo, la síntesis dice INDEXAR, la cola completa. */
const delPipeline = (): FinalAnalysis => ({
  isDuplicate: false, overlaps: [], discrepancies: [], minorInconsistencies: [], recommendation: 'INDEXAR', styleProblems: [], summary: 'Resumen de la tanda.',
  judgments: [], pipelineCounters: {}, cola: COMPLETA,
}) as unknown as FinalAnalysis;

/** La cadena de la ruta, en su orden: memoria con lo traído → juntar lo traído a la vista → grupos → problemas → puerta. */
async function cadena(o: {
  camino: { documentoEnRevision: string | null; documentoPropietario: string | null; conVersionEnEspera: boolean };
  traido: LoTraido;
  leer?: () => Promise<PasadaRecordada[]>;
}) {
  const leerCandidatos = async () => new Map([[CLI, CLI_TXT]]);
  const documento = o.camino.documentoPropietario;
  const leer = o.leer ?? (async () => []);
  const recordado = await recordarSinTumbar(delPipeline(), {
    documento,
    leerMemoria: leer,
    porHuella: documento ? undefined : { huella: 'hh', leer },
    traidas: o.traido.pasadas,
    leerCandidatos, analizado: NOR, ahora: '2026-12-22T09:00:00.000Z', nuevoId: () => 'id-nuevo',
  });
  const analysis = await agruparSinTumbar(juntarLoTraido(recordado, o.traido.aLaVista), { analizado: NOR, leerCandidatos, nuevoId: () => 'g' });
  const problemas = problemasDelAnalisis(analysis);
  return { analysis, problemas, puerta: puertaDeLaCola({ cola: analysis.cola, ...problemas, camino: caminoDelAnalisis(o.camino), otraVersion: false }) };
}

const BANDEJA = { documentoEnRevision: 'nor-10', documentoPropietario: 'nor-10', conVersionEnEspera: true };
const CHAT = { documentoEnRevision: null, documentoPropietario: null, conVersionEnEspera: false };
const traidaALaMemoria = (): LoTraido => ({ ...nadaTraido(), pasadas: [{ id: 'A1', creado: '2026-12-21T10:00:00.000Z', discrepancias: [C1] }] });
const traidaALaVista = (): LoTraido => ({ ...nadaTraido(), aLaVista: { ...nadaTraido().aLaVista, discrepancies: [{ ...C1, origen: 'diff_tabular' as const }] } });

describe('tanda vacía, N = M, la síntesis dice INDEXAR, y una contradicción traída de una tanda anterior', () => {
  it('CONTROL: sin nada traído, la puerta se abre (el portero activa y `limpio` es true)', async () => {
    for (const camino of [BANDEJA, CHAT]) {
      const { analysis, puerta } = await cadena({ camino, traido: nadaTraido() });
      expect(analysis.discrepancies).toHaveLength(0);
      expect(puerta.portero).toEqual({ activa: true });
      expect(puerta.limpio).toBe(true);
    }
  });

  it('la bandeja: traída a la memoria, sale a la vista y el portero NO activa', async () => {
    const { analysis, problemas, puerta } = await cadena({ camino: BANDEJA, traido: traidaALaMemoria() });
    expect(analysis.discrepancies.map(d => d.topic)).toEqual(['Responsable último']);
    expect(analysis.cola).toEqual(COMPLETA);
    expect(problemas).toEqual({ hasIssues: true, hasCorpusIssues: true });
    expect(puerta.portero.activa).toBe(false);
    expect(puerta.limpio).toBe(false);
  });

  it('el chat, por la huella: traída a la memoria, `limpio` es false', async () => {
    const { analysis, puerta } = await cadena({ camino: CHAT, traido: traidaALaMemoria() });
    expect(analysis.discrepancies.map(d => d.topic)).toEqual(['Responsable último']);
    expect(puerta.limpio).toBe(false);
  });

  it('con la memoria rota, lo traído sale igual y la puerta sigue cerrada', async () => {
    const roto = async (): Promise<PasadaRecordada[]> => { throw new Error('caída'); };
    for (const camino of [BANDEJA, CHAT]) {
      const { analysis, puerta } = await cadena({ camino, traido: traidaALaMemoria(), leer: roto });
      expect(analysis.discrepancies).toHaveLength(1);
      expect(puerta.portero.activa).toBe(false);
      expect(puerta.limpio).toBe(false);
    }
  });

  it('lo traído que la memoria no guarda (una fila de tabla) también cierra la puerta', async () => {
    for (const camino of [BANDEJA, CHAT]) {
      const { analysis, puerta } = await cadena({ camino, traido: traidaALaVista() });
      expect(analysis.discrepancies).toHaveLength(1);
      expect(puerta.portero.activa).toBe(false);
      expect(puerta.limpio).toBe(false);
    }
  });

  it('lo traído de otra tanda cuenta en el resumen, y la pantalla no dice INDEXAR', async () => {
    // Lo traído, por la pieza de la ruta (`separarLoTraido`): ella pone la marca de «no lo vio el juez en esta pasada» a
    // lo que va a la vista; lo que va a la memoria lo marca la memoria. Una recordable (la cita) y una fila de tabla.
    const guardado = (d: Contradiccion): AnalisisGuardado =>
      ({ id: 'A1', creado: '2026-12-21T10:00:00.000Z', discrepancias: [d], solapamientos: [], menores: [], tablas: [] });
    const donde = new Map([[CLI, { estado: 'leida' as const, analisis: 'A1', creado: '2026-12-21T10:00:00.000Z' }]]);
    const traidos = [
      separarLoTraido([guardado(C1)], donde).traido,
      separarLoTraido([guardado({ ...C1, origen: 'diff_tabular' })], donde).traido,
    ];
    expect(traidos.map(t => [t.pasadas.length, t.aLaVista.discrepancies.length])).toEqual([[1, 0], [0, 1]]);
    for (const camino of [BANDEJA, CHAT]) {
      for (const traido of traidos) {
        const { analysis } = await cadena({ camino, traido });
        const r = conLosHallazgos(analysis);
        expect(r.contradicciones).toBe(1);
        expect(r.analysis.recommendation).toBe('REVISAR');
        expect(r.analysis.summary).toBe('Hay 1 contradicción con tus documentos. Revísala antes de decidir.');
      }
      // CONTROL: sin nada traído, el resumen queda como lo escribió la síntesis.
      expect(conLosHallazgos((await cadena({ camino, traido: nadaTraido() })).analysis).analysis.summary).toBe('Resumen de la tanda.');
    }
  });

  it('recordada por la memoria de la bandeja (sin traer): cierra igual', async () => {
    const { puerta } = await cadena({ camino: BANDEJA, traido: nadaTraido(), leer: async () => [{ id: 'A0', creado: '2026-12-20T10:00:00.000Z', discrepancias: [C1] }] });
    expect(puerta.portero.activa).toBe(false);
    expect(puerta.limpio).toBe(false);
  });
});

describe('problemasDelAnalisis: los dos criterios de la ruta, tal cual', () => {
  const a = (o: Partial<FinalAnalysis>) => ({ ...delPipeline(), ...o });
  it('cada causa de corpus cuenta para los dos; el estilo, sólo para hasIssues', () => {
    expect(problemasDelAnalisis(a({}))).toEqual({ hasIssues: false, hasCorpusIssues: false });
    expect(problemasDelAnalisis(a({ isDuplicate: true }))).toEqual({ hasIssues: true, hasCorpusIssues: true });
    expect(problemasDelAnalisis(a({ overlaps: [{}] as FinalAnalysis['overlaps'] }))).toEqual({ hasIssues: true, hasCorpusIssues: true });
    expect(problemasDelAnalisis(a({ discrepancies: [C1] }))).toEqual({ hasIssues: true, hasCorpusIssues: true });
    expect(problemasDelAnalisis(a({ recommendation: 'REVISAR' }))).toEqual({ hasIssues: true, hasCorpusIssues: true });
    expect(problemasDelAnalisis(a({ styleProblems: [{}] as FinalAnalysis['styleProblems'] }))).toEqual({ hasIssues: true, hasCorpusIssues: false });
    expect(problemasDelAnalisis(a({ styleProblems: undefined }))).toEqual({ hasIssues: false, hasCorpusIssues: false });
  });
});

describe('la ruta usa esa cadena, en ese orden (se lee el código)', () => {
  const ruta = readFileSync('app/api/analyze-v2/route.ts', 'utf8').replace(/\r\n/g, '\n');
  it('un solo `analysis`, el juntado; de él salen los problemas y de ellos la puerta, antes del marcado', () => {
    expect(ruta.split('const analysis =').length - 1).toBe(1);
    const juntado = ruta.indexOf('const analysis = await agruparSinTumbar(juntarLoTraido(recordado, loTraido.aLaVista), {');
    const problemas = ruta.indexOf('const { hasIssues, hasCorpusIssues } = problemasDelAnalisis(analysis);');
    const puerta = ruta.indexOf('const puerta = puertaDeLaCola({\n      cola: analysis.cola, hasIssues, hasCorpusIssues,');
    const marcado = ruta.indexOf('const marcado = await marcarSinTumbar(');
    expect(juntado).toBeGreaterThan(-1);
    expect(problemas).toBeGreaterThan(juntado);
    expect(puerta).toBeGreaterThan(problemas);
    expect(marcado).toBeGreaterThan(puerta);
    expect(ruta.split('problemasDelAnalisis(').length - 1).toBe(1);
    expect(ruta).not.toContain('const hasIssues =');
    expect(ruta).not.toContain('const hasCorpusIssues =');
  });
});
