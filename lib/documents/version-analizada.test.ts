import { readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import { generateContentHash } from '@/lib/analysis/hash-check';
import { huellaDelTexto } from '@/lib/analysis/comparaciones-de-parejas';
import { TAMANO_VENTANA } from '@/lib/analysis/reparto-de-la-pareja';
import { extractSegments, joinSegments, stripSegmentationMarkers } from '@/lib/chunking';
import { esLaVersionAnalizada, haLlegadoOtraVersion } from './version-analizada';

/** Arquitecto, 23/12/2026, 09:20, punto 3: no se activa una versión que nadie ha analizado, y las limpias se siguen activando. */
describe('esLaVersionAnalizada', () => {
  const T = 'Primer párrafo.\n\nSegundo párrafo.';
  it('el mismo texto, sí; con otra palabra, no', () => {
    expect(esLaVersionAnalizada(T, huellaDelTexto(T))).toBe(true);
    expect(esLaVersionAnalizada(T.replace('Segundo', 'Tercer'), huellaDelTexto(T))).toBe(false);
  });
  it('sin texto guardado, no (falla hacia no activar), aunque la huella sea la del texto vacío', () => {
    for (const v of [null, undefined, '']) expect(esLaVersionAnalizada(v, huellaDelTexto(''))).toBe(false);
  });
});

describe('haLlegadoOtraVersion: leída antes y al cerrar', () => {
  const h = huellaDelTexto('a');
  const a = { fullText: 'a' };
  const b = { fullText: 'b' };
  it.each([
    ['la misma las dos veces', [a, a], false],
    ['otra al cerrar', [a, b], true],
    ['ya era otra al empezar (llegó entre leer el texto y pedir el análisis)', [b, b], true],
    ['otra al empezar y la analizada al cerrar: ante la duda, no', [b, a], true],
    ['sin lectura al cerrar: lo decide la activación', [a, null], false],
    ['sin versión en espera', [null, null], false],
    ['al cerrar, sin texto guardado', [a, { fullText: null }], true],
  ])('%s', (_n, lecturas, esperado) => { expect(haLlegadoOtraVersion(lecturas, h)).toBe(esperado); });
});

/**
 * CONDICIÓN a): UN DESAJUSTE FALSO DEJARÍA DE ACTIVAR TODAS LAS VERSIONES LIMPIAS. El camino entero con ficheros de
 * verdad: lo que escribe la sincronización (`app/api/drive/sync/route.ts`, `full_text` y `content_hash`), el viaje en
 * JSON de ida y vuelta a la pantalla, y las tres huellas. Con hojas de cálculo, que llevan marcas de segmentación.
 */
describe('sin cambios, las huellas coinciden (ficheros del corpus)', () => {
  const FICHEROS = [
    'OPE-10_tarifario-tratamientos-2026.xlsx', 'RRHH-08_asignacion-de-guardias.xlsx',
    'NOR-10_protocolo-esterilizacion-instrumental.docx', 'CLI-12_manual-calidad-clinica.docx',
  ];
  const textos = new Map<string, string>();
  beforeAll(async () => {
    for (const f of FICHEROS) textos.set(f, joinSegments(await extractSegments(readFileSync(`corpus-pruebas/${f}`), f)));
  }, 60_000);

  it.each(FICHEROS)('%s', f => {
    const extraido = textos.get(f)!;
    const fila = { full_text: stripSegmentationMarkers(extraido), content_hash: generateContentHash(stripSegmentationMarkers(extraido)) };
    const text = (JSON.parse(JSON.stringify({ text: fila.full_text })) as { text: string }).text;
    expect(huellaDelTexto(text)).toBe(fila.content_hash);
    expect(esLaVersionAnalizada(fila.full_text, huellaDelTexto(text))).toBe(true);
    // Y con un carácter distinto en medio, ya no.
    const medio = Math.floor(text.length / 2);
    expect(esLaVersionAnalizada(`${text.slice(0, medio)}#${text.slice(medio)}`, huellaDelTexto(text))).toBe(false);
  });
  it('por encima del límite de lectura del juez (150.000), la huella es la del texto ENTERO: cuenta hasta el último carácter', () => {
    const uno = stripSegmentationMarkers(textos.get('CLI-12_manual-calidad-clinica.docx')!);
    const largo = uno.repeat(Math.ceil((TAMANO_VENTANA + 1) / uno.length) + 1);
    expect(largo.length).toBeGreaterThan(TAMANO_VENTANA);
    const text = (JSON.parse(JSON.stringify({ text: largo })) as { text: string }).text;
    expect(esLaVersionAnalizada(largo, huellaDelTexto(text))).toBe(true);
    expect(esLaVersionAnalizada(`${largo}#`, huellaDelTexto(text))).toBe(false);
    // El control: si la huella saliera del texto recortado, esa versión no se activaría nunca.
    expect(esLaVersionAnalizada(largo, huellaDelTexto(text.slice(0, TAMANO_VENTANA)))).toBe(false);
  });
  it('el control: al menos una hoja lleva marcas de segmentación, que es donde podían separarse', () => {
    expect([...textos.values()].some(t => t !== stripSegmentationMarkers(t))).toBe(true);
  });
});

describe('el cableado (se lee el código)', () => {
  const leer = (f: string) => readFileSync(f, 'utf8').replace(/\r\n/g, '\n');
  const ruta = leer('app/api/analyze-v2/route.ts');
  const una = (t: string) => { expect(ruta.split(t).length - 1, t).toBe(1); return ruta.indexOf(t); };

  it('la ruta vuelve a leer la versión en espera después del análisis y antes de decidir y de guardar', () => {
    const lee = una('const stagedAlCerrar = staged && documentoEnRevision ? await getStagedForDocument(supabase, documentoEnRevision, orgId) : null;');
    expect(una('const huellaDeLoAnalizado = huellaDelTexto(text);')).toBeGreaterThan(-1);
    expect(lee).toBeGreaterThan(una('const { hasIssues, hasCorpusIssues } = problemasDelAnalisis(analysis);'));
    expect(una('otraVersion: haLlegadoOtraVersion([staged, stagedAlCerrar], huellaDeLoAnalizado),')).toBeGreaterThan(lee);
    expect(una('const saveResult = await saveAnalysisResult(')).toBeGreaterThan(lee);
  });
  it('en la ruta, `text` es el que llegó o el extraído del fichero, y nada lo cambia después', () => {
    expect([...ruta.matchAll(/^\s*text\s*\+?=\s*(.+)$/gm)].map(m => m[1])).toEqual(['directText;', 'extracted;']);
    una('    let text: string;');
  });
  it('la activación recibe la huella; el análisis de la versión anterior no se ata a la nueva', () => {
    una("swapDocumentVectors(supabase, orgId, documentoEnRevision, 'contenido_validado', huellaDeLoAnalizado)");
    una('if (saveResult.ok && !puerta.portero.otraVersion) {');
    una(".eq('content_hash', staged.contentHash);");
    una('versionPromotedMessage = MENSAJE_DE_OTRA_VERSION;');
    una('codigo=VERSION_CAMBIADA_AL_ACTIVAR');
  });
  it('la activación compara antes de tocar un solo vector', () => {
    const swap = leer('lib/document-swap.ts');
    const compara = swap.indexOf('if (huellaDelAnalizado !== undefined && !esLaVersionAnalizada(staged.full_text, huellaDelAnalizado)) {');
    expect(compara).toBeGreaterThan(swap.indexOf('if (!staged) {'));
    expect(compara).toBeLessThan(swap.indexOf('allIds = await listVectorIdsByPrefix('));
    expect(swap.slice(compara, compara + 260)).toContain('result.otraVersion = true;\n    return result;');
  });
  it('las dos expresiones de la sincronización siguen siendo las de esta prueba', () => {
    const sync = leer('app/api/drive/sync/route.ts');
    expect(sync).toContain('const contentHash = generateContentHash(stripSegmentationMarkers(text));');
    expect(sync).toContain('full_text: stripSegmentationMarkers(text),');
  });
});
