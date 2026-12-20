import { describe, it, expect } from 'vitest';
import { repartirEnLotes, TOKENS_DEL_ENUNCIADO, type ConsultaParaLeer } from './lotes';

const texto = (n: number) => 'x'.repeat(n);
const consulta = (c: number, pasajes: [string, number, number][], largo = 300): ConsultaParaLeer => ({
  consulta: c, texto: texto(largo), pasajes: pasajes.map(([documentId, trozo, largoP]) => ({ documentId, trozo, score: 0.8, texto: texto(largoP) })),
});

describe('el reparto en lotes', () => {
  it('cada pareja (consulta, documento, trozo) sale exactamente una vez, y en orden de consulta', () => {
    const cs = [consulta(0, [['a', 1, 3000], ['b', 2, 3000]]), consulta(1, [['a', 1, 3000]]), consulta(2, [['c', 0, 9000]]), consulta(3, [['d', 4, 300]])];
    const lotes = repartirEnLotes(cs);
    const salen = lotes.flatMap(l => l.consultas.flatMap(c => c.pasajes.map(p => `${c.consulta}:${p.documentId}:${p.trozo}`)));
    expect(salen).toEqual(['0:a:1', '0:b:2', '1:a:1', '2:c:0', '3:d:4']);
  });

  it('un pasaje repetido en el mismo lote se escribe una vez y lleva el mismo número', () => {
    const [lote] = repartirEnLotes([consulta(0, [['a', 1, 300], ['b', 2, 300]]), consulta(1, [['a', 1, 300]])]);
    expect(lote.pasajes.map(p => p.numero)).toEqual([1, 2]);
    expect(lote.consultas[1].pasajes[0].numero).toBe(1);
  });

  it('el repetido sólo cuesta su rótulo: cabe un lote que con el texto repetido no cabría', () => {
    // 300/3 + 15 = 115 por consulta, 3000/3 + 15 = 1015 por pasaje nuevo, 15 por repetido.
    const cs = [consulta(0, [['a', 1, 3000]]), consulta(1, [['a', 1, 3000]])];
    const sin = TOKENS_DEL_ENUNCIADO + 115 + 1015 + 115 + 15;
    expect(repartirEnLotes(cs, sin)).toHaveLength(1);
    expect(repartirEnLotes(cs, sin - 1)).toHaveLength(2);
  });

  it('en un lote nuevo el pasaje vuelve a escribirse, con su número de ese lote', () => {
    const lotes = repartirEnLotes([consulta(0, [['a', 1, 3000]]), consulta(1, [['b', 0, 3000], ['a', 1, 3000]])], 2000);
    expect(lotes).toHaveLength(2);
    expect(lotes[1].pasajes.map(p => `${p.numero}:${p.documentId}`)).toEqual(['1:b', '2:a']);
  });

  it('una consulta que sola pasa del presupuesto va sola, y no se parte', () => {
    const lotes = repartirEnLotes([consulta(0, [['a', 0, 300]]), consulta(1, [['b', 0, 60000], ['c', 0, 60000]]), consulta(2, [['d', 0, 300]])]);
    expect(lotes.map(l => l.consultas.map(c => c.consulta))).toEqual([[0], [1], [2]]);
    expect(lotes[1].consultas[0].pasajes).toHaveLength(2);
  });

  it('las consultas sin pasajes no van, y sin ninguna no hay lotes', () => {
    expect(repartirEnLotes([consulta(0, []), consulta(1, [['a', 0, 300]])]).flatMap(l => l.consultas.map(c => c.consulta))).toEqual([1]);
    expect(repartirEnLotes([consulta(0, [])])).toEqual([]);
  });

  it('el estimado del lote es enunciado + consultas + pasajes, y ninguno de varios pasa del presupuesto', () => {
    const cs = Array.from({ length: 30 }, (_, i) => consulta(i, [['a', i, 2400], ['b', i, 2400]], 900));
    const lotes = repartirEnLotes(cs);
    expect(lotes.length).toBeGreaterThan(3);
    for (const l of lotes) if (l.consultas.length > 1) expect(l.tokensEstimados).toBeLessThanOrEqual(8000);
    expect(lotes[0].tokensEstimados).toBe(TOKENS_DEL_ENUNCIADO + lotes[0].consultas.length * (315 + 2 * 815));
  });
});
