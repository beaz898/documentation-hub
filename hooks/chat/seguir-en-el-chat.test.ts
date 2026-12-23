import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { FASE_DE_ANADIR, FASE_DE_SEGUIR, mensajeDeAnadido, NO_SE_PUDO_SEGUIR, seguirEnElChat, SIN_CONEXION, type SalidasDeSeguir } from './seguir-en-el-chat';
import type { PendingAnalysis } from './types';

/** 4c-2 (director y arquitecto, 22/12/2026): la tanda siguiente desde la ventana de resultados, con la red y la pantalla de mentira. */
const ANTES: PendingAnalysis = {
  fileName: 'NOR-11.docx', storagePath: 'u/1-NOR-11.docx', ref: 'r1', fileSize: 7,
  analysis: { summary: 'el de antes' }, documentSources: { 'A.docx': ['manual'] }, guardado: true,
};
const cola = (comparadas: number, conIndicios: number) => ({ cola: { comparadas, conIndicios, sinCandidato: 0 } });

async function correr(respuesta: { ok: boolean; datos?: Record<string, unknown> } | 'red', anadir: boolean | 'lanza' = true) {
  const hechos: unknown[][] = [];
  const s: SalidasDeSeguir = {
    pedir: async cuerpo => {
      hechos.push(['pedir', cuerpo]);
      if (respuesta === 'red') throw new TypeError('Failed to fetch');
      return { ok: respuesta.ok, json: async () => { if (!respuesta.datos) throw new SyntaxError('no es JSON'); return respuesta.datos; } };
    },
    anadir: async p => { hechos.push(['anadir', p]); if (anadir === 'lanza') throw new TypeError('Failed to fetch'); return anadir; },
    mostrarVentana: p => { hechos.push(['ventana', p]); },
    decir: (role, content) => { hechos.push(['decir', role, content]); },
    progreso: (n, fase) => { hechos.push(['progreso', n, fase]); },
    recargarCreditos: () => { hechos.push(['creditos']); },
  };
  await seguirEnElChat(ANTES, s);
  return hechos;
}
const EMPIEZA = [
  ['progreso', 10, FASE_DE_SEGUIR],
  ['pedir', { ref: 'r1', storagePath: 'u/1-NOR-11.docx', fileName: 'NOR-11.docx', seguirComparando: true }],
];
const TERMINA = [['progreso', 0, ''], ['creditos']];

describe('seguirEnElChat', () => {
  it('quedan pendientes: vuelve la ventana con el análisis nuevo y nada se añade', async () => {
    const analysis = { summary: 'el nuevo', ...cola(10, 13) };
    const documentSources = { 'B.docx': ['manual'] };
    expect(await correr({ ok: true, datos: { limpio: false, hasIssues: false, analysis, documentSources, guardado: false } }))
      .toEqual([...EMPIEZA, ['ventana', { ...ANTES, analysis, documentSources, guardado: false }], ...TERMINA]);
  });
  it('sin documentSources en la respuesta, los de antes', async () => {
    const hechos = await correr({ ok: true, datos: { limpio: false, analysis: {} } });
    expect(hechos[2]).toEqual(['ventana', { ...ANTES, analysis: {}, guardado: undefined }]);
  });
  it('N = M y ningún problema: se añade solo, y se dice DESPUÉS de añadirlo', async () => {
    const analysis = cola(13, 13);
    expect(await correr({ ok: true, datos: { limpio: true, analysis, guardado: true } })).toEqual([
      ...EMPIEZA, ['progreso', 96, FASE_DE_ANADIR], ['anadir', { ...ANTES, analysis }],
      ['decir', 'assistant', 'Comparado a fondo con los 13 documentos con indicios. Sin problemas: **NOR-11.docx** se ha añadido al corpus.'],
      ...TERMINA,
    ]);
  });
  it('si no entró en el corpus, no se dice que se ha añadido (el motivo lo dice quien indexa)', async () => {
    const hechos = await correr({ ok: true, datos: { limpio: true, analysis: cola(13, 13) } }, false);
    expect(hechos.some(h => h[0] === 'decir')).toBe(false);
  });
  it('el servidor rechaza: se dice lo que contestó y vuelve la ventana de antes', async () => {
    expect(await correr({ ok: false, datos: { error: 'El fichero subido ha caducado.' } }))
      .toEqual([...EMPIEZA, ['decir', 'error', 'El fichero subido ha caducado.'], ['ventana', ANTES], ...TERMINA]);
  });
  it('un rechazo sin JSON, o sin conexión: un mensaje fijo y la ventana de antes', async () => {
    expect(await correr({ ok: false })).toEqual([...EMPIEZA, ['decir', 'error', NO_SE_PUDO_SEGUIR], ['ventana', ANTES], ...TERMINA]);
    expect(await correr('red')).toEqual([...EMPIEZA, ['decir', 'error', SIN_CONEXION], ['ventana', ANTES], ...TERMINA]);
  });
  it('si se corta al añadir, vuelve la ventana con el análisis NUEVO, que ya está pagado', async () => {
    const analysis = cola(13, 13);
    const hechos = await correr({ ok: true, datos: { limpio: true, analysis } }, 'lanza');
    expect(hechos.slice(4)).toEqual([['decir', 'error', SIN_CONEXION], ['ventana', { ...ANTES, analysis, guardado: undefined }], ...TERMINA]);
  });
});

it('el mensaje sin cola, o con M = 0: sin la frase', () => {
  for (const a of [{}, cola(0, 0)]) expect(mensajeDeAnadido('X.docx', a)).toBe('Sin problemas: **X.docx** se ha añadido al corpus.');
});

describe('el hook (se lee el código)', () => {
  const hook = readFileSync('hooks/chat/useDocuments.ts', 'utf8').replace(/\r\n/g, '\n');
  it('indexa como analizado y sin forzar el reemplazo, y sólo dice true al final', () => {
    expect(hook).toContain("anadir: p => indexDocument(p.storagePath, p.fileName, p.fileSize, false, 'analizado', p.ref),");
    const indexar = hook.slice(hook.indexOf('async function indexDocument('), hook.indexOf('async function handleUpload('));
    expect(indexar.match(/return true;/g)).toHaveLength(1);
    expect(indexar.match(/return false;/g)).toHaveLength(3);
    expect(indexar).toContain('    await releaseLock();\n    return true;\n  }');
  });
});
