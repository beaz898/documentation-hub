import { describe, it, expect } from 'vitest';
import { armarLaLectura, elAnalizado, type DocumentoDelCorpus } from './armar';
import { estadosDeLosLotes } from './estados';
import { repartirEnLotes } from './lotes';

const nor: DocumentoDelCorpus = { id: 'nor', name: 'NOR-11_normativa.md', createdAt: '2026-12-20T17:00:00Z', contentHash: 'h' };
const docs: DocumentoDelCorpus[] = [
  nor,
  { id: 'fin', name: 'FIN-01_archivo.md', createdAt: '2026-12-20T16:00:00Z', contentHash: 'x' },
  { id: 'r09', name: 'RRHH-09_vacaciones.md', createdAt: '2026-12-20T16:00:00Z', contentHash: 'x' },
  { id: 'nuevo', name: 'OPE-99_nuevo.md', createdAt: '2026-12-20T18:00:00Z', contentHash: 'x' },
  { id: 'otro', name: 'NOR-110_otra.md', createdAt: '2026-12-20T16:00:00Z', contentHash: 'x' },
];
const trozosDelAnalizado = Array.from({ length: 10 }, (_, i) => ({
  chunkIndex: i, text: i === 9 ? 'Se conservan un MÍNIMO de cinco años.' : i === 2 ? 'Avisar en 72 horas.' : `trozo ${i}`,
}));
const trozosDe = new Map([
  ['fin', [{ chunkIndex: 0, text: 'portada' }, { chunkIndex: 2, text: 'Las facturas se  guardan dos años.' }]],
  ['r09', [{ chunkIndex: 2, text: 'Hay diez días naturales.' }]],
  ['nuevo', [{ chunkIndex: 0, text: 'nuevo' }]],
]);
const cola = [
  { documentId: 'fin', puesto: 1, mejorScore: 0.9, afin: true, alJuez: true, pasajes: [{ consulta: 9, trozo: 2, score: 0.9 }, { consulta: 3, trozo: 0, score: 0.8 }, { consulta: 4, trozo: 7, score: 0.7 }] },
  { documentId: 'r09', puesto: 2, mejorScore: 0.88, afin: true, alJuez: false, pasajes: [{ consulta: 2, trozo: 2, score: 0.88 }, { consulta: 3, trozo: 2, score: 0.8 }] },
  { documentId: 'nuevo', puesto: 3, mejorScore: 0.85, afin: false, alJuez: false, pasajes: [{ consulta: 1, trozo: 0, score: 0.85 }] },
  { documentId: 'borrado', puesto: 4, mejorScore: 0.84, afin: false, alJuez: false, pasajes: [{ consulta: 1, trozo: 0, score: 0.84 }] },
  { documentId: 'r09', puesto: 5, mejorScore: 0.8, afin: false, alJuez: false },
];
const rapido = { createdAt: '2026-12-20T17:42:00Z', huella: 'h', criba: { version: 2, consultas: 10, cola } };
const armar = (cambios: Partial<Parameters<typeof armarLaLectura>[0]> = {}) =>
  armarLaLectura({ analizado: 'NOR-11', doc: nor, rapido, docs, trozosDelAnalizado, trozosDe, ...cambios });

describe('armar la lectura de un rápido guardado', () => {
  it('el analizado por su código, con la guarda del dígito: NOR-11 no es NOR-110', () => {
    expect(elAnalizado(docs, 'NOR-11')).toEqual({ ok: true, doc: nor });
    expect(elAnalizado(docs, 'NOR-10').ok).toBe(false);
    expect(elAnalizado([...docs, { ...nor, id: 'dos' }], 'NOR-11').ok).toBe(false);
  });

  it('cada pareja legible va a su consulta, con el texto de los dos lados, por orden de consulta', () => {
    const a = armar();
    expect(a.ok).toBe(true);
    if (!a.ok) return;
    expect(a.consultas.map(c => `${c.consulta}:${c.pasajes.map(p => `${p.documentId}#${p.trozo}`).join(',')}`)).toEqual(['2:r09#2', '3:fin#0,r09#2', '9:fin#2']);
    expect(a.consultas[2].texto).toBe('Se conservan un MÍNIMO de cinco años.');
    expect(a.consultas[2].pasajes[0].texto).toBe('Las facturas se  guardan dos años.');
  });

  it('lo que no se puede armar no se lee, y se cuenta con su motivo', () => {
    const a = armar();
    if (!a.ok) throw new Error(a.error);
    expect(a.noLeibles.map(n => `${n.documentId}:${n.consulta}→${n.trozo}:${n.motivo}`)).toEqual([
      'fin:4→7:trozo_sin_fila', 'nuevo:1→0:candidato_subido_despues', 'borrado:1→0:candidato_ya_no_esta',
    ]);
    expect(a.noLeibles.every(n => n.estado === 'no_leible')).toBe(true);
  });

  it('la cola entera pasa, con su código y sin pasajes si la criba no se los guardó', () => {
    const a = armar();
    if (!a.ok) throw new Error(a.error);
    expect(a.cola.map(d => `${d.codigo}:${d.puesto}:${d.pasajes === null ? 'sin' : d.pasajes.length}`)).toEqual(['FIN-01:1:3', 'RRHH-09:2:2', 'OPE-99:3:1', 'null:4:1', 'RRHH-09:5:sin']);
  });

  it('el control de las frases: el trozo del candidato con su siembra y el del analizado con la que choca', () => {
    const a = armar();
    if (!a.ok) throw new Error(a.error);
    expect(a.controlDeLasFrases).toEqual([
      { codigo: 'FIN-01', consulta: 9, trozo: 2, candidatoConSuFrase: true, analizadoConLaQueChoca: true },
      { codigo: 'RRHH-09', consulta: 2, trozo: 2, candidatoConSuFrase: true, analizadoConLaQueChoca: true },
      { codigo: 'RRHH-10', consulta: 8, trozo: 2, candidatoConSuFrase: null, analizadoConLaQueChoca: false },
    ]);
    const b = armar({ trozosDe: new Map([...trozosDe, ['fin', [{ chunkIndex: 2, text: 'otra cosa' }]]]) });
    expect(b.ok && b.controlDeLasFrases[0].candidatoConSuFrase).toBe(false);
  });

  it('en las de «al menos una» (WEB-01 desde NOR-10) sólo se mira el candidato: su consulta no es la del choque', () => {
    const nor10 = { ...nor, id: 'n10', name: 'NOR-10_otra.md' };
    const web = { id: 'web', name: 'WEB-01_esterilizar.md', createdAt: '2026-12-20T16:00:00Z', contentHash: 'x' };
    const trozos = Array.from({ length: 40 }, (_, i) => ({ chunkIndex: i, text: i === 15 ? 'durante 18 minutos' : `t${i}` }));
    const a = armarLaLectura({
      analizado: 'NOR-10', doc: nor10, docs: [nor10, web], trozosDelAnalizado: trozos,
      trozosDe: new Map([['web', [{ chunkIndex: 1, text: 'A 121 grados durante quince minutos.' }]]]),
      rapido: { ...rapido, criba: { version: 2, consultas: 40, cola: [{ documentId: 'web', puesto: 1, mejorScore: 0.88, pasajes: [{ consulta: 15, trozo: 1, score: 0.88 }] }] } },
    });
    if (!a.ok) throw new Error(a.error);
    expect(a.controlDeLasFrases.find(c => c.codigo === 'WEB-01' && c.consulta === 15)).toEqual({ codigo: 'WEB-01', consulta: 15, trozo: 1, candidatoConSuFrase: true, analizadoConLaQueChoca: null });
    expect(a.controlDeLasFrases.find(c => c.codigo === 'OPE-16')).toEqual({ codigo: 'OPE-16', consulta: 36, trozo: 1, candidatoConSuFrase: null, analizadoConLaQueChoca: false });
  });

  it('se niega si la huella no es la del documento, si no hay criba v2 o si las consultas no son los trozos', () => {
    expect(armar({ rapido: { ...rapido, huella: 'otra' } }).ok).toBe(false);
    expect(armar({ rapido: { ...rapido, huella: null } }).ok).toBe(false);
    expect(armar({ rapido: { ...rapido, criba: { version: 1, consultas: 10, cola } } }).ok).toBe(false);
    expect(armar({ trozosDelAnalizado: trozosDelAnalizado.slice(0, 9) }).ok).toBe(false);
    expect(armar({ rapido: { ...rapido, criba: { version: 2, consultas: 10, cola: [{ puesto: 1 }] } } }).ok).toBe(false);
  });
});

describe('de las lecturas de los lotes al estado de cada pareja', () => {
  const lotes = repartirEnLotes([
    { consulta: 1, texto: 'a', pasajes: [{ documentId: 'x', trozo: 0, score: 0.9, texto: 'p' }, { documentId: 'y', trozo: 1, score: 0.8, texto: 'q' }] },
    { consulta: 2, texto: 'b', pasajes: [{ documentId: 'x', trozo: 0, score: 0.9, texto: 'p' }] },
  ], 1_000_000);
  const otro = repartirEnLotes([{ consulta: 5, texto: 'c', pasajes: [{ documentId: 'z', trozo: 3, score: 0.7, texto: 'r' }] }])[0];

  it('marcada, no marcada y sin respuesta; el lote fallido deja las suyas sin leer y se cuenta por motivo', () => {
    const e = estadosDeLosLotes([
      { lote: lotes[0], lectura: { ok: true, marcadas: [{ consulta: 1, documentId: 'y', trozo: 1 }], contestadas: [1], sinRespuesta: [2], invalidas: [{ consulta: 1, marca: null, motivo: 'marca_no_entera' }] } },
      { lote: otro, fallo: 'tope_por_llamada' },
    ]);
    expect(e.estados.map(x => `${x.consulta}:${x.documentId}:${x.estado}`)).toEqual(['1:x:no_marcada', '1:y:marcada', '2:x:sin_leer', '5:z:sin_leer']);
    expect(e).toMatchObject({ lotes: 2, lotesFallidos: { tope_por_llamada: 1 }, consultasSinRespuesta: 1, marcasInvalidas: { marca_no_entera: 1 } });
  });

  it('una respuesta ilegible es un lote fallido con su motivo', () => {
    const e = estadosDeLosLotes([{ lote: otro, lectura: { ok: false, motivo: 'no_es_json' } }]);
    expect(e.estados.map(x => x.estado)).toEqual(['sin_leer']);
    expect(e.lotesFallidos).toEqual({ no_es_json: 1 });
  });
});
