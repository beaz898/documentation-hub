import { readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import { extractSegments, joinSegments, stripSegmentationMarkers } from '@/lib/chunking';
import { generateContentHash } from './hash-check';
import {
  MAX_PASADAS_RECORDADAS, esRecordable, recordar, recordarSinTumbar, type Contradiccion, type PasadaRecordada,
} from './memoria-de-hallazgos';
import { compararLado } from './regla-del-tramo';
import { prepararTexto, ubicarCita } from './ubicar-cita';
import type { FinalAnalysis } from './tipos-del-analisis-publicado';

/**
 * LA MEMORIA DEL RÁPIDO (director, 07/12/2026), sobre NOR-10 y CLI-12 del corpus. Las citas son las de `SQL_CHG_11`
 * (07/12), literales: C1 (responsable último), C2 (caducidad), C3 (control biológico), C4, C9 y C11 (el autoclave) y
 * C12 (el objetivo del indicador). Los dos casos que pidió el arquitecto: C11 es C4 con la identidad del producto (su
 * cita sin la raya), y C9 se queda aparte de C4 (el 7 % del lado del candidato).
 */
const DOC = 'nor-10';
const CLI = 'cli-12';
let NOR = '';
let CLI_TXT = '';
beforeAll(async () => {
  const texto = async (nombre: string) => stripSegmentationMarkers(joinSegments(await extractSegments(readFileSync(`corpus-pruebas/${nombre}`), nombre)));
  NOR = await texto('NOR-10_protocolo-esterilizacion-instrumental.docx');
  CLI_TXT = await texto('CLI-12_manual-calidad-clinica.docx');
}, 60_000);

const contra = (topic: string, n: string, e: string, extra: Partial<Contradiccion> = {}): Contradiccion =>
  ({ topic, newDocSays: n, existingDocSays: e, existingDocument: 'CLI-12_manual-calidad-clinica.docx', existingDocumentId: CLI, confirmedBy: 'juicio', ...extra });

const C1 = contra('Responsable último',
  'El responsable último del cumplimiento de este protocolo en cada centro es el Director Clínico de la clínica correspondiente.',
  'El responsable último de la esterilización del instrumental en cada clínica es el Coordinador de Calidad del centro, no el Director Clínico.');
const C2 = contra('Caducidad A',
  'mantiene su esterilidad durante un máximo de 6 meses desde la fecha de esterilización impresa en la etiqueta',
  'el material esterilizado y envasado se considera válido durante un periodo máximo de 12 meses desde su esterilización');
const C3 = contra('Periodicidad del control biológico',
  'El control biológico del autoclave se realiza semanalmente, todos los lunes a primera hora, mediante indicador biológico',
  'El control biológico del autoclave se realiza con periodicidad mensual, el primer día laborable de cada mes, mediante indicador biológico');
const C4 = contra('Quién decide la retirada',
  'la decisión de retirar del servicio un autoclave que no supere un control biológico— no es delegable y recae siempre sobre esta figura.',
  'quien decide, con criterio técnico y sin necesidad de validación adicional del Director Clínico, la retirada de servicio de un autoclave que no supere un control biológico');
const C9 = contra('Firma de registros y retirada',
  'la decisión de retirar del servicio un autoclave que no supere un control biológico— no es delegable y recae siempre sobre esta figura',
  'El Coordinador de Calidad es quien autoriza cualquier excepción documentada al protocolo de esterilización, quien firma los registros de auditoría trimestral del área y quien decide');
const C11 = contra('Quién decide retirar',
  'la decisión de retirar del servicio un autoclave que no supere un control biológico no es delegable y recae siempre sobre esta figura',
  'la retirada de servicio de un autoclave que no supere un control biológico');
const C12 = contra('Objetivo del indicador', 'con un objetivo interno de red del 98 % o superior', 'con un objetivo interno de red del 100 %');

const T0 = '2026-12-01T10:00:00.000Z';
const T1 = '2026-12-02T10:00:00.000Z';
const T2 = '2026-12-04T10:00:00.000Z';
const AHORA = '2026-12-07T18:00:00.000Z';
const pasada = (creado: string, ...d: Contradiccion[]): PasadaRecordada => ({ creado, discrepancias: d });
const correr = (nuevas: Contradiccion[], memoria: PasadaRecordada[], o: { analizado?: string; candidatos?: Map<string, string> } = {}) =>
  recordar({ nuevas, memoria, documento: DOC, analizado: o.analizado ?? NOR, candidatos: o.candidatos ?? new Map([[CLI, CLI_TXT]]), ahora: AHORA });

describe('las citas de la consulta están en el corpus (si no, nada de lo de abajo prueba nada)', () => {
  it('cada cita, ubicada en su texto con la normalización del producto', () => {
    for (const d of [C1, C2, C3, C4, C9, C11, C12]) {
      expect(ubicarCita(prepararTexto(NOR), d.newDocSays).estado, d.topic).toBe('ubicada');
      expect(ubicarCita(prepararTexto(CLI_TXT), d.existingDocSays).estado, d.topic).toBe('ubicada');
    }
    // C11 sólo se encuentra sin la raya: con un includes literal, no
    expect(NOR.includes(C11.newDocSays)).toBe(false);
  });
});

describe('recordar — los dos casos de la consulta', () => {
  it('C11 es C4 (la cita sin la raya): se enseña C4 tal cual, reencontrado', () => {
    const r = correr([C11], [pasada(T1, C4)]);
    expect(r.discrepancies.map(d => d.topic)).toEqual(['Quién decide la retirada']);
    expect(r.discrepancies[0].newDocSays).toBe(C4.newDocSays);
    expect(r.discrepancies[0].memoria).toEqual({ encontradaPorElJuez: true, desde: T1 });
    expect(r.contadores).toMatchObject({ 'memoria.reencontrados': 1, 'memoria.recordados': 0, 'memoria.nuevos': 0 });
  });

  it('C9 se queda aparte de C4: el mismo analizado, y el candidato no llega (el 7 %)', () => {
    const t = prepararTexto(CLI_TXT);
    const ap = (c: string) => { const u = ubicarCita(t, c); return u.estado === 'ubicada' ? u.apariciones : []; };
    const lado = compararLado({ apariciones: ap(C4.existingDocSays), cita: C4.existingDocSays }, { apariciones: ap(C9.existingDocSays), cita: C9.existingDocSays });
    expect(lado.porcentaje).toBeGreaterThan(0);
    expect(lado.porcentaje).toBeLessThan(0.1);
    const r = correr([C9], [pasada(T1, C4)]);
    expect(r.discrepancies.map(d => [d.topic, d.memoria?.encontradaPorElJuez])).toEqual([['Quién decide la retirada', false], ['Firma de registros y retirada', true]]);
    expect(r.contadores).toMatchObject({ 'memoria.recordados': 1, 'memoria.reencontrados': 0, 'memoria.nuevos': 1 });
  });
});

describe('recordar — los bordes de «el mismo hallazgo»', () => {
  it('las mismas citas contra OTRO candidato son otro hallazgo, aunque el texto coincida', () => {
    const otro = { ...C1, existingDocumentId: 'cli-13', topic: 'Otro candidato' };
    const r = correr([otro], [pasada(T1, C1)], { candidatos: new Map([[CLI, CLI_TXT], ['cli-13', CLI_TXT]]) });
    expect(r.discrepancies.map(d => d.topic)).toEqual(['Responsable último', 'Otro candidato']);
  });

  it('dos citas cortas iguales son la misma, y lo igual se mide normalizado (el punto final no cuenta)', () => {
    const corto = 'objetivo interno de red del 100 %';
    expect(corto.length).toBeLessThan(40);
    const recordada = contra('Objetivo, recordado', 'con un objetivo interno de red del 98 % o superior.', corto);
    const nueva = contra('Objetivo, nuevo', 'con un objetivo interno de red del 98 % o superior', corto);
    expect(correr([nueva], [pasada(T1, recordada)]).discrepancies.map(d => d.topic)).toEqual(['Objetivo, recordado']);
    // y al revés: el punto en la nueva
    const sinPunto = { ...nueva, topic: 'Objetivo, recordado sin punto' };
    const conPunto = { ...recordada, topic: 'Objetivo, nuevo con punto' };
    expect(correr([conPunto], [pasada(T1, sinPunto)]).discrepancies.map(d => d.topic)).toEqual(['Objetivo, recordado sin punto']);
  });
});

describe('recordar — la tarjeta estable, el orden y la fecha', () => {
  it('lo recordado en el orden de la pasada más reciente, con su título y sus citas; lo nuevo detrás', () => {
    const otraC2 = contra('Plazo de caducidad del material esterilizado', 'mantiene su esterilidad durante un máximo de 6 meses', C2.existingDocSays);
    const r = correr([otraC2, C12], [pasada(T2, C1, C2), pasada(T1, C3)]);
    expect(r.discrepancies.map(d => [d.topic, d.memoria?.encontradaPorElJuez])).toEqual([
      ['Responsable último', false], ['Caducidad A', true], ['Periodicidad del control biológico', false], ['Objetivo del indicador', true],
    ]);
    expect(r.discrepancies[1].newDocSays).toBe(C2.newDocSays);
    expect(r.contadores).toEqual({
      'memoria.recordados': 2, 'memoria.reencontrados': 1, 'memoria.nuevos': 1, 'memoria.quitados_por_frase': 0, 'memoria.quitados_sin_candidato': 0,
      'memoria.fundidos_por_cita_corta': 0,
      // 13/12: el identificador, la primera vez. Tres líneas recordadas y una nueva del juez: cuatro ids; la del juez
      // que casa con Caducidad A, colocada por la regla. Las mismas líneas que sin identificador.
      'memoria.ids_nuevos': 4, 'memoria.ids_por_cita_exacta': 0, 'memoria.ids_por_regla': 1, 'memoria.ids_cambio_por_edicion': 0,
      'memoria.ids_alias_recortados': 0, 'memoria.ids_en_el_tope': 0, 'memoria.ids_alias_en_dos': 0,
      'memoria.ids_lineas_de_mas': 0, 'memoria.ids_lineas_de_menos': 0, 'memoria.ids_fallo': 0,
    });
  });

  it('«desde» es la fecha más antigua en que se conoce (también la de su marca); lo nuevo, ahora', () => {
    const conMarca = { ...C1, memoria: { encontradaPorElJuez: false, desde: T0 } };
    expect(correr([], [pasada(T2, C1), pasada(T1, C1)]).discrepancies[0].memoria?.desde).toBe(T1);
    expect(correr([], [pasada(T2, C1), pasada(T1, conMarca)]).discrepancies[0].memoria?.desde).toBe(T0);
    expect(correr([C12], []).discrepancies[0].memoria).toEqual({ encontradaPorElJuez: true, desde: AHORA });
  });

  it('la misma cita en veinte pasadas guardadas es UN recordado', () => {
    const r = correr([], Array.from({ length: 20 }, (_, i) => pasada(`2026-12-0${(i % 7) + 1}T10:00:00.000Z`, C1)));
    expect(r.discrepancies).toHaveLength(1);
  });

  it('lo recordado sale limpio: sin el tachado guardado, y con la posición medida en el texto de AHORA', () => {
    const viejo = { ...C1, dismissed: true, descartesQueLoReconocen: ['x'], posicion: { nuevo: { estado: 'sin_texto' as const }, existente: { estado: 'sin_texto' as const } } };
    const d = correr([], [pasada(T1, viejo)]).discrepancies[0] as Contradiccion & { dismissed?: boolean; descartesQueLoReconocen?: string[] };
    expect(d.dismissed).toBeUndefined();
    expect(d.descartesQueLoReconocen).toBeUndefined();
    expect(d.posicion?.nuevo).toMatchObject({ estado: 'ubicada', huellaDelTexto: generateContentHash(NOR) });
    expect(d.posicion?.existente).toMatchObject({ estado: 'ubicada', huellaDelTexto: generateContentHash(CLI_TXT) });
  });
});

describe('recordar — lo que se quita y lo que no se recuerda', () => {
  const CORREGIDA = 'El control biológico del autoclave se realiza con periodicidad mensual, el primer día laborable de cada mes';
  const borrador = () => NOR.replace('se realiza semanalmente, todos los lunes a primera hora', 'se realiza con periodicidad mensual, el primer día laborable de cada mes');

  it('la frase corregida: lo recordado se quita y se cuenta', () => {
    expect(borrador()).not.toBe(NOR);
    const r = correr([], [pasada(T1, C1, C3)], { analizado: borrador() });
    expect(r.discrepancies.map(d => d.topic)).toEqual(['Responsable último']);
    expect(r.contadores['memoria.quitados_por_frase']).toBe(1);
  });

  it('decisión 5: lo hallado sobre el borrador sigue en el borrador y no sale en la bandeja', () => {
    const delBorrador = contra('Mensual en los dos', CORREGIDA, CORREGIDA);
    expect(correr([], [pasada(T1, delBorrador)], { analizado: borrador() }).discrepancies.map(d => d.topic)).toEqual(['Mensual en los dos']);
    const enLaBandeja = correr([], [pasada(T1, delBorrador)]);
    expect(enLaBandeja.discrepancies).toEqual([]);
    expect(enLaBandeja.contadores['memoria.quitados_por_frase']).toBe(1);
  });

  it('sin el texto del candidato (borrado, fuera del corpus) o con el propio documento de candidato: se quita aparte', () => {
    const r = correr([], [pasada(T1, C1, { ...C12, existingDocumentId: DOC })], { candidatos: new Map([[DOC, NOR]]) });
    expect(r.discrepancies).toEqual([]);
    expect(r.contadores).toMatchObject({ 'memoria.quitados_sin_candidato': 2, 'memoria.quitados_por_frase': 0 });
  });

  it('sólo se recuerda lo confirmado por el verificador, nunca lo posible ni las filas de tabla', () => {
    expect(esRecordable(C1)).toBe(true);
    expect(esRecordable({ ...C1, confirmedBy: 'estructura' })).toBe(true);
    for (const d of [{ ...C1, confirmedBy: undefined }, { ...C1, confidence: 'posible' as const }, { ...C1, origen: 'diff_tabular' as const }, { ...C1, existingDocumentId: undefined }]) {
      expect(esRecordable(d)).toBe(false);
      const r = correr([], [pasada(T1, d)]);
      expect(r.discrepancies).toEqual([]);
      expect(r.contadores).toMatchObject({ 'memoria.quitados_por_frase': 0, 'memoria.quitados_sin_candidato': 0 });
    }
  });

  it('una fila de tabla nueva no se compara con lo recordado: va detrás, como hoy', () => {
    const fila = { ...C1, origen: 'diff_tabular' as const, topic: 'Fila' };
    expect(correr([fila], [pasada(T1, C1)]).discrepancies.map(d => d.topic)).toEqual(['Responsable último', 'Fila']);
  });
});

describe('recordarSinTumbar — no tumba el análisis', () => {
  const analisis = (d: Contradiccion[], extra: Partial<FinalAnalysis> = {}) => ({ discrepancies: d, isDuplicate: false, pipelineCounters: { 'juez.citas_recompuestas': 0 }, ...extra }) as unknown as FinalAnalysis;
  const base = { leerMemoria: async () => [pasada(T1, C1)], leerCandidatos: async () => new Map([[CLI, CLI_TXT]]), ahora: AHORA };

  it('con documento: lo recordado entra y los contadores se suman, con memoria.fallo a cero', async () => {
    const a = await recordarSinTumbar(analisis([C12]), { ...base, documento: DOC, analizado: NOR });
    expect(a.discrepancies.map(d => d.topic)).toEqual(['Responsable último', 'Objetivo del indicador']);
    expect(a.pipelineCounters).toMatchObject({ 'juez.citas_recompuestas': 0, 'memoria.fallo': 0, 'memoria.recordados': 1, 'memoria.nuevos': 1 });
  });

  it('sin documento (la subida del chat) o con un duplicado: no corre, sin contadores', async () => {
    const a = analisis([C12]);
    expect(await recordarSinTumbar(a, { ...base, documento: null, analizado: NOR })).toBe(a);
    const dup = analisis([], { isDuplicate: true });
    expect(await recordarSinTumbar(dup, { ...base, documento: DOC, analizado: NOR })).toBe(dup);
  });

  it('si falla la lectura de las pasadas, o la de los candidatos: sale como hoy, con memoria.fallo 1', async () => {
    const roto = async (): Promise<never> => { throw new Error('x'); };
    for (const p of [{ leerMemoria: roto }, { leerCandidatos: roto }]) {
      const a = await recordarSinTumbar(analisis([C12]), { ...base, ...p, documento: DOC, analizado: NOR });
      expect(a.discrepancies.map(d => d.topic)).toEqual(['Objetivo del indicador']);
      expect(a.discrepancies[0].memoria).toBeUndefined();
      expect(a.pipelineCounters).toEqual({ 'juez.citas_recompuestas': 0, 'memoria.fallo': 1 });
    }
  });
});

describe('las lecturas de verdad (se lee el código: aquí no hay Supabase)', () => {
  const src = readFileSync('lib/analysis/memoria-de-hallazgos.ts', 'utf8').replace(/\r\n/g, '\n');
  it('las pasadas: rápidos del documento, de la organización, los más recientes primero y con tope', () => {
    expect(MAX_PASADAS_RECORDADAS).toBe(50);
    expect(src).toContain(".eq('org_id', orgId).eq('document_id', documento).eq('analysis_type', 'quick')");
    expect(src).toContain(".order('created_at', { ascending: false }).limit(MAX_PASADAS_RECORDADAS);");
  });
  it('los candidatos: sólo los del corpus de hoy, con texto; y un error de la base LANZA, no devuelve vacío', () => {
    expect(src).toContain('if (esElegibleParaCorpus(f.analysis_status) && f.full_text && f.full_text.trim().length > 0) out.set(f.id, f.full_text);');
    // Tres desde el 21/12 (3c): la memoria por documento, la memoria por huella y los candidatos.
    expect(src.match(/if \(error\) throw new LecturaDeLaMemoriaFallida/g)).toHaveLength(3);
  });
});

describe('el cableado (se lee el código)', () => {
  const ruta = readFileSync('app/api/analyze-v2/route.ts', 'utf8').replace(/\r\n/g, '\n');
  const pos = (s: string) => { const i = ruta.indexOf(s); expect(i, s).toBeGreaterThan(-1); return i; };

  it('después del pipeline y antes del portero, de los descartes y del guardado; con el propietario, el mismo con que se guarda', () => {
    const memoria = pos('const recordado = await recordarSinTumbar(delPipeline, {');
    expect(pos('const delPipeline = await usageContext.run(llmAcc, () =>')).toBeLessThan(memoria);
    for (const despues of ['= problemasDelAnalisis(analysis);', 'const marcado = await marcarSinTumbar(', 'const saveResult = await saveAnalysisResult(']) {
      expect(pos(despues)).toBeGreaterThan(memoria);
    }
    expect(ruta).toContain('documento: documentoPropietario,\n      leerMemoria: doc => leerMemoria(supabase, orgId, doc),');
    expect(ruta).toContain('documentId: documentoPropietario,');
    expect(ruta).toContain('analizado: stripSegmentationMarkers(text),\n      ahora: new Date().toISOString(),');
  });

  it('la petición del juez no cambia: el pipeline no conoce la memoria, y su entrada es la de antes', () => {
    expect(readFileSync('lib/analysis/pipeline.ts', 'utf8').replace(/\r\n/g, '\n')).not.toContain('memoria-de-hallazgos');
    expect(ruta).toContain('newDocumentText: stripSegmentationMarkers(text),');
    expect(ruta).toContain('newDocumentChunks: delAnalizado.trozos,');
  });

  it('el exhaustivo, como está: su trabajo se encola antes', () => {
    expect(pos('new_document_chunks: JSON.stringify(storedChunks ?? newDocChunks ?? null),')).toBeLessThan(pos('recordarSinTumbar(delPipeline'));
    expect(readFileSync('worker/src/index.ts', 'utf8')).not.toContain('recordar');
  });
});

describe('la regla del 40 %, en un solo sitio', () => {
  it('los dos que la usan la importan de regla-del-tramo.ts y no la escriben', () => {
    // Desde el 13/12 la memoria la usa a través de `lo-recordado.ts`, su pieza común con el identificador.
    for (const f of ['lib/analysis/descarte-por-tramo.ts', 'lib/analysis/lo-recordado.ts', 'lib/analysis/grupos-de-hallazgos.ts']) {
      const src = readFileSync(f, 'utf8');
      expect(src, f).toContain("from './regla-del-tramo'");
      expect(src, f).not.toMatch(/0\.4\b|>= UMBRAL_DEL_TRAMO|< CITA_MINIMA_DEL_TRAMO/);
    }
    for (const f of ['lib/analysis/memoria-de-hallazgos.ts', 'lib/analysis/identidad-de-hallazgos.ts']) {
      const src = readFileSync(f, 'utf8');
      expect(src, f).not.toContain("from './regla-del-tramo'");
      expect(src, f).not.toMatch(/0\.4\b|UMBRAL_DEL_TRAMO|CITA_MINIMA/);
    }
  });
});
