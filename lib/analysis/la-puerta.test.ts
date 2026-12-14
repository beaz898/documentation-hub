import { describe, expect, it } from 'vitest';
import { gruposDeLaPuerta, MINIMO_DE_LA_PUERTA, pasanLaPuerta, type LadosDeLaTarjeta } from './la-puerta';
import { prepararTexto, ubicarCita } from './ubicar-cita';

/**
 * LA PUERTA EN EL PRODUCTO (fase 2, 14/12/2026). El caso decisivo del mínimo en cada lado (20 compartidos abren, 19 no),
 * los dos lados a la vez, la cita sin ubicar, y el encadenado. Los grupos reales los vigila `casos-de-la-puerta.test.ts`
 * sobre los textos de corpus-pruebas/, con esta misma regla.
 */
const DOC = 'uno dos tres cuatro cinco seis siete ocho nueve diez once doce trece catorce quince dieciseis';
const texto = prepararTexto(DOC);
const lado = (cita: string) => { const u = ubicarCita(texto, cita); return u.estado === 'ubicada' ? { apariciones: u.apariciones, cita } : null; };
/** Una tarjeta con la misma cita, recortada por posición, en los dos lados (el mismo texto hace de analizado y de candidato). */
const tarjeta = (desde: number, hasta: number, otroLado?: [number, number]): LadosDeLaTarjeta => ({
  analizado: lado(DOC.slice(desde, hasta)),
  candidato: lado(DOC.slice(...(otroLado ?? [desde, hasta]))),
});

describe('la puerta', () => {
  it('el mínimo es el de siempre, 20', () => { expect(MINIMO_DE_LA_PUERTA).toBe(20); });

  it('el caso decisivo, en cada lado: 20 compartidos abren, 19 no', () => {
    const q = tarjeta(0, 36);
    expect(pasanLaPuerta(q, tarjeta(36 - 20, 60))).toBe(true);
    expect(pasanLaPuerta(q, tarjeta(36 - 19, 60))).toBe(false);
    // 20 en el analizado y 19 en el candidato: no; y al revés, tampoco
    expect(pasanLaPuerta(q, tarjeta(36 - 20, 60, [36 - 19, 60]))).toBe(false);
    expect(pasanLaPuerta(q, tarjeta(36 - 19, 60, [36 - 20, 60]))).toBe(false);
  });

  it('una cita sin ubicar no pasa con nadie', () => {
    const fuera: LadosDeLaTarjeta = { analizado: lado(DOC.slice(0, 36)), candidato: null };
    expect(pasanLaPuerta(fuera, tarjeta(0, 36))).toBe(false);
    expect(pasanLaPuerta(tarjeta(0, 36), fuera)).toBe(false);
  });

  it('se encadena, y los grupos salen en el orden de su primera tarjeta', () => {
    // 0 y 2 comparten 20; 2 y 1, también; 0 y 1 no se tocan; 3 comparte 10 con 1: no entra
    const ts = [tarjeta(0, 30), tarjeta(40, 80), tarjeta(10, 60), tarjeta(70, 95)];
    expect(pasanLaPuerta(ts[0], ts[1])).toBe(false);
    expect(gruposDeLaPuerta(ts)).toEqual([[0, 1, 2], [3]]);
    expect(gruposDeLaPuerta([tarjeta(70, 95), tarjeta(0, 30), tarjeta(5, 40)])).toEqual([[0], [1, 2]]);
  });
});
