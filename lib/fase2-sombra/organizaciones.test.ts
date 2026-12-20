import { describe, it, expect } from 'vitest';
import { ORGANIZACIONES_QUE_SE_LEEN, CADUCA_EL, estaCaducada, organizacionQueSeLee } from './organizaciones';

describe('la lista cerrada de organizaciones que se leen', () => {
  it('son dos, la casa y el ensayo, por id (director, 20/12/2026, 20:10)', () => {
    expect(ORGANIZACIONES_QUE_SE_LEEN).toEqual({
      casa: '68bf28c3-8352-4052-8eb4-3a7e31b74b53',
      ensayo: '1e29fc25-21fb-42d7-82a4-605374fa4003',
    });
  });

  it('caduca el 31/01/2027: ese día entero vale, en hora de Madrid; desde el 01/02 no', () => {
    expect(CADUCA_EL).toBe('2027-01-31');
    expect(estaCaducada(new Date('2027-01-31T22:59:59.999Z'))).toBe(false);
    expect(estaCaducada(new Date('2027-01-31T23:00:00Z'))).toBe(true);
    expect(estaCaducada(new Date('2026-12-20T20:00:00Z'))).toBe(false);
  });

  it('se elige por nombre, nunca por un id que llegue de fuera', () => {
    const hoy = new Date('2026-12-21T10:00:00Z');
    expect(organizacionQueSeLee('ensayo', hoy)).toEqual({ ok: true, nombre: 'ensayo', orgId: '1e29fc25-21fb-42d7-82a4-605374fa4003' });
    expect(organizacionQueSeLee('casa', hoy)).toEqual({ ok: true, nombre: 'casa', orgId: '68bf28c3-8352-4052-8eb4-3a7e31b74b53' });
    for (const p of [null, '', 'otra', '1e29fc25-21fb-42d7-82a4-605374fa4003', 'ENSAYO', 'toString']) {
      expect(organizacionQueSeLee(p, hoy), String(p)).toEqual({ ok: false, motivo: 'fuera_de_la_lista' });
    }
  });

  it('caducada, ni siquiera la de la lista', () => {
    expect(organizacionQueSeLee('ensayo', new Date('2027-02-01T00:00:00Z'))).toEqual({ ok: false, motivo: 'caducada' });
  });
});
