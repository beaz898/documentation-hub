import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { conVersionEnEspera, idsConVersionEnEspera } from './versiones-en-espera';

const registro = () => vi.spyOn(console, 'error').mockImplementation(() => {});
afterEach(() => vi.restoreAllMocks());

describe('los documentos con una versión nueva en espera', () => {
  it('marca los que la tienen y dice que no de los demás', async () => {
    const ids = await idsConVersionEnEspera('org', Promise.resolve({ data: [{ document_id: 'b' }], error: null }));
    expect(conVersionEnEspera([{ id: 'a', name: 'A' }, { id: 'b', name: 'B' }], ids)).toEqual([
      { id: 'a', name: 'A', version_en_espera: false },
      { id: 'b', name: 'B', version_en_espera: true },
    ]);
  });
  it('sin ninguna en espera, todos dicen que no, y no se registra nada', async () => {
    const r = registro();
    const ids = await idsConVersionEnEspera('org', Promise.resolve({ data: [], error: null }));
    expect(conVersionEnEspera([{ id: 'a' }], ids)).toEqual([{ id: 'a', version_en_espera: false }]);
    expect(r).not.toHaveBeenCalled();
  });
  it.each([
    ['la base da un error', () => Promise.resolve({ data: null, error: { message: 'caida' } }), 'caida'],
    ['un error con la lista vacía', () => Promise.resolve({ data: [], error: { message: 'a medias' } }), 'a medias'],
    ['la lectura lanza', () => Promise.reject(new Error('red')), 'red'],
    ['no llegan datos', () => Promise.resolve({ data: null, error: null }), 'sin_datos'],
  ])('%s: los documentos salen igual, sin el campo, y queda el código', async (_n, lectura, motivo) => {
    const r = registro();
    const ids = await idsConVersionEnEspera('org', lectura());
    expect(ids).toBeNull();
    const salida = conVersionEnEspera([{ id: 'a' }], ids);
    expect(salida).toEqual([{ id: 'a' }]);
    expect('version_en_espera' in salida[0]).toBe(false);
    expect(r).toHaveBeenCalledWith('[documents] codigo=VERSIONES_EN_ESPERA_SIN_LEER | org=org', motivo);
  });
  it('la ruta lee sólo las de su organización y sirve la lista marcada (se lee el código)', () => {
    const ruta = readFileSync('app/api/documents/route.ts', 'utf8').replace(/\r\n/g, '\n');
    expect(ruta).toContain("supabase.from('document_staged').select('document_id').eq('org_id', orgId)");
    expect(ruta).toContain('documents: conVersionEnEspera(documents || [], enEspera)');
  });
});
