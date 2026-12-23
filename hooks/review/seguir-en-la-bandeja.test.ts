import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { FRASE_DEL_TEXTO_CAMBIADO } from '@/lib/analysis/frase-de-la-cola';
import { MENSAJE_DE_OTRA_VERSION } from '@/lib/analysis/puerta-de-la-cola';
import { NO_SE_PUDO_SEGUIR, SIN_CONEXION } from '@/hooks/chat/seguir-en-el-chat';
import {
  comoReabrir, mensajeDeActivada, mensajeDelPortero, NO_SE_PUDO_LEER, seguirEnLaBandeja, SIN_GUARDAR, type SalidasDeLaBandeja,
} from './seguir-en-la-bandeja';

/** 4c-3 (arquitecto, 23/12/2026): la tanda siguiente desde la bandeja, con la red y la pantalla de mentira. */
type R = { ok: boolean; datos?: Record<string, unknown> } | 'red';
async function correr(respuesta: R, texto: R = { ok: true, datos: { text: 'el recién leído' } }) {
  const hechos: unknown[][] = [];
  const responder = (r: R) => {
    if (r === 'red') throw new TypeError('Failed to fetch');
    return { ok: r.ok, json: async () => { if (!r.datos) throw new SyntaxError('no es JSON'); return r.datos; } };
  };
  const s: SalidasDeLaBandeja = {
    leerTexto: async () => { hechos.push(['leer']); return responder(texto); },
    pedir: async cuerpo => { hechos.push(['pedir', cuerpo]); return responder(respuesta); },
    cerrarYRecargar: async () => { hechos.push(['cerrar']); },
    recargarYReabrir: async () => { hechos.push(['reabrir']); },
    avisar: (t, bueno) => { hechos.push(['avisar', t, bueno]); },
  };
  await seguirEnLaBandeja({ id: 'd1', name: 'NOR-10.docx', huella: 'h1' }, s);
  return hechos;
}
const EMPIEZA = [
  ['leer'],
  ['pedir', { fileName: 'NOR-10.docx', text: 'el recién leído', documentoEnRevision: 'd1', seguirComparando: true, huellaDelAnalizado: 'h1' }],
];

describe('seguirEnLaBandeja', () => {
  it('sin versión en espera: la ventana se vuelve a abrir con lo nuevo, sin aviso', async () => {
    expect(await correr({ ok: true, datos: { analysis: {}, guardado: true } })).toEqual([...EMPIEZA, ['reabrir']]);
  });
  it('la versión nueva no se activa: se reabre, y DESPUÉS se dice lo que contesta el servidor', async () => {
    expect(await correr({ ok: true, datos: { versionPromoted: false, versionPromotedMessage: MENSAJE_DE_OTRA_VERSION } }))
      .toEqual([...EMPIEZA, ['reabrir'], ['avisar', MENSAJE_DE_OTRA_VERSION, false]]);
  });
  it('la versión nueva se activa: se cierra, se recarga y se dice', async () => {
    const analysis = { cola: { comparadas: 13, conIndicios: 13, sinCandidato: 0 } };
    expect(await correr({ ok: true, datos: { versionPromoted: true, analysis } })).toEqual([
      ...EMPIEZA, ['cerrar'],
      ['avisar', 'Comparado a fondo con los 13 documentos con indicios. Sin problemas: la versión nueva de «NOR-10.docx» se ha activado.', true],
    ]);
  });
  it('no se pudo guardar: se dice, también sin versión en espera', async () => {
    expect(await correr({ ok: true, datos: { guardado: false } })).toEqual([...EMPIEZA, ['reabrir'], ['avisar', SIN_GUARDAR, false]]);
  });
  it('el texto ha cambiado (409): se cierra, se refresca la lista y se dice', async () => {
    expect(await correr({ ok: false, datos: { error: 'x', errorType: 'texto_cambiado' } }))
      .toEqual([...EMPIEZA, ['cerrar'], ['avisar', FRASE_DEL_TEXTO_CAMBIADO, false]]);
  });
  it('otro rechazo: lo que contestó, o un mensaje fijo; la ventana se queda como estaba', async () => {
    expect(await correr({ ok: false, datos: { error: 'Créditos insuficientes' } })).toEqual([...EMPIEZA, ['avisar', 'Créditos insuficientes', false]]);
    expect(await correr({ ok: false })).toEqual([...EMPIEZA, ['avisar', NO_SE_PUDO_SEGUIR, false]]);
  });
  it('si no se lee el texto, no se pide nada', async () => {
    for (const t of [{ ok: false }, { ok: true, datos: { text: '' } }, { ok: true, datos: {} }] as R[]) {
      expect(await correr({ ok: true, datos: {} }, t)).toEqual([['leer'], ['avisar', NO_SE_PUDO_LEER, false]]);
    }
  });
  it('sin conexión', async () => {
    expect(await correr('red')).toEqual([...EMPIEZA, ['avisar', SIN_CONEXION, false]]);
  });
});

describe('las decisiones sueltas', () => {
  it('comoReabrir: una versión en espera sin su análisis no se enseña', () => {
    expect(comoReabrir(undefined)).toBe('cerrar');
    expect(comoReabrir({ stagedPending: false, stagedAnalysisResultId: null })).toBe('abrir');
    expect(comoReabrir({ stagedPending: true, stagedAnalysisResultId: 'a1' })).toBe('decidir');
    expect(comoReabrir({ stagedPending: true, stagedAnalysisResultId: null })).toBe('cerrar');
  });
  it('mensajeDelPortero: sólo si no se ha activado y hay algo que decir', () => {
    expect(mensajeDelPortero({ versionPromoted: false, versionPromotedMessage: 'm' })).toBe('m');
    for (const d of [{}, { versionPromoted: true, versionPromotedMessage: 'm' }, { versionPromoted: false }, { versionPromoted: false, versionPromotedMessage: '' }]) {
      expect(mensajeDelPortero(d)).toBeNull();
    }
  });
  it('mensajeDeActivada, sin la cola', () => {
    expect(mensajeDeActivada('X.docx', {})).toBe('Sin problemas: la versión nueva de «X.docx» se ha activado.');
  });
});

describe('el cableado (se lee el código)', () => {
  const leer = (f: string) => readFileSync(f, 'utf8').replace(/\r\n/g, '\n');
  const pagina = leer('app/(authenticated)/settings/review/page.tsx');
  it('la ventana: el botón sólo con la huella y si se ofrece; el aviso, dentro', () => {
    expect(pagina).toContain('onSeguir={huellaDelAnalisis ? handleSeguir : undefined}\n          aviso={actionError}');
    expect(pagina).toContain('{reviewDoc && reviewAnalysis && !siguiendo && (');
    const v = leer('components/AnalysisModal.tsx');
    expect(v.split('onSeguir={seOfreceSeguir(cola) ? onSeguir : undefined}').length - 1).toBe(2);
    expect(v).toContain('aviso={aviso}');
    const acciones = leer('components/AnalysisModal/ReviewActions.tsx');
    expect(acciones).toContain('{onSeguir && <BotonDeSeguir onClick={onSeguir} disabled={busy} />}');
    expect(acciones).toContain('{aviso && (');
  });
  it('aprobar y descartar mandan el id del análisis que se enseña, y sólo lo pone la ventana de decisión', () => {
    expect(pagina).toContain('JSON.stringify({ approveStaged: true, analysisResultId: reviewAnalysisId })');
    expect(pagina).toContain('JSON.stringify({ analysisResultId: reviewAnalysisId })');
    expect(pagina.split('throw await errorDeLaDecision(res);').length - 1).toBe(2);
    expect(pagina.split('setReviewAnalysisId(data.analysisResultId ?? null);').length - 1).toBe(1);
    expect(pagina.indexOf('setReviewAnalysisId(data.analysisResultId')).toBeGreaterThan(pagina.indexOf('const handleDecideDocument'));
    expect(pagina).toContain("if (data.errorType === 'version_no_revisada') {\n      closeReviewModal();\n      await recargarEnSilencio();");
    expect(leer('app/api/analysis-results/[id]/route.ts')).toContain('analysisResultId: result.id,');
  });
  it('si la lista no se recarga, se dice', () => {
    expect(pagina).toContain("if (!lista) setActionError('El análisis ha terminado, pero no se pudo recargar la lista. Recarga la página.');");
  });
  it('la tanda de la bandeja lee lo que dice el servidor y lo enseña', () => {
    const hook = leer('hooks/review/useReviewAnalysis.ts');
    expect(hook).toContain('if (!exhaustive) return { jobId: null, mensaje: mensajeDelPortero(data) };');
    expect(hook).toContain('if (mensaje) sinActivar.push({ documentId: doc.id, documentName: doc.name, message: mensaje });');
    expect(leer('components/review/AvisosDeLaBandeja.tsx')).toContain('<Lista de={analisis.sinActivar} />');
  });
  it('los avisos salen también con la lista vacía', () => {
    expect(pagina.indexOf('<AvisosDeLaBandeja')).toBeLessThan(pagina.indexOf('totalPending === 0 && ('));
    expect(pagina).toContain('{!loading && !error && (\n          <AvisosDeLaBandeja');
  });
});
