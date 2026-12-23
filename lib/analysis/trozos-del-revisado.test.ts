import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { chunkSegments, chunkText, joinSegments, stripSegmentationMarkers, extractSegments, type ExtractedSegment } from '@/lib/chunking';
import { toStoredChunks, type StoredChunk } from '@/lib/read-chunks';
import { huellaDelTexto } from './comparaciones-de-parejas';
import { INTERRUPTOR_PAREJA_ENTERA, judgeAllDocuments } from './judge';
import { pickSampledTexts } from './muestras';
import { trozosDelTextoDelEditor, trozosParaElRapido } from './trozos-del-editor';
import { trozosDelRevisado } from './trozos-del-revisado';

/**
 * LA BANDEJA ANALIZA LA VERSIÓN EN ESPERA (arquitecto, 23/12/2026, 19:26, punto 3). La cadena de la ruta con sus piezas de
 * verdad: `trozosDelRevisado` → las consultas (`pickSampledTexts`) y el juez (`trozosParaElRapido` → `judgeAllDocuments`),
 * hasta el enunciado que recibiría el modelo. Los documentos son los del ensayo de 4d. Que la ruta las encadena así se
 * comprueba leyendo el código, al final.
 */
const lf = (f: string) => readFileSync(f, 'utf8').replace(/\r\n/g, '\n');
const V2 = lf('claude/ensayo-4d/ENSAYO-02_cuidado-de-los-geranios.txt').trimEnd();
const NUEVA = 'cada ciento ochenta días', VIEJA = 'La regadera es verde', CAMBIADA = 'La regadera es azul';
const V3 = `${V2.replace(VIEJA, CAMBIADA)}\n\n6. CONTRASEÑAS DE LOS EQUIPOS\nLas contraseñas de los equipos informáticos se cambian ${NUEVA}.`;
const prosa = (text: string): ExtractedSegment[] => [{ type: 'text', text }];
const trozosDe = (s: ExtractedSegment[]) => toStoredChunks(chunkSegments(s, 'd', 'ENSAYO-02', 'o'));
const TIC = trozosDe(prosa(lf('corpus-pruebas/TIC-01_politica-equipos-y-copias.md')));

/** Lo que hace la ruta: qué consultas salen y qué enunciado recibe el juez. */
async function cadena(a: { espera: boolean; texto: string; segmentos?: unknown; activa: StoredChunk[] }) {
  const leerDeLaActiva = vi.fn(async () => a.activa);
  const leerSegmentos = vi.fn(async () => a.segmentos ?? null);
  const r = await trozosDelRevisado({ conVersionEnEspera: a.espera, texto: a.texto, nombre: 'ENSAYO-02', orgId: 'o', leerSegmentos, leerDeLaActiva });
  return { ...(await hastaElJuez(r.trozos, r.consultas, a.texto)), r, leerDeLaActiva, leerSegmentos };
}
async function hastaElJuez(guardados: StoredChunk[] | null, textos: string[] | null, texto: string) {
  const consultas = pickSampledTexts(textos ? textos.map(text => ({ text })) : chunkText(texto, 'temp-id', 'ENSAYO-02', 'o'));
  const { trozos } = trozosParaElRapido({ guardados, delFichero: null, documentoEnRevision: 'd', texto: stripSegmentationMarkers(texto) });
  let enunciado = '';
  vi.stubEnv(INTERRUPTOR_PAREJA_ENTERA, '1');
  try {
    await judgeAllDocuments({
      newDocumentName: 'ENSAYO-02', newDocumentSample: stripSegmentationMarkers(texto), newDocumentChunks: trozos,
      chunksByDocument: new Map([['tic', TIC]]),
      candidates: [{ documentId: 'tic', documentName: 'TIC-01.md', source: 'manual', rerankReason: '', rerankConfidence: 'alta',
        fragments: [{ text: TIC[0].text, documentId: 'tic', documentName: 'TIC-01.md', source: 'manual', score: 0.9, chunkIndex: 0 }] }],
      obtenerRespuesta: async p => {
        enunciado = p;
        return { overlapPercent: 0, verdict: 'tema_distinto', contradictions: [], overlappingContent: [], uniqueToNewDoc: [] } as never;
      },
    });
  } finally { vi.unstubAllEnvs(); }
  return { consultas, enunciado };
}
const huella = (s: string) => createHash('sha256').update(s).digest('hex');

describe('con una versión en espera, todo sale de su texto', () => {
  it('el escenario es el del fallo: la frase nueva sólo está en la nueva, y la vieja sólo en la activa', () => {
    expect([V2.includes(NUEVA), V2.includes(VIEJA), V3.includes(NUEVA), V3.includes(VIEJA)]).toEqual([false, true, true, false]);
  });

  it('EL FALLO, como control: con los trozos de la activa, el juez y las consultas no ven la frase nueva', async () => {
    const activa = trozosDe(prosa(V2));
    const { consultas, enunciado } = await hastaElJuez(activa, activa.map(c => c.text), V3);
    expect([enunciado.includes(NUEVA), consultas.join().includes(NUEVA)]).toEqual([false, false]);
    expect([enunciado.includes(VIEJA), consultas.join().includes(VIEJA)]).toEqual([true, true]);
  });

  const casos: Array<[string, unknown, number]> = [
    ['con sus segmentos', prosa(V3), 1],
    ['sin segmentos', null, 0],
    ['con la lista vacía', [], 0],
    ['con los segmentos de OTRA versión (la sincronización acaba de cambiarla)', prosa(V2), 0],
    ['con segmentos que sólo difieren en una mayúscula', prosa(V3.replace(CAMBIADA, CAMBIADA.toUpperCase())), 0],
  ];
  it.each(casos)('%s: la frase nueva está en las consultas y en el enunciado; la vieja, no; la activa ni se lee', async (_n, segmentos, deLaVersion) => {
    const c = await cadena({ espera: true, texto: V3, segmentos, activa: trozosDe(prosa(V2)) });
    expect([c.enunciado.includes(NUEVA), c.consultas.join().includes(NUEVA)]).toEqual([true, true]);
    expect([c.enunciado.includes(VIEJA), c.consultas.join().includes(VIEJA)]).toEqual([false, false]);
    expect(c.enunciado).toContain(CAMBIADA);
    expect(c.leerDeLaActiva).not.toHaveBeenCalled();
    expect(c.r.contadores).toEqual({ 'trozos.de_la_version_en_espera': deLaVersion, 'trozos.del_texto_recibido': 1 - deLaVersion });
  });

  it('los de la versión son los mismos que guardó la sincronización, y los del texto recibido, los del editor', async () => {
    const buenos = await cadena({ espera: true, texto: V3, segmentos: prosa(V3), activa: [] });
    expect(buenos.r.trozos).toEqual(trozosDe(prosa(V3)));
    expect(buenos.r.consultas).toEqual(trozosDe(prosa(V3)).map(c => c.text));
    const rehechos = await cadena({ espera: true, texto: V3, activa: [] });
    expect(rehechos.r.trozos).toEqual(trozosDelTextoDelEditor(V3));
    expect(rehechos.r.consultas).toBeNull();
  });

  it('una hoja de cálculo conserva sus celdas, tras pasar por el jsonb y con el texto que devuelve la bandeja', async () => {
    const f = 'OPE-10_tarifario-tratamientos-2026.xlsx';
    const segmentos = await extractSegments(readFileSync(`corpus-pruebas/${f}`), f);
    const texto = stripSegmentationMarkers(joinSegments(segmentos));   // lo que guarda `full_text` y devuelve /text
    const c = await cadena({ espera: true, texto, segmentos: JSON.parse(JSON.stringify(segmentos)), activa: [] });
    expect(c.r.contadores['trozos.de_la_version_en_espera']).toBe(1);
    expect(c.r.trozos).toEqual(trozosDe(segmentos));
    expect(c.r.trozos!.filter(t => t.chunkType === 'table_row' && t.cells).length).toBeGreaterThan(10);
  });

  it('lo que se apunta lleva la huella del texto que leyó el juez', async () => {
    const c = await cadena({ espera: true, texto: V3, segmentos: prosa(V3), activa: trozosDe(prosa(V2)) });
    // Los trozos son sus segmentos: unidos dan el texto cuya huella escriben las parejas y el análisis.
    expect(huellaDelTexto(joinSegments(prosa(V3)))).toBe(huellaDelTexto(V3));
    expect(c.r.trozos!.every(t => t.text.split('\n').every(l => V3.includes(l.replace(/^#+ /, ''))))).toBe(true);
  });
});

describe('SIN versión en espera, nada cambia', () => {
  it('un pendiente: los mismos trozos guardados (el mismo objeto), las mismas consultas y el mismo enunciado; sin contador', async () => {
    const guardados = trozosDe(prosa(V2));
    const c = await cadena({ espera: false, texto: V2, segmentos: prosa(V3), activa: guardados });
    expect(c.r.trozos).toBe(guardados);
    expect(c.r.contadores).toEqual({});
    expect(c.leerSegmentos).not.toHaveBeenCalled();
    // Lo de antes del arreglo: los guardados tal cual a las dos cosas.
    const antes = await hastaElJuez(guardados, guardados.map(t => t.text), V2);
    expect(c.consultas).toEqual(antes.consultas);
    expect(huella(c.enunciado)).toBe(huella(antes.enunciado));
    expect(c.enunciado).toContain(VIEJA);
  });

  it('un pendiente antiguo, sin trozos guardados: como hoy, ninguno, y las consultas del texto', async () => {
    const c = await cadena({ espera: false, texto: V2, activa: [] });
    expect(c.r).toEqual({ trozos: null, consultas: null, contadores: {} });
    expect(c.consultas).toEqual(chunkText(V2, 'temp-id', 'ENSAYO-02', 'o').map(t => t.text));
  });
});

describe('el cableado en analyze-v2 (se lee el código)', () => {
  const ruta = lf('app/api/analyze-v2/route.ts');
  it('la ruta pregunta aquí, con la versión en espera que leyó, y guarda los contadores', () => {
    expect(ruta).toContain('conVersionEnEspera: staged !== null, texto: text, nombre: fileName, orgId,');
    expect(ruta).toContain('leerSegmentos: () => leerSegmentosEnEspera(supabase, orgId, documentId),');
    expect(ruta).toContain('      storedChunkTexts = delRevisado.consultas;\n      storedChunks = delRevisado.trozos;\n      contadoresDeLosTrozos = delRevisado.contadores;');
    expect(ruta).toContain('mergeCounters(analysis.pipelineCounters, contadoresDeLosTrozos,');
    expect(ruta).toContain('? pickSampledTexts(storedChunkTexts.map(text => ({ text })))\n      : pickSampledTexts(chunks);');
  });
  it('la generación activa sólo se lee sin versión en espera: dentro de `leerDeLaActiva` y en la rama del modal', () => {
    expect(ruta.split('getDocumentChunks(supabase').length - 1).toBe(2);
    expect(ruta).toContain('leerDeLaActiva: async () => getDocumentChunks(supabase, {');
    expect(ruta).toContain('if (!storedChunks && !staged && documentoConEstructura) {');
  });
  it('los segmentos se leen de la versión en espera, por documento y organización', () => {
    const m = lf('lib/analysis/trozos-del-revisado.ts');
    expect(m).toContain("from('document_staged').select('segments')\n    .eq('document_id', documentId).eq('org_id', orgId).maybeSingle();");
  });
});
