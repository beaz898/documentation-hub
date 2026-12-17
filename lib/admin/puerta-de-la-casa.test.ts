import { describe, it, expect } from 'vitest';
import { decidirEntrada, idsDeLaCasa, lineaDeFuera, VARIABLE_DE_LA_CASA } from './puerta-de-la-casa';
import type { ResolucionDeOrg } from '@/lib/org';

/**
 * LA PUERTA DE LA CASA, POR SU DECISIÓN PURA. Cada motivo de quedarse fuera tiene su caso, y el único que entra es un
 * admin de una organización que está en la lista. La suite no simula Supabase (`vitest.config.mts`): el cableado de
 * `entrarComoCasa` con la sesión y `resolverOrg` lo vigila el test de arquitectura.
 */

const CASA = 'a9625e93-0000-4000-8000-000000000001';
const CLIENTE = 'bbbbbbbb-0000-4000-8000-000000000002';

const org = (orgId: string, role: 'admin' | 'member'): ResolucionDeOrg => ({
  resuelta: true,
  org: { orgId, role, nativeRole: role, isOwner: role === 'admin', elevationActive: false },
});

describe('idsDeLaCasa', () => {
  it('separa por comas, recorta y quita huecos', () => {
    expect([...idsDeLaCasa(` ${CASA} , ,${CLIENTE},`)]).toEqual([CASA, CLIENTE]);
  });
  it('sin variable o vacía, la lista está vacía', () => {
    expect(idsDeLaCasa(undefined).size).toBe(0);
    expect(idsDeLaCasa('').size).toBe(0);
    expect(idsDeLaCasa(' , ').size).toBe(0);
  });
});

describe('decidirEntrada', () => {
  it('CONTROL POSITIVO: un admin de la casa entra', () => {
    const d = decidirEntrada(true, org(CASA, 'admin'), CASA);
    expect(d.ok).toBe(true);
    if (d.ok) expect(d.org.orgId).toBe(CASA);
  });
  it('entra también si la casa es una de varias', () => {
    expect(decidirEntrada(true, org(CASA, 'admin'), `${CLIENTE},${CASA}`).ok).toBe(true);
  });
  it('sin sesión, fuera', () => {
    expect(decidirEntrada(false, null, CASA)).toEqual({ ok: false, motivo: 'sin_sesion' });
  });
  it('sin pertenencia, fuera', () => {
    const r: ResolucionDeOrg = { resuelta: false, motivo: 'sin_organizacion', detalle: 'x' };
    expect(decidirEntrada(true, r, CASA)).toEqual({ ok: false, motivo: 'sin_organizacion' });
  });
  it('si la base no contesta, fuera, con su propio código', () => {
    const r: ResolucionDeOrg = { resuelta: false, motivo: 'indisponible', detalle: 'x' };
    expect(decidirEntrada(true, r, CASA)).toEqual({ ok: false, motivo: 'org_indisponible' });
  });
  it('un miembro de la casa que no es admin, fuera', () => {
    expect(decidirEntrada(true, org(CASA, 'member'), CASA)).toEqual({ ok: false, motivo: 'no_admin' });
  });
  it('el admin de un cliente, fuera: es el caso por el que existe la puerta', () => {
    expect(decidirEntrada(true, org(CLIENTE, 'admin'), CASA)).toEqual({ ok: false, motivo: 'fuera_de_la_casa' });
  });
  it('sin la variable o vacía, no entra nadie, tampoco la casa', () => {
    expect(decidirEntrada(true, org(CASA, 'admin'), undefined)).toEqual({ ok: false, motivo: 'sin_variable' });
    expect(decidirEntrada(true, org(CASA, 'admin'), '')).toEqual({ ok: false, motivo: 'sin_variable' });
  });
  it('un id parecido no basta: tiene que ser igual', () => {
    expect(decidirEntrada(true, org(CASA, 'admin'), CASA.slice(0, -1)).ok).toBe(false);
    expect(decidirEntrada(true, org(CASA.slice(0, -1), 'admin'), CASA).ok).toBe(false);
  });
});

describe('el registro y el nombre de la variable', () => {
  it('la línea lleva sólo el código y la ruta', () => {
    expect(lineaDeFuera('fuera_de_la_casa', '/api/admin/config')).toBe('[admin-casa] 404 fuera_de_la_casa /api/admin/config');
  });
  it('la variable se llama ADMIN_HOUSE_ORG_IDS', () => {
    expect(VARIABLE_DE_LA_CASA).toBe('ADMIN_HOUSE_ORG_IDS');
  });
});
