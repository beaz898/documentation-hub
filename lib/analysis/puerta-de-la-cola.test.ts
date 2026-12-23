import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { CampoDeLaCola } from './cola-de-parejas';
import { CONTADORES_DE_LA_PUERTA } from './contadores-de-la-cola';
import { mergeCounters } from './counters';
import {
  caminoDelAnalisis, colaPendiente, MENSAJE_DE_OTRA_VERSION, MENSAJE_POR_HALLAZGOS, puertaDeLaCola, type CaminoDelAnalisis,
} from './puerta-de-la-cola';

/** LA PUERTA DE LA COLA (22/12/2026, commit 4a): con documentos con indicios sin comparar, nada se activa ni se añade solo. */
const cola = (comparadas: number, conIndicios: number): CampoDeLaCola => ({
  version: 1, tamanoDeLaTanda: 5, conIndicios, comparadas, leidasEnParte: 0, comparadasAntes: 0, enLaTanda: 5,
  fallidasEnLaTanda: 0, pendientes: conIndicios - comparadas, sinCandidato: 0, lecturaFallida: false,
});

describe('colaPendiente', () => {
  it('sin cola, nunca', () => expect(colaPendiente({})).toBe(false));
  it('4b: con la cola en null (la bandeja, sin cola), nunca; y con las cifras guardadas, N < M', () => {
    expect(colaPendiente({ cola: null })).toBe(false);
    expect(colaPendiente({ cola: { comparadas: 5, conIndicios: 13, sinCandidato: 0 } })).toBe(true);
    expect(colaPendiente({ cola: { comparadas: 13, conIndicios: 13, sinCandidato: 0 } })).toBe(false);
  });
  it('con N < M, sí; con N = M, no (también con M = 0)', () => {
    expect(colaPendiente({ cola: cola(5, 10) })).toBe(true);
    expect(colaPendiente({ cola: cola(9, 10) })).toBe(true);
    expect(colaPendiente({ cola: cola(10, 10) })).toBe(false);
    expect(colaPendiente({ cola: cola(0, 0) })).toBe(false);
  });
  it('decide por N y M, no por el campo `pendientes`', () => {
    expect(colaPendiente({ cola: { ...cola(5, 10), pendientes: 0 } })).toBe(true);
    expect(colaPendiente({ cola: { ...cola(10, 10), pendientes: 3 } })).toBe(false);
  });
});

describe('caminoDelAnalisis', () => {
  it('los cuatro casos de los sujetos', () => {
    expect(caminoDelAnalisis({ conVersionEnEspera: true, documentoEnRevision: 'd', documentoPropietario: 'd' })).toBe('version_en_espera');
    expect(caminoDelAnalisis({ conVersionEnEspera: false, documentoEnRevision: 'd', documentoPropietario: 'd' })).toBe('otro');
    expect(caminoDelAnalisis({ conVersionEnEspera: false, documentoEnRevision: null, documentoPropietario: 'p' })).toBe('otro');
    expect(caminoDelAnalisis({ conVersionEnEspera: false, documentoEnRevision: null, documentoPropietario: null })).toBe('sin_documento');
    // Una versión en espera sin documento en revisión no es la del portero.
    expect(caminoDelAnalisis({ conVersionEnEspera: true, documentoEnRevision: null, documentoPropietario: null })).toBe('sin_documento');
  });
});

describe('puertaDeLaCola', () => {
  const p = (c: CampoDeLaCola | undefined, hasIssues: boolean, hasCorpusIssues: boolean, camino: CaminoDelAnalisis, otraVersion = false) =>
    puertaDeLaCola({ cola: c, hasIssues, hasCorpusIssues, camino, otraVersion });
  const SIN_CAMBIO = { 'portero.version_cambiada': 0 };

  it('sin cola, nada cambia: limpio = !hasIssues, el portero frena sólo por hallazgos, y ningún contador de la cola', () => {
    for (const camino of ['version_en_espera', 'sin_documento', 'otro'] as const) {
      const contadores = camino === 'version_en_espera' ? SIN_CAMBIO : {};
      expect(p(undefined, false, false, camino)).toEqual({ limpio: true, portero: { activa: true }, contadores });
      expect(p(undefined, true, false, camino)).toEqual({ limpio: false, portero: { activa: true }, contadores });
      expect(p(undefined, true, true, camino)).toEqual({ limpio: false, portero: { activa: false, mensaje: MENSAJE_POR_HALLAZGOS }, contadores });
    }
  });

  it('con la cola completa, como sin cola, y los dos contadores a cero', () => {
    const cero = { 'cola.no_activa_por_pendientes': 0, 'cola.no_anade_por_pendientes': 0 };
    expect(p(cola(10, 10), false, false, 'version_en_espera')).toEqual({ limpio: true, portero: { activa: true }, contadores: { ...cero, ...SIN_CAMBIO } });
    expect(p(cola(10, 10), false, false, 'sin_documento')).toEqual({ limpio: true, portero: { activa: true }, contadores: cero });
    expect(p(cola(10, 10), true, true, 'version_en_espera')).toEqual({ limpio: false, portero: { activa: false, mensaje: MENSAJE_POR_HALLAZGOS }, contadores: { ...cero, ...SIN_CAMBIO } });
  });

  it('LA PUERTA DEL PORTERO: con pendientes y sin hallazgos, no activa, dice cuántos quedan y lo cuenta', () => {
    const r = p(cola(5, 13), false, false, 'version_en_espera');
    expect(r.portero).toEqual({
      activa: false,
      mensaje: 'La nueva versión no se ha activado todavía. Comparado a fondo con 5 de 13 documentos con indicios. Quedan 8. Revísala en la bandeja.',
    });
    expect(r.limpio).toBe(false);
    expect(r.contadores).toEqual({ 'cola.no_activa_por_pendientes': 1, 'cola.no_anade_por_pendientes': 0, ...SIN_CAMBIO });
  });

  it('el portero, con hallazgos y pendientes: el mensaje de siempre y cuántos quedan; no lo cuenta (no lo frenó sólo la cola)', () => {
    const r = p(cola(5, 13), true, true, 'version_en_espera');
    expect(r.portero).toEqual({ activa: false, mensaje: `${MENSAJE_POR_HALLAZGOS} Comparado a fondo con 5 de 13 documentos con indicios. Quedan 8.` });
    expect(r.contadores['cola.no_activa_por_pendientes']).toBe(0);
  });

  it('el portero no frena por estilo: con sólo estilo y pendientes, lo frena la cola y se cuenta', () => {
    const r = p(cola(5, 10), true, false, 'version_en_espera');
    expect(r.portero.activa).toBe(false);
    expect(r.contadores['cola.no_activa_por_pendientes']).toBe(1);
    expect(p(cola(10, 10), true, false, 'version_en_espera').portero).toEqual({ activa: true });
  });

  it('LA PUERTA DEL CHAT: sin problemas y con pendientes, no está limpio, y se cuenta sólo sin documento', () => {
    const r = p(cola(5, 10), false, false, 'sin_documento');
    expect(r.limpio).toBe(false);
    expect(r.contadores).toEqual({ 'cola.no_activa_por_pendientes': 0, 'cola.no_anade_por_pendientes': 1 });
    expect(p(cola(5, 10), false, false, 'otro').contadores).toEqual({ 'cola.no_activa_por_pendientes': 0, 'cola.no_anade_por_pendientes': 0 });
    expect(p(cola(5, 10), false, false, 'otro').limpio).toBe(false);
  });

  it('con problemas y pendientes, no limpio, y no se cuenta: no lo frenó sólo la cola', () => {
    const r = p(cola(5, 10), true, false, 'sin_documento');
    expect(r.limpio).toBe(false);
    expect(r.contadores['cola.no_anade_por_pendientes']).toBe(0);
  });

  it('fuera de la versión en espera, el contador del portero no sube; fuera de la subida, el del chat tampoco', () => {
    expect(p(cola(5, 10), false, false, 'sin_documento').contadores['cola.no_activa_por_pendientes']).toBe(0);
    expect(p(cola(5, 10), false, false, 'version_en_espera').contadores['cola.no_anade_por_pendientes']).toBe(0);
  });

  it('el mensaje del portero lleva la frase de la cola (4b): con X, los que quedan son M − N − X, y no el campo guardado', () => {
    const conX = { ...cola(5, 13), sinCandidato: 2, pendientes: 0 };
    expect(p(conX, false, false, 'version_en_espera').portero).toEqual({
      activa: false,
      mensaje: 'La nueva versión no se ha activado todavía. Comparado a fondo con 5 de 13 documentos con indicios. Quedan 6. 2 no se han podido comparar. Revísala en la bandeja.',
    });
    // Sin ninguno por comparar pero con X: N < M, la versión sigue sin activarse y el mensaje dice por qué.
    expect(p({ ...cola(11, 13), sinCandidato: 2 }, true, true, 'version_en_espera').portero).toEqual({
      activa: false,
      mensaje: `${MENSAJE_POR_HALLAZGOS} Comparado a fondo con 11 de 13 documentos con indicios. 2 no se han podido comparar.`,
    });
  });

  it('OTRA VERSIÓN EN ESPERA (23/12): no se activa, lo dice y lo cuenta, con cola o sin ella; manda sobre los hallazgos y los pendientes', () => {
    const portero = { activa: false, mensaje: MENSAJE_DE_OTRA_VERSION, otraVersion: true };
    expect(MENSAJE_DE_OTRA_VERSION).toBe('Ha llegado una versión nueva mientras se analizaba. No se ha activado: analízala.');
    expect(p(undefined, false, false, 'version_en_espera', true)).toEqual({ limpio: true, portero, contadores: { 'portero.version_cambiada': 1 } });
    for (const [c, problemas] of [[cola(10, 10), false], [cola(5, 13), false], [cola(5, 13), true], [undefined, true]] as const) {
      const r = p(c, problemas, problemas, 'version_en_espera', true);
      expect(r.portero).toEqual(portero);
      expect(r.contadores['portero.version_cambiada']).toBe(1);
      expect(r.contadores['cola.no_activa_por_pendientes'] ?? 0).toBe(0);   // no la frenó sólo la cola
    }
  });

  it('fuera de la versión en espera no hay nada que activar: ni frena ni se cuenta', () => {
    for (const camino of ['sin_documento', 'otro'] as const) {
      expect(p(undefined, false, false, camino, true)).toEqual({ limpio: true, portero: { activa: true }, contadores: {} });
    }
  });

  it('los dos contadores están en el catálogo y viajan', () => {
    const todos = Object.fromEntries(CONTADORES_DE_LA_PUERTA.map(k => [k, 1]));
    expect(mergeCounters(todos)).toEqual(todos);
    expect(Object.keys(p(cola(1, 2), false, false, 'otro').contadores).sort()).toEqual([...CONTADORES_DE_LA_PUERTA].sort());
  });
});

describe('la ruta sólo llama (app/api/analyze-v2/route.ts)', () => {
  const ruta = readFileSync('app/api/analyze-v2/route.ts', 'utf8').replace(/\r\n/g, '\n');
  it('la puerta se decide con la cola y los sujetos, después de los dos criterios de problemas y antes de guardar', () => {
    expect(ruta.split('puertaDeLaCola(').length - 1).toBe(1);
    expect(ruta).toContain('const puerta = puertaDeLaCola({\n      cola: analysis.cola, hasIssues, hasCorpusIssues,\n      camino: caminoDelAnalisis({ conVersionEnEspera: staged !== null, documentoEnRevision, documentoPropietario }),\n      otraVersion: ');
    const decide = ruta.indexOf('const puerta = puertaDeLaCola(');
    expect(decide).toBeGreaterThan(ruta.indexOf('const { hasIssues, hasCorpusIssues } = problemasDelAnalisis(analysis);'));
    expect(decide).toBeLessThan(ruta.indexOf('const saveResult = await saveAnalysisResult('));
  });
  it('sus contadores se guardan con el análisis', () => {
    expect(ruta).toContain('pipelineCounters: mergeCounters(analysis.pipelineCounters, contadoresDeLosTrozos, marcado.contadores, puerta.contadores) },');
  });
  it('el portero pregunta a la puerta, y sólo ella decide; el swap queda en el else', () => {
    expect(ruta).toContain("} else if (!puerta.portero.activa) {");
    expect(ruta).toContain('versionPromotedMessage = puerta.portero.mensaje;');
    expect(ruta).not.toContain('} else if (hasCorpusIssues) {');
    const frena = ruta.indexOf('} else if (!puerta.portero.activa) {');
    const swap = ruta.indexOf("const swapResult = await swapDocumentVectors(supabase, orgId, documentoEnRevision, 'contenido_validado', huellaDeLoAnalizado);");
    expect(swap).toBeGreaterThan(frena);
  });
  it('la respuesta lleva `limpio` en el sobre, junto a `hasIssues`, y la cola en el análisis', () => {
    expect(ruta).toContain('      hasIssues,\n');
    expect(ruta).toContain('      limpio: puerta.limpio,\n');
    expect(ruta).toContain('        cola: analysis.cola,\n');
  });
});
