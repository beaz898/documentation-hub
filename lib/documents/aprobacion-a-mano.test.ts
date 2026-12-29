import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  decisionAMano, MENSAJE_YA_NO_ESPERA, mensajeLlegoOtra, mensajeSeAnalizoOtraVez, mensajeSinAnalisis, VERSION_NO_REVISADA,
} from './aprobacion-a-mano';

/** Arquitecto, 23/12/2026, 09:45, punto 2, y 09:58, punto 3: se activa o se descarta lo que el usuario ha revisado, y nada más. */
describe.each(['activar', 'descartar'] as const)('decisionAMano: %s', gesto => {
  it('la versión en espera sigue apuntando al análisis que se enseña: sigue', () => {
    expect(decisionAMano(gesto, 'a1', 'a1')).toEqual({ sigue: true });
  });
  it.each([
    ['llegó otra versión (la sincronización borra el puntero)', null, 'a1', mensajeLlegoOtra],
    ['se analizó otra vez', 'a2', 'a1', mensajeSeAnalizoOtraVez],
    ['la pantalla no manda el análisis', 'a1', undefined, mensajeSinAnalisis],
    ['manda null, y la versión no tiene análisis: dos nulos no coinciden', null, null, mensajeSinAnalisis],
    ['manda la cadena vacía', '', '', mensajeSinAnalisis],
    ['manda otra cosa', 'a1', ['a1'], mensajeSinAnalisis],
  ])('%s: no', (_n, puntero, ensena, mensaje) => {
    expect(decisionAMano(gesto, puntero, ensena)).toEqual({ sigue: false, mensaje: mensaje(gesto) });
  });
});

it('los seis textos', () => {
  const de = (g: 'activar' | 'descartar') => [mensajeLlegoOtra(g), mensajeSeAnalizoOtraVez(g), mensajeSinAnalisis(g)];
  expect(de('activar')).toEqual([
    'Ha llegado una versión nueva mientras revisabas esta. No se ha activado: analízala.',
    'Esta versión se ha vuelto a analizar mientras la revisabas. No se ha activado: ábrela otra vez para ver el análisis nuevo.',
    'No se ha activado: recarga la página y vuelve a abrir el documento.',
  ]);
  expect(de('descartar')).toEqual([
    'Ha llegado una versión nueva mientras revisabas esta. No se ha descartado: analízala.',
    'Esta versión se ha vuelto a analizar mientras la revisabas. No se ha descartado: ábrela otra vez para ver el análisis nuevo.',
    'No se ha descartado: recarga la página y vuelve a abrir el documento.',
  ]);
});

const leer = (f: string) => readFileSync(f, 'utf8').replace(/\r\n/g, '\n');
/** La posición de un texto que tiene que estar una sola vez. */
const en = (codigo: string) => (t: string) => { expect(codigo.split(t).length - 1, t).toBe(1); return codigo.indexOf(t); };

describe('el cableado de mark-analyzed (se lee el código)', () => {
  const ruta = leer('app/api/documents/[id]/mark-analyzed/route.ts');
  const una = en(ruta);
  it('lee el puntero y el texto en la misma lectura, decide antes de activar y activa sólo ese texto', () => {
    const lee = una(".select('document_id, analysis_result_id, full_text')");
    const decide = una("const decision = decisionAMano('activar', stagedRow.analysis_result_id, body?.analysisResultId);");
    const frena = una('if (!decision.sigue) return noEsLaRevisada(decision.mensaje, id, orgId);');
    const activa = una("swapDocumentVectors(supabase, orgId, id, 'contenido_validado', huellaDelTexto(stagedRow.full_text))");
    expect(decide).toBeGreaterThan(lee);
    expect(frena).toBeGreaterThan(decide);
    expect(activa).toBeGreaterThan(frena);
  });
  it('si la activación dice que ya es otra, no se marca como revisado', () => {
    const otra = una("if (swapResult.otraVersion) return noEsLaRevisada(mensajeLlegoOtra('activar'), id, orgId);");
    expect(otra).toBeGreaterThan(ruta.indexOf('swapDocumentVectors(supabase'));
    expect(otra).toBeLessThan(ruta.indexOf('reviewed_at: new Date()'));
  });
  it('se pide activar y no hay nada en espera: 409, antes de tocar un vector o marcar nada', () => {
    expect(MENSAJE_YA_NO_ESPERA).toBe('Esta versión ya no está en espera. No se ha activado.');
    const nada = una('\n  if (body?.approveStaged === true) return noEsLaRevisada(MENSAJE_YA_NO_ESPERA, id, orgId);\n');
    expect(nada).toBeGreaterThan(una('\n  if (stagedRow) {\n'));
    expect(nada).toBeLessThan(una('await updateVectorMetadata('));
    expect(nada).toBeLessThan(ruta.lastIndexOf('reviewed_at: new Date()'));
  });
  it('se va entre la lectura y la activación: tampoco se marca como revisado', () => {
    const noop = una('    if (swapResult.noop) return noEsLaRevisada(MENSAJE_YA_NO_ESPERA, id, orgId);\n');
    expect(noop).toBeGreaterThan(una('const swapResult = await swapDocumentVectors('));
    expect(noop).toBeLessThan(ruta.indexOf('reviewed_at: new Date()'));
  });
  it('«Marcar como analizado» no pide activar: sigue su camino de siempre', () => {
    const pagina = leer('app/(authenticated)/settings/review/page.tsx');
    expect(pagina.split('approveStaged: true').length - 1).toBe(1);
    expect(leer('hooks/review/useIndexarSeleccion.ts')).not.toContain('approveStaged');
  });
  it('el rechazo es un 409 con su tipo, y su línea del registro sólo lleva ids', () => {
    una('{ error: mensaje, errorType: VERSION_NO_REVISADA }, { status: 409 }');
    una('console.warn(`[mark-analyzed] codigo=APROBACION_DE_OTRA_VERSION | org=${orgId} | doc=${documentId}`);');
  });
});

describe('el cableado de discard-staged (se lee el código)', () => {
  const ruta = leer('app/api/documents/[id]/discard-staged/route.ts');
  const una = en(ruta);
  it('el orden: decide, sella, borra la fila y, sólo si la ha borrado, guarda la huella y borra los vectores y los trozos', () => {
    const decide = una("const decision = decisionAMano('descartar', staged.analysis_result_id, body?.analysisResultId);");
    const frena = una('if (!decision.sigue) return noEsLaRevisada(decision.mensaje, id, orgId);');
    const sella = una('.update({ source_modified_at: staged.source_modified_at })');
    const borra = una('.delete()');
    const nada = una("if (!descartada) return noEsLaRevisada(mensajeLlegoOtra('descartar'), id, orgId);");
    const huella = una('.update({ discarded_content_hash: huellaDeLaVersion(descartada.full_text) })');
    const vectores = una('const restos = await borrarRestosDeLaVersion(supabase, {');
    const orden = [decide, frena, sella, borra, nada, huella, vectores];
    expect(orden).toEqual([...orden].sort((a, b) => a - b));
  });
  it('la condición va dentro de la consulta que borra, y los vectores son los de la fila borrada', () => {
    una(`    .delete()
    .eq('document_id', id)
    .eq('org_id', orgId)
    .eq('analysis_result_id', staged.analysis_result_id)
    .select('generation, chunk_count, full_text')
    .maybeSingle();`);
    una('orgId, documentId: id, generation: descartada.generation, trozos: descartada.chunk_count,');
    expect(ruta).not.toContain('deleteVectorsByIds');
  });
  it('el rechazo es un 409 con su tipo, y las líneas del registro sólo llevan ids', () => {
    una('{ error: mensaje, errorType: VERSION_NO_REVISADA }, { status: 409 }');
    una('console.warn(`[discard-staged] codigo=DESCARTE_DE_OTRA_VERSION | org=${orgId} | doc=${documentId}`);');
    una('codigo=DESCARTE_CON_RESTOS | org=${orgId} | doc=${id} | generacion=${descartada.generation} | motivo=${restos}`);');
  });
  it('si la huella no se guarda, el descarte sigue: sólo queda el código', () => {
    const desde = una('if (huellaError) {');
    const rama = ruta.slice(desde, una('// 4) Borrar sus vectores y sus trozos'));
    expect(rama).toContain('codigo=DESCARTE_SIN_HUELLA | org=${orgId} | doc=${id}');
    expect(rama).not.toContain('return');
  });
  it('la bandeja reconoce el tipo del 409', () => {
    expect(leer('app/(authenticated)/settings/review/page.tsx')).toContain(`data.errorType === '${VERSION_NO_REVISADA}'`);
  });
});
