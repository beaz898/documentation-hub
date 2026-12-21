import { describe, it, expect } from 'vitest';
import { resumenDeLasAfirmaciones, type PeticionHecha } from './pasadas';
import { sembradosDe, type CuentaDeUnChoque, type MotivoDelChoque } from './contar';
import type { CodigoDelAnalizado } from '../exigencias';

const detalle = (analizado: CodigoDelAnalizado, motivos: Partial<Record<string, MotivoDelChoque>> = {}): CuentaDeUnChoque[] =>
  sembradosDe(analizado).map(codigo => {
    const motivo = motivos[codigo] ?? 'cumple';
    return {
      codigo, cumple: motivo === 'cumple', motivo, trozos: { analizado: [], candidato: [] },
      extraidas: { analizado: { delTrozo: 1, conElDato: 1 }, candidato: { delTrozo: 1, conElDato: 1 } },
      textos: { analizado: [], candidato: [] }, parejasDelChoque: 1, puesto: motivo === 'cumple' ? 2 : null, score: null,
      puestoReal: motivo === 'cumple' ? 2 : 8, scoreReal: null, entraConDiez: true,
    };
  });
const peticion = (pasada: number, analizado: CodigoDelAnalizado, motivos: Partial<Record<string, MotivoDelChoque>> = {}, estadoHttp = 200): PeticionHecha => {
  const d = detalle(analizado, motivos);
  return { pasada, analizado, salida: { estadoHttp, choques: { cumplen: '', todos: d.every(c => c.cumple), detalle: d }, marcadas: [], coste: { dolares: 0.05 } } };
};
const todas = (cambio?: (p: PeticionHecha[]) => void) => {
  const ps = [1, 2, 3].flatMap(n => [peticion(n, 'NOR-11'), peticion(n, 'NOR-10')]);
  cambio?.(ps);
  return ps;
};

describe('el resumen de las tres pasadas de las afirmaciones', () => {
  it('cumple con los seis choques cumplidos en las tres pasadas', () => {
    const r = resumenDeLasAfirmaciones(todas(), 3);
    expect(r.criterio.cumple).toBe(true);
    expect(r.criterio.peticiones).toBe('6 bien de 6');
    expect(r.criterio.porChoque).toHaveLength(6);
    expect(r.criterio.porChoque.find(c => c.codigo === 'WEB-01')).toMatchObject({ analizado: 'NOR-10', pasadas: ['cumple', 'cumple', 'cumple'], puestos: [2, 2, 2], cumpleEnLasTres: true });
  });
  it('un choque que falla en una pasada tumba el criterio, y dice en cuál y por qué', () => {
    const r = resumenDeLasAfirmaciones(todas(ps => { ps[3] = peticion(2, 'NOR-10', { 'TIC-01': 'no_recuperada' }); }), 3);
    expect(r.criterio.cumple).toBe(false);
    expect(r.criterio.porChoque.find(c => c.codigo === 'TIC-01')).toMatchObject({
      pasadas: ['cumple', 'no_recuperada', 'cumple'], puestos: [2, null, 2], puestosReales: [2, 8, 2], cumpleEnLasTres: false,
    });
  });
  it('una petición fallida tumba el criterio y sus choques salen como petición fallida', () => {
    const r = resumenDeLasAfirmaciones(todas(ps => { ps[4] = { pasada: 3, analizado: 'NOR-11', salida: { estadoHttp: 502, error: 'x' } }; }), 3);
    expect(r.criterio.cumple).toBe(false);
    expect(r.criterio.peticiones).toBe('5 bien de 6');
    expect(r.criterio.porChoque.find(c => c.codigo === 'FIN-01')?.pasadas).toEqual(['cumple', 'cumple', 'peticion_fallida']);
  });
  it('un 200 sin choques tampoco vale, y se cuenta como petición mal; faltar una petición, tampoco', () => {
    const sinChoques = resumenDeLasAfirmaciones(todas(ps => { ps[0] = { pasada: 1, analizado: 'NOR-11', salida: { estadoHttp: 200 } }; }), 3);
    expect(sinChoques.criterio.cumple).toBe(false);
    expect(sinChoques.criterio.peticiones).toBe('5 bien de 6');
    const falta = resumenDeLasAfirmaciones(todas(ps => { ps.pop(); }), 3);
    expect(falta.criterio.cumple).toBe(false);
    expect(falta.criterio.porChoque.find(c => c.codigo === 'OPE-16')?.pasadas).toEqual(['cumple', 'cumple', 'peticion_fallida']);
  });
  it('si un analizado no trae ningún choque en ninguna pasada, no cumple aunque las peticiones vayan bien', () => {
    const r = resumenDeLasAfirmaciones(todas(ps => {
      for (const p of ps) if (p.analizado === 'NOR-10' && p.salida.choques) p.salida.choques = { ...p.salida.choques, detalle: [] };
    }), 3);
    expect(r.criterio.peticiones).toBe('6 bien de 6');
    expect(r.criterio.porChoque).toHaveLength(3);
    expect(r.criterio.cumple).toBe(false);
  });
  it('las parejas marcadas, con texto, sólo de la primera pasada', () => {
    const r = resumenDeLasAfirmaciones(todas(), 3);
    expect(r.porPasada.filter(p => 'marcadas' in p).map(p => p.pasada)).toEqual([1, 1]);
  });
});
