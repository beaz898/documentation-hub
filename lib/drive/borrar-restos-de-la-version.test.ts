import { readFileSync } from 'node:fs';
import type { SupabaseClient } from '@supabase/supabase-js';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { borrarRestosDeLaVersion } from './borrar-restos-de-la-version';

const pasos: string[] = [];
let fallanLosVectores = false;
let fallanLosTrozos = false;
vi.mock('@/lib/pinecone/vectors', () => ({
  buildVectorId: (d: string, g: number, i: number) => `${d}-g${g}-${i}`,
  deleteVectorsByIds: async (org: string, ids: string[]) => {
    if (fallanLosVectores) throw new Error('pinecone');
    pasos.push(`vectores ${org}: ${ids.join(' ')}`);
  },
}));
vi.mock('@/lib/persist-chunks', () => ({
  deleteDocumentChunksForGeneration: async (_s: unknown, p: { orgId: string; documentId: string; generation: number }) => {
    pasos.push(`trozos ${p.orgId} ${p.documentId} g${p.generation}`);
    return !fallanLosTrozos;
  },
}));

const condiciones: string[] = [];
function base(data: unknown, error: unknown = null): SupabaseClient {
  const consulta = {
    select: () => consulta,
    eq: (c: string, v: unknown) => { condiciones.push(`${c}=${String(v)}`); return consulta; },
    maybeSingle: async () => ({ data, error }),
  };
  return { from: () => consulta } as unknown as SupabaseClient;
}
const PIDE = { orgId: 'o', documentId: 'd', generation: 5, trozos: 2 };
const TODO = ['vectores o: d-g5-0 d-g5-1', 'trozos o d g5'];

beforeEach(() => { pasos.length = 0; condiciones.length = 0; fallanLosVectores = false; fallanLosTrozos = false; });

describe('borrarRestosDeLaVersion', () => {
  it('la activa es anterior: sus vectores y sus trozos, los de SU generación', async () => {
    expect(await borrarRestosDeLaVersion(base({ active_generation: 4 }), PIDE)).toBe('borrados');
    expect(pasos).toEqual(TODO);
    expect(condiciones).toEqual(['id=d', 'org_id=o']);
  });
  it('sin generación apuntada, la activa es la 1', async () => {
    expect(await borrarRestosDeLaVersion(base({ active_generation: null }), PIDE)).toBe('borrados');
    expect(pasos).toEqual(TODO);
  });
  it.each([
    ['ya es la activa', { active_generation: 5 }, null, 'se_estaba_activando'],
    ['no se puede leer la activa', { active_generation: 4 }, { message: 'x' }, 'sin_leer_la_activa'],
    ['el documento no está', null, null, 'sin_leer_la_activa'],
  ])('%s: no se borra NADA', async (_n, data, error, motivo) => {
    expect(await borrarRestosDeLaVersion(base(data, error), PIDE)).toBe(motivo);
    expect(pasos).toEqual([]);
  });
  it('si fallan los vectores, lo dice, y los trozos se borran igual', async () => {
    fallanLosVectores = true;
    expect(await borrarRestosDeLaVersion(base({ active_generation: 4 }), PIDE)).toBe('vectores');
    expect(pasos).toEqual(['trozos o d g5']);
  });
  it('si fallan los trozos, lo dice; y si fallan los dos, también', async () => {
    fallanLosTrozos = true;
    expect(await borrarRestosDeLaVersion(base({ active_generation: 4 }), PIDE)).toBe('trozos');
    fallanLosVectores = true;
    expect(await borrarRestosDeLaVersion(base({ active_generation: 4 }), PIDE)).toBe('vectores_y_trozos');
  });
  it('la usan los dos, y ninguno borra por su cuenta (se lee el código)', () => {
    for (const f of ['app/api/documents/[id]/discard-staged/route.ts', 'lib/drive/retirar-version-en-espera.ts']) {
      const codigo = readFileSync(f, 'utf8');
      expect(codigo).toContain('await borrarRestosDeLaVersion(supabase, {');
      expect(codigo).not.toMatch(/deleteVectorsByIds|deleteDocumentChunksForGeneration/);
    }
  });
});
