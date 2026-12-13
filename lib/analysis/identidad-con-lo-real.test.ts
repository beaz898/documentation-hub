import { readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import { LISTAS_ENTERAS } from '@/app/api/admin/medida-f130/casos-de-la-lista';
import { extractSegments, joinSegments, stripSegmentationMarkers } from '@/lib/chunking';
import { agrupar } from './grupos-de-hallazgos';
import { armar, decidirSinIds, prepararLoRecordado } from './lo-recordado';
import { recordar, type Contradiccion, type PasadaRecordada } from './memoria-de-hallazgos';

/**
 * LA REPETICIÓN DE LO REAL (arquitecto, 13/12/2026): con las tarjetas archivadas, la primera pasada con ids enseña
 * exactamente lo que enseña hoy (mismas tarjetas, textos, orden, problemas y frases), y la segunda, lo mismo con los
 * mismos ids. Las tarjetas son las de `SQL_CHG_15` del 10/12 (13:08) y del 11/12 (14:55), con título y citas literales,
 * tal como las dejó el examen del árbitro (`app/api/admin/medida-f130/casos-de-la-lista.ts`, carpeta TEMPORAL: si se
 * retira, esta prueba se queda sin datos y hay que traerlos aquí). Cada día es UNA pasada con todas sus tarjetas, sobre
 * los textos de corpus-pruebas/. Las del 11/12 a las 13:28 y a las 17:53 sólo están archivadas como lista de pantalla,
 * que enseña cada frase del analizado una vez: con ellas no se pueden rehacer las tarjetas.
 */
const DOC: Record<string, string> = { 'NOR-11': 'NOR-11_gestion-de-residuos-sanitarios.docx', 'NOR-10': 'NOR-10_protocolo-esterilizacion-instrumental.docx' };
const CAND: Record<string, string> = { 'CLI-12': 'CLI-12_manual-calidad-clinica.docx', 'CLI-13': 'CLI-13_instrucciones-clinicas-residuos.docx' };
const TEXTOS = new Map<string, string>();
beforeAll(async () => {
  for (const n of [...Object.values(DOC), ...Object.values(CAND)]) {
    TEXTOS.set(n, stripSegmentationMarkers(joinSegments(await extractSegments(readFileSync(`corpus-pruebas/${n}`), n))));
  }
}, 60_000);

/** Una pasada por documento y día, con todas las tarjetas de sus listas, con fechas `desde` distintas y fijas. */
function laPasada(doc: 'NOR-11' | 'NOR-10', dia: '10/12' | '11/12'): Contradiccion[] {
  const listas = LISTAS_ENTERAS.filter(l => l.nombre.startsWith(doc) && l.nombre.endsWith(`del ${dia}`));
  return listas.flatMap(l => {
    const cand = l.nombre.match(/contra (CLI-1[23])/)![1];
    // Con el problema guardado de cada una (`problema Pn` de SQL_CHG_15), para que «un problema no se parte solo» actúe.
    return l.problemas.flatMap((p, k) => p.map(t => ({
      topic: t.titulo, newDocSays: t.analizado, existingDocSays: t.candidato,
      existingDocumentId: CAND[cand], existingDocument: CAND[cand], confirmedBy: 'juicio',
      grupo: { id: `${cand}-P${k + 1}`, titulo: p[0].titulo },
    }) as Contradiccion));
  }).map((d, i) => ({ ...d, memoria: { encontradaPorElJuez: false, desde: `2026-11-${String(10 + i).padStart(2, '0')}T10:00:00.000Z` } }));
}

const contador = () => { let n = 0; return () => `g${++n}`; };
const sinHallazgo = (ds: Contradiccion[]) => ds.map(({ hallazgo: _h, ...d }) => d);
const enPantalla = (ds: Contradiccion[]) => ds.map(d => [d.topic, d.newDocSays, d.existingDocSays, d.grupo?.id, d.grupo?.frase, d.grupo?.sitio]);

describe.each([['NOR-11', '10/12'], ['NOR-11', '11/12'], ['NOR-10', '10/12'], ['NOR-10', '11/12']] as const)('lo real: %s, del %s', (doc, dia) => {
  const entrada = () => {
    const analizado = TEXTOS.get(DOC[doc])!;
    const candidatos = new Map(Object.values(CAND).map(n => [n, TEXTOS.get(n)!]));
    return { analizado, candidatos, documento: DOC[doc] };
  };
  const pasar = (memoria: PasadaRecordada[], nuevoId: () => string) => {
    const e = entrada();
    const r = recordar({ nuevas: [], memoria, ...e, ahora: '2026-12-13T12:00:00.000Z', nuevoId });
    const g = agrupar({ discrepancias: r.discrepancies, analizado: e.analizado, candidatos: e.candidatos, nuevoId: contador(), puentes: r.puentes });
    return { r, enseña: g.discrepancies };
  };

  it('la primera pasada con ids enseña exactamente lo de hoy; la segunda, lo mismo con los mismos ids', () => {
    const e = entrada();
    const ventana = [{ creado: '2026-12-11T13:00:00.000Z', discrepancias: laPasada(doc, dia) }];
    expect(ventana[0].discrepancias.length).toBeGreaterThan(1);
    // Hoy: la decisión sin identificador, y los grupos encima.
    const prep = prepararLoRecordado({ memoria: ventana, ...e });
    expect([prep.quitadosPorFrase, prep.quitadosSinCandidato]).toEqual([0, 0]);
    const hoy = decidirSinIds(prep, [], '2026-12-13T12:00:00.000Z');
    const deHoy = agrupar({ discrepancias: armar(hoy.lineas, hoy.nuevas), analizado: e.analizado, candidatos: e.candidatos, nuevoId: contador(), puentes: hoy.puentes }).discrepancies;

    const primera = pasar(ventana, contador());
    expect(enPantalla(sinHallazgo(primera.enseña))).toEqual(enPantalla(deHoy));
    expect(sinHallazgo(primera.r.discrepancies).map(d => d.topic)).toEqual(armar(hoy.lineas, hoy.nuevas).map(d => d.topic));
    expect(primera.enseña.every(d => typeof d.hallazgo?.id === 'string')).toBe(true);
    expect(new Set(primera.enseña.map(d => d.hallazgo!.id)).size).toBe(primera.enseña.length);
    expect([primera.r.contadores['memoria.ids_lineas_de_mas'], primera.r.contadores['memoria.ids_lineas_de_menos']]).toEqual([0, 0]);

    const segunda = pasar([{ creado: '2026-12-13T11:00:00.000Z', discrepancias: primera.enseña }, ...ventana], () => 'NO-DEBE-SALIR');
    expect(enPantalla(segunda.enseña)).toEqual(enPantalla(primera.enseña));
    expect(segunda.enseña.map(d => d.hallazgo?.id)).toEqual(primera.enseña.map(d => d.hallazgo?.id));
    expect(segunda.r.contadores['memoria.ids_nuevos']).toBe(0);
    expect(segunda.r.contadores['memoria.ids_cambio_por_edicion']).toBe(0);
  });
});
