import type { SupabaseClient } from '@supabase/supabase-js';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { deleteDocumentChunksForGeneration } from './persist-chunks';

/** Una base que apunta lo que se le pide y contesta con `error`. */
function base(error: { message: string } | null) {
  const pasos: string[] = [];
  const q = {
    delete: () => { pasos.push('BORRA'); return q; },
    eq: (c: string, v: unknown) => { pasos.push(`${c}=${String(v)}`); return q; },
    then: (r: (x: unknown) => unknown) => Promise.resolve({ error }).then(r),
  };
  return { pasos, supabase: { from: (t: string) => { pasos.push(t); return q; } } as unknown as SupabaseClient };
}
const PIDE = { orgId: 'o', documentId: 'd', generation: 5 };

afterEach(() => { vi.restoreAllMocks(); });

describe('deleteDocumentChunksForGeneration dice si ha borrado (30/12/2026)', () => {
  it('borra los de esa generación y organización, y devuelve que sí', async () => {
    const b = base(null);
    expect(await deleteDocumentChunksForGeneration(b.supabase, PIDE)).toBe(true);
    expect(b.pasos).toEqual(['document_chunks', 'BORRA', 'document_id=d', 'org_id=o', 'generation=5']);
  });
  it('si la base falla, no lanza: lo registra y devuelve que no', async () => {
    const registro = vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(await deleteDocumentChunksForGeneration(base({ message: 'x' }).supabase, PIDE)).toBe(false);
    expect(registro).toHaveBeenCalledTimes(1);
  });
});
