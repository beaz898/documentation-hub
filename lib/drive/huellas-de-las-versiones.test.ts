import type { SupabaseClient } from '@supabase/supabase-js';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { generateContentHash } from '@/lib/analysis/hash-check';
import { huellaDeLaVersion, leerHuellas } from './huellas-de-las-versiones';
import { decidirVersion } from './version-nueva';

/** Arquitecto, 29/12/2026, 17:24, punto 2: «versión nueva» distingue las mayúsculas, y `content_hash` se queda como está. */
describe('huellaDeLaVersion', () => {
  const T = 'La lámpara es de 5 mW.\n\nSe apaga sola.';
  it('de «5 mW» a «5 MW» el texto cambia; para `content_hash`, no', () => {
    const otro = T.replace('mW', 'MW');
    expect(huellaDeLaVersion(otro)).not.toBe(huellaDeLaVersion(T));
    expect(generateContentHash(otro)).toBe(generateContentHash(T));
  });
  it('los espacios y los saltos de más siguen sin contar', () => {
    for (const forma of [`  ${T}\r\n`, T.replace(/ /g, '   '), T.replace('\n\n', '\n\n\n\n'), T.replace(/\n/g, '\r\n'), T.replace(' es', '\tes')]) {
      expect(huellaDeLaVersion(forma)).toBe(huellaDeLaVersion(T));
    }
  });
  it('`content_hash` no se ha movido: el mismo valor que antes de este cambio', () => {
    expect(generateContentHash('  Hola\tMUNDO \r\n\r\n\r\n\r\nFin  ')).toBe(generateContentHash('hola mundo\n\nfin'));
    expect(generateContentHash('hola mundo\n\nfin')).toBe('29296de16606172bd87b8ea02b3038b678e440c9698d2de1f6ef3727afcaf7c3');
  });
});

type Respuesta = { data: Record<string, unknown> | null; error: { message: string } | null };
const consultas: string[] = [];
function base(r: { documents: Respuesta; document_staged: Respuesta }): SupabaseClient {
  return {
    from(tabla: 'documents' | 'document_staged') {
      const q = [tabla as string];
      const c = {
        select: (s: string) => { q.push(`[${s}]`); return c; },
        eq: (k: string, v: string) => { q.push(`${k}=${v}`); return c; },
        maybeSingle: () => { consultas.push(q.join(' ')); return Promise.resolve(r[tabla]); },
      };
      return c;
    },
  } as unknown as SupabaseClient;
}
const bien = (data: Record<string, unknown> | null): Respuesta => ({ data, error: null });
const PIDE = { orgId: 'o', documentId: 'd' };
const lineas: string[] = [];
beforeEach(() => {
  consultas.length = 0; lineas.length = 0;
  vi.spyOn(console, 'error').mockImplementation((...a) => { lineas.push(a.join(' ')); });
});

describe('leerHuellas', () => {
  it('las tres, del texto de la activa y de la que espera, y la guardada de lo descartado; en su organización', async () => {
    const r = await leerHuellas(base({ documents: bien({ full_text: '5 mW', discarded_content_hash: 'x' }), document_staged: bien({ full_text: '5 MW' }) }), PIDE);
    expect(r).toEqual({ activa: huellaDeLaVersion('5 mW'), descartada: 'x', enEspera: huellaDeLaVersion('5 MW') });
    expect(consultas).toEqual([
      'documents [full_text, discarded_content_hash] id=d org_id=o', 'document_staged [full_text] document_id=d org_id=o',
    ]);
  });
  it('sin versión en espera, y con un documento sin texto guardado: no tienen huella, y lo que venga es nuevo', async () => {
    const r = await leerHuellas(base({ documents: bien({ full_text: null, discarded_content_hash: null }), document_staged: bien(null) }), PIDE);
    expect(r).toEqual({ activa: null, descartada: null, enEspera: null });
    expect(decidirVersion(huellaDeLaVersion(''), r!)).toEqual({ especie: 'nueva' });
  });
  it.each([
    ['falla la del documento', { documents: { data: null, error: { message: 'x' } }, document_staged: bien(null) }],
    ['el documento ya no está', { documents: bien(null), document_staged: bien(null) }],
    ['falla la de la versión en espera', { documents: bien({ full_text: 'a', discarded_content_hash: null }), document_staged: { data: null, error: { message: 'x' } } }],
  ])('%s: no se decide nada, y queda el código', async (_n, r) => {
    expect(await leerHuellas(base(r), PIDE)).toBeNull();
    expect(lineas).toEqual(['[DRIVE SYNC] codigo=HUELLAS_SIN_LEER | org=o | doc=d']);
  });
});

describe('con una versión en espera que sólo cambia en las mayúsculas', () => {
  const [mW, MW, otra] = ['5 mW', '5 MW', '6 mW'].map(huellaDeLaVersion);
  it('Drive trae «5 MW» con «5 mW» activa: es nueva; y si vuelve a «5 mW», la que esperaba se retira', () => {
    expect(decidirVersion(MW, { activa: mW, descartada: null, enEspera: null })).toEqual({ especie: 'nueva' });
    expect(decidirVersion(mW, { activa: mW, descartada: null, enEspera: MW })).toEqual({ especie: 'sin_cambios', igualA: 'activa', retira: true });
  });
  it('descartada «5 MW», no renace, y «6 mW» sí entra', () => {
    expect(decidirVersion(MW, { activa: mW, descartada: MW, enEspera: null })).toEqual({ especie: 'sin_cambios', igualA: 'descartada', retira: false });
    expect(decidirVersion(otra, { activa: mW, descartada: MW, enEspera: null })).toEqual({ especie: 'nueva' });
  });
});
