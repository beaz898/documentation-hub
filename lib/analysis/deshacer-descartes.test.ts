import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { MAX_HUELLAS_A_DESHACER, huellasADeshacer, huellasQueBorrar } from './deshacer-descartes';

/**
 * DESHACER UN DESCARTE BORRA TODOS LOS QUE LO RECONOCEN (director, 07/12/2026). Lo que acepta la ruta de lo que manda
 * el cliente, y el cableado (se lee el código: las rutas y Supabase no se ejecutan en vitest).
 */
const h = (c: string) => c.repeat(64);

describe('huellasADeshacer — lo que se acepta del cliente', () => {
  it('ausente: ninguna, y se deshace como hoy', () => {
    expect(huellasADeshacer(undefined)).toEqual({ ok: true, huellas: [] });
    expect(huellasADeshacer(null)).toEqual({ ok: true, huellas: [] });
  });

  it('huellas con formato, sin repetir', () => {
    expect(huellasADeshacer([h('a'), h('b'), h('a')])).toEqual({ ok: true, huellas: [h('a'), h('b')] });
  });

  it('el tope: 20 entran, 21 no', () => {
    const de = (n: number) => Array.from({ length: n }, (_, i) => i.toString(16).padStart(64, '0'));
    expect(MAX_HUELLAS_A_DESHACER).toBe(20);
    expect(huellasADeshacer(de(20)).ok).toBe(true);
    expect(huellasADeshacer(de(21)).ok).toBe(false);
  });

  it('se rechaza entera si algo no tiene formato: no es lista, 63 o 65 caracteres, mayúsculas, no hex, no texto', () => {
    for (const mala of [h('a'), { 0: h('a') }, ['a'.repeat(63)], ['a'.repeat(65)], [h('A')], [h('g')], [42], [h('a'), 'x']]) {
      expect(huellasADeshacer(mala).ok, JSON.stringify(mala)).toBe(false);
    }
  });
});

describe('huellasQueBorrar', () => {
  it('la de siempre primero y las del hallazgo, sin repetir', () => {
    expect(huellasQueBorrar(h('a'), [h('b'), h('a'), h('c')])).toEqual([h('a'), h('b'), h('c')]);
    expect(huellasQueBorrar(h('a'), [])).toEqual([h('a')]);
  });
});

describe('el cableado (se lee el código)', () => {
  const lib = readFileSync('lib/analysis/deshacer-descartes.ts', 'utf8');
  const ruta = readFileSync('app/api/findings/dismiss/route.ts', 'utf8');

  it('borra sólo en la organización del usuario, por esas huellas, y del error registra el código', () => {
    expect(lib).toContain(".eq('org_id', params.orgId)");
    expect(lib).toContain(".in('fingerprint', params.huellas)");
    expect(lib).not.toMatch(/error\.message/);
  });

  it('la ruta: valida antes de borrar, 400 si no vale, y borra la de siempre más las del hallazgo', () => {
    const rama = ruta.slice(ruta.indexOf('if (dismissed === false) {'), ruta.indexOf("return NextResponse.json({ success: true, dismissed: false });"));
    expect(rama).toContain('const pedidas = huellasADeshacer(body.descartesQueLoReconocen);');
    expect(rama).toContain('if (!pedidas.ok) return NextResponse.json({ error: pedidas.error }, { status: 400 });');
    expect(rama).toContain('const huellas = huellasQueBorrar(huella, pedidas.huellas);');
    expect(rama).toContain('await borrarDescartes(supabase, { orgId: org.orgId, huellas });');
    expect(rama.indexOf('huellasADeshacer(')).toBeLessThan(rama.indexOf('borrarDescartes('));
  });

  it('la línea de registro de deshacer sólo interpola cuentas y el código', () => {
    const i = ruta.indexOf('[findings/dismiss] deshacer');
    const linea = ruta.slice(i, ruta.indexOf('\n', i));
    expect([...linea.matchAll(/\$\{([^}]*)\}/g)].map(m => m[1])).toEqual(['huellas.length', 'res.ok ? res.borrados : `error ${res.codigo']);
  });

  it('el borrado viejo, de una sola huella, ya no existe: una sola forma de deshacer', () => {
    expect(readFileSync('lib/analysis/descartes.ts', 'utf8')).not.toMatch(/export async function borrarDescarte\b/);
    expect(ruta).not.toMatch(/borrarDescarte\(/);
  });
});
