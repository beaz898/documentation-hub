import { readFileSync } from 'node:fs';
import type { SupabaseClient } from '@supabase/supabase-js';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { retirarVersionEnEspera } from './retirar-version-en-espera';

const pasos: string[] = [];
let fallanLosVectores = false;
vi.mock('@/lib/pinecone/vectors', () => ({
  buildVectorId: (d: string, g: number, i: number) => `${d}-g${g}-${i}`,
  deleteVectorsByIds: async (org: string, ids: string[]) => {
    if (fallanLosVectores) throw new Error('pinecone');
    pasos.push(`vectores ${org}: ${ids.join(' ')}`);
  },
}));

type Respuesta = { data: unknown; error: { code?: string; message: string } | null };
/** Una base de mentira que apunta cada consulta con sus condiciones y contesta lo que se le diga por tabla. */
function base(respuestas: Record<string, Respuesta>): SupabaseClient {
  return {
    from(tabla: string) {
      const q: string[] = [tabla];
      const fin = () => { pasos.push(q.join(' ')); return Promise.resolve(respuestas[tabla] ?? { data: null, error: null }); };
      const consulta = {
        delete: () => { q.push('BORRA'); return consulta; },
        select: (c: string) => { q.push(`[${c}]`); return consulta; },
        eq: (c: string, v: unknown) => { q.push(`${c}=${String(v)}`); return consulta; },
        maybeSingle: fin,
        then: (ok: (r: Respuesta) => unknown, mal: (e: unknown) => unknown) => fin().then(ok, mal),
      };
      return consulta;
    },
  } as unknown as SupabaseClient;
}

const PIDE = { orgId: 'o', documentId: 'd', huella: 'h' };
const FILA = { document_staged: { data: { generation: 5, chunk_count: 2 }, error: null } };
const activa = (g: number | null): Record<string, Respuesta> => ({ ...FILA, documents: { data: { active_generation: g }, error: null } });
const BORRA_LA_FILA = 'document_staged BORRA document_id=d org_id=o content_hash=h [generation, chunk_count]';
const LEE_LA_ACTIVA = 'documents [active_generation] id=d org_id=o';
const lineas: string[] = [];

beforeEach(() => {
  pasos.length = 0; lineas.length = 0; fallanLosVectores = false;
  for (const m of ['log', 'warn', 'error'] as const) vi.spyOn(console, m).mockImplementation((...a) => { lineas.push(a.join(' ')); });
});

describe('retirarVersionEnEspera', () => {
  it('la fila con su huella, luego los vectores y los trozos de SU generación', async () => {
    expect(await retirarVersionEnEspera(base(activa(4)), PIDE)).toBe('retirada');
    expect(pasos).toEqual([
      BORRA_LA_FILA, LEE_LA_ACTIVA, 'vectores o: d-g5-0 d-g5-1',
      'document_chunks BORRA document_id=d org_id=o generation=5',
    ]);
    expect(lineas).toEqual(['[DRIVE SYNC] codigo=VERSION_RETIRADA | org=o | doc=d | generacion=5']);
  });
  it('sin generación apuntada, la activa es la 1: se borran los restos', async () => {
    await retirarVersionEnEspera(base(activa(null)), PIDE);
    expect(pasos).toContain('vectores o: d-g5-0 d-g5-1');
  });
  it('ya no es la que se comparó: no se toca nada más', async () => {
    expect(await retirarVersionEnEspera(base({ document_staged: { data: null, error: null } }), PIDE)).toBe('ya_no_estaba');
    expect(pasos).toEqual([BORRA_LA_FILA]);
    expect(lineas.join()).toContain('codigo=RETIRADA_DE_OTRA_VERSION');
  });
  it('si la fila no se puede borrar, es un fallo y no se toca nada más', async () => {
    expect(await retirarVersionEnEspera(base({ document_staged: { data: null, error: { code: '57014', message: 'x' } } }), PIDE)).toBe('fallo');
    expect(pasos).toEqual([BORRA_LA_FILA]);
    expect(lineas.join()).toContain('codigo=RETIRADA_FALLIDA');
  });
  it.each([
    ['se estaba activando: su generación ya es la que sirve el chat', activa(5), 'se_estaba_activando'],
    ['no se puede leer la activa', { ...FILA, documents: { data: null, error: { message: 'x' } } }, 'sin_leer_la_activa'],
  ])('%s: NO se borran sus vectores', async (_n, respuestas, motivo) => {
    expect(await retirarVersionEnEspera(base(respuestas), PIDE)).toBe('retirada');
    expect(pasos).toEqual([BORRA_LA_FILA, LEE_LA_ACTIVA]);
    expect(lineas[0]).toContain(`codigo=RETIRADA_CON_RESTOS | org=o | doc=d | generacion=5 | motivo=${motivo}`);
  });
  it('si fallan los vectores, la versión ya está retirada y queda el código', async () => {
    fallanLosVectores = true;
    expect(await retirarVersionEnEspera(base(activa(4)), PIDE)).toBe('retirada');
    expect(lineas[0]).toContain('codigo=RETIRADA_CON_RESTOS | org=o | doc=d | generacion=5 | motivo=vectores');
  });
});

describe('el cableado de la sincronización (se lee el código)', () => {
  const ruta = readFileSync('app/api/drive/sync/route.ts', 'utf8').replace(/\r\n/g, '\n');
  it('retira ANTES de guardar la fecha, y si no se retira no la guarda: el siguiente sync lo vuelve a mirar', () => {
    const rama = ruta.slice(ruta.indexOf("if (version?.especie === 'sin_cambios') {"), ruta.indexOf('const chunks = chunkSegments('));
    const retira = rama.indexOf(`if (version.retira && stagedRow) {
            const retirada = await retirarVersionEnEspera(supabase, { orgId, documentId, huella: stagedRow.content_hash });
            if (retirada !== 'retirada') {
              failedCount++;
              continue;
            }
          }`);
    expect(retira).toBeGreaterThan(-1);
    expect(retira).toBeLessThan(rama.indexOf('.update({ source_modified_at: file.modifiedTime })'));
    expect(ruta.split('retirarVersionEnEspera(').length - 1).toBe(1);
  });
});
