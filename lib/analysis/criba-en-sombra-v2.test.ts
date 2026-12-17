import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, it, expect } from 'vitest';
import { chunkSegments, extractSegments } from '@/lib/chunking';
import { toStoredChunks } from '@/lib/read-chunks';
import { pickSampledTexts } from './muestras';
import {
  calcularLaCriba,
  cerrarLaCriba,
  consultasDelPreambulo,
  TOPE_DE_PASAJES_GUARDADOS,
  type PasajeDeUnaConsulta,
} from './criba-en-sombra';

/**
 * LA CRIBA v2, EN SOMBRA (arquitecto, 17/12/2026, 16:35, commit 1 de la fase 1): todas las parejas de cada
 * documento (con tope), el preámbulo del analizado marcado y cuántos documentos encuentra cada consulta, para contar
 * con SQL cualquier regla del indicio y cualquier suelo sobre lo guardado. Lee disco (el corpus): lleva su tope.
 */

const p = (documentId: string, chunkIndex: number, score: number): PasajeDeUnaConsulta => ({ documentId, chunkIndex, score });
const calcular = (porConsulta: PasajeDeUnaConsulta[][], extra: { preambulo?: number; corpus?: number | null } = {}) =>
  calcularLaCriba({
    porConsulta, afines: new Set(), topK: 25, msBusqueda: 1,
    consultasDelPreambulo: extra.preambulo ?? 0, documentosEnElCorpus: extra.corpus === undefined ? 8 : extra.corpus,
  });

async function muestrasDe(fichero: string): Promise<string[]> {
  const trozos = toStoredChunks(chunkSegments(await extractSegments(readFileSync(path.join('corpus-pruebas', fichero)), fichero), 'd', fichero, 'o'));
  return pickSampledTexts(trozos.map(t => ({ text: t.text })));
}

describe('el preámbulo: las consultas de antes de la primera sección', () => {
  it('casos sintéticos: la portada sin encabezado cuenta; sin ningún encabezado, nada', () => {
    expect(consultasDelPreambulo(['Portada · Chamberí', '# 1. Objeto', 'texto', '## 1.2. Más'])).toBe(1);
    expect(consultasDelPreambulo(['Portada', 'Índice', '# 1. Objeto'])).toBe(2);
    expect(consultasDelPreambulo(['# 1. Objeto', 'Portada al final'])).toBe(0);
    expect(consultasDelPreambulo(['[Hoja "Tarifas"] Código: A', '[Hoja "Tarifas"] Código: B'])).toBe(0);
    expect(consultasDelPreambulo([])).toBe(0);
    // Un «#» que no abre el trozo, o sin espacio detrás, no es un encabezado.
    expect(consultasDelPreambulo(['Precio #1 de la tabla', '#etiqueta', '# 1. Objeto'])).toBe(2);
    // EMPIEZA POR, no CONTIENE: la portada de la plantilla lleva la fecha con estilo de encabezado dentro.
    expect(consultasDelPreambulo(['__DENTAVIA__\n\n__Versión__\n\n# 9 de febrero de 2026\n', '# 1. Objeto'])).toBe(1);
    expect(consultasDelPreambulo(['\n  # 1. Objeto', 'texto'])).toBe(0);
  });

  // Los documentos de la plantilla de la casa: la cabecera («DENTAVIA CLÍNICAS DENTALES · Chamberí · Salamanca ·
  // Retiro») es el trozo 0 y es lo único antes de la primera sección. CLI-01 (.txt) empieza por su sección 1 y la
  // hoja (OPE-13) no tiene secciones: los dos, 0.
  it.each([
    ['NOR-11_gestion-de-residuos-sanitarios.docx', 1],
    ['NOR-10_protocolo-esterilizacion-instrumental.docx', 1],
    ['CLI-12_manual-calidad-clinica.docx', 1],
    ['CLI-13_instrucciones-clinicas-residuos.docx', 1],
    ['CLI-01_protocolo-esterilizacion-instrumental.txt', 0],
    ['OPE-13_cobertura-por-clinica.xlsx', 0],
  ])('%s → %i', async (fichero, esperado) => {
    const muestras = await muestrasDe(fichero);
    expect(consultasDelPreambulo(muestras)).toBe(esperado);
    if (esperado === 1) expect(muestras[0]).toContain('DENTAVIA');
  }, 120_000);
});

describe('calcularLaCriba v2: los pasajes de cada documento y los documentos de cada consulta', () => {
  it('pasajes = una pareja por consulta que lo encuentra (la mejor de esa consulta), por orden de consulta', () => {
    const c = calcular([[p('A', 3, 0.8), p('A', 7, 0.9)], [], [p('A', 1, 0.95), p('B', 0, 0.7)]]);
    const a = c.cola.find(d => d.documentId === 'A')!;
    expect(a.pasajes).toEqual([{ consulta: 0, trozo: 7, score: 0.9 }, { consulta: 2, trozo: 1, score: 0.95 }]);
    expect(c.documentosPorConsulta).toEqual([1, 0, 2]);
  });

  it('el preámbulo se acota a las consultas que hay; el corpus pasa tal cual, también null', () => {
    expect(calcular([[], []], { preambulo: 5 }).consultasDelPreambulo).toBe(2);
    expect(calcular([[]], { preambulo: -3 }).consultasDelPreambulo).toBe(0);
    expect(calcular([[]], { corpus: null }).documentosEnElCorpus).toBeNull();
    expect(calcular([[]], { corpus: 45 }).documentosEnElCorpus).toBe(45);
  });
});

describe('cerrarLaCriba v2: el tope de pasajes, el corpus sin contar y la versión', () => {
  /** n documentos con el mismo número de consultas cada uno, en el orden d00, d01… */
  function deTamano(n: number, consultas: number) {
    return Array.from({ length: consultas }, (_, q) =>
      Array.from({ length: n }, (_, k) => p(`d${String(k).padStart(2, '0')}`, q, 0.9 - k / 1000)));
  }

  it('el borde: 2.000 pasajes justos caben todos (con 1.999, o con «<», el último se quedaría fuera)', () => {
    const r = cerrarLaCriba({ estado: 'calculada', criba: calcular(deTamano(20, 100)) }, new Set());
    expect(r.campo?.documentosConPasajes).toBe(20);
    expect(r.contadores['criba.pasajes_recortados']).toBe(0);
  });

  it('documento entero o nada, en el orden de la cola, hasta el tope: el caso decisivo del 2.000', () => {
    // 20 documentos encontrados por 120 consultas cada uno: caben 16 (1.920); el 17.º llevaría a 2.040.
    const r = cerrarLaCriba({ estado: 'calculada', criba: calcular(deTamano(20, 120)) }, new Set());
    expect(TOPE_DE_PASAJES_GUARDADOS).toBe(2000);
    expect(r.campo?.documentosConPasajes).toBe(16);
    expect(r.contadores['criba.pasajes_recortados']).toBe(4);
    expect(r.campo?.cola.slice(0, 16).every(d => d.pasajes?.length === 120)).toBe(true);
    expect(r.campo?.cola.slice(16).every(d => d.pasajes === undefined)).toBe(true);
    expect(r.campo?.topeDePasajesGuardados).toBe(2000);
  });

  it('tras el primero que no cabe, ninguno más, aunque sea pequeño: lo guardado es siempre un principio de la cola', () => {
    // A (puesto 1) en 1.990 consultas, B (2) en 20 y C (3) en 5: A cabe; B no (2.010); C cabría (1.995) y no entra.
    const porConsulta = Array.from({ length: 1990 }, (_, q) => [
      p('A', q, 0.99),
      ...(q < 20 ? [p('B', q, 0.9)] : []),
      ...(q < 5 ? [p('C', q, 0.8)] : []),
    ]);
    const r = cerrarLaCriba({ estado: 'calculada', criba: calcular(porConsulta) }, new Set());
    expect(r.campo?.cola.map(d => [d.documentId, d.pasajes?.length ?? null])).toEqual([['A', 1990], ['B', null], ['C', null]]);
    expect(r.contadores['criba.pasajes_recortados']).toBe(2);
    expect(r.campo?.documentosConPasajes).toBe(1);
  });

  it('el campo lleva la versión 2, el preámbulo, el corpus y los documentos de cada consulta; sin corpus, su contador', () => {
    const r = cerrarLaCriba({ estado: 'calculada', criba: calcular([[p('A', 0, 0.9)], [p('A', 1, 0.8), p('B', 2, 0.7)]], { preambulo: 1, corpus: null }) }, new Set(['A']));
    expect(r.campo).toMatchObject({ version: 2, consultasDelPreambulo: 1, documentosEnElCorpus: null, documentosPorConsulta: [1, 2] });
    expect(r.contadores['criba.corpus_sin_contar']).toBe(1);
    const conCorpus = cerrarLaCriba({ estado: 'calculada', criba: calcular([[p('A', 0, 0.9)]], { corpus: 8 }) }, new Set());
    expect(conCorpus.contadores['criba.corpus_sin_contar']).toBe(0);
  });

  it('lo guardado no comparte objetos con lo calculado (pasajes y documentos por consulta)', () => {
    const criba = calcular([[p('A', 0, 0.9)]]);
    const r = cerrarLaCriba({ estado: 'calculada', criba }, new Set());
    r.campo!.cola[0].pasajes![0].score = 0;
    r.campo!.documentosPorConsulta[0] = 99;
    expect(criba.cola[0].pasajes[0].score).toBe(0.9);
    expect(criba.documentosPorConsulta[0]).toBe(1);
  });
});

describe('arquitectura: el preámbulo sale de las muestras y el corpus se cuenta una vez', () => {
  const r = readFileSync('lib/analysis/retrieval.ts', 'utf8');
  it('retrieval los pasa a la criba, con la guarda de un vector por muestra', () => {
    expect(r).toContain('consultasDelPreambulo: consultasDelPreambulo(batchResults.length === sampleTexts.length ? sampleTexts : []),');
    expect(r).toContain('documentosEnElCorpus: await documentosEnElCorpus(supabase, orgId),');
    expect(r.split('documentosEnElCorpus(').length - 1).toBe(1);
  });
  it('el corpus se cuenta con el estado del corpus de siempre, no con un literal', () => {
    const c = readFileSync('lib/analysis/criba-en-sombra.ts', 'utf8');
    expect(c).toContain(".eq('analysis_status', ESTADO_DEL_CORPUS);");
    expect(c).not.toMatch(/'analizado'/);
  });
});
