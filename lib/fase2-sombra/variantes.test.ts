import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { variantePedida, lotesDeLaVariante, NOMBRES_DE_VARIANTE, VARIANTE_DE_SIEMPRE } from './variantes';
import { repartirEnLotes, type ConsultaParaLeer } from './lotes';

const p = (documentId: string, trozo: number, largo = 30) => ({ documentId, trozo, score: 0.9, texto: 'x'.repeat(largo) });
// Tres consultas con pasajes y una sin: la 1 y la 2 comparten el pasaje a#0.
const consultas: ConsultaParaLeer[] = [
  { consulta: 1, texto: 'uno', pasajes: [p('a', 0), p('b', 1)] },
  { consulta: 2, texto: 'dos', pasajes: [p('a', 0)] },
  { consulta: 3, texto: 'tres', pasajes: [] },
  { consulta: 4, texto: 'cuatro', pasajes: [p('c', 2)] },
];

describe('las variantes de la lectura', () => {
  it('son exactamente las cuatro del punto 2a, y sin parámetro es la de la pulsación 1', () => {
    expect(NOMBRES_DE_VARIANTE).toEqual(['lote-bajo', 'lote-medio', 'consulta-bajo', 'consulta-medio']);
    expect(VARIANTE_DE_SIEMPRE).toBe('lote-bajo');
    expect(variantePedida(null)).toEqual({ ok: true, nombre: 'lote-bajo', reparto: 'lote', esfuerzo: 'low' });
    expect(variantePedida('lote-medio')).toEqual({ ok: true, nombre: 'lote-medio', reparto: 'lote', esfuerzo: 'medium' });
    expect(variantePedida('consulta-bajo')).toEqual({ ok: true, nombre: 'consulta-bajo', reparto: 'consulta', esfuerzo: 'low' });
    expect(variantePedida('consulta-medio')).toEqual({ ok: true, nombre: 'consulta-medio', reparto: 'consulta', esfuerzo: 'medium' });
    for (const x of ['', 'lote', 'alto', 'lote-alto', 'toString', '__proto__']) expect(variantePedida(x), x).toEqual({ ok: false });
  });

  it('con «lote», los lotes de siempre; con «consulta», uno por consulta con pasajes y sin compartir pasajes', () => {
    expect(lotesDeLaVariante(consultas, 'lote')).toEqual(repartirEnLotes(consultas));
    expect(lotesDeLaVariante(consultas, 'lote')).toHaveLength(1);
    const una = lotesDeLaVariante(consultas, 'consulta');
    expect(una.map(l => l.consultas.map(c => c.consulta))).toEqual([[1], [2], [4]]);
    expect(una[1].pasajes).toEqual([{ numero: 1, documentId: 'a', trozo: 0, texto: 'x'.repeat(30) }]);
    expect(una.reduce((s, l) => s + l.consultas.reduce((t, c) => t + c.pasajes.length, 0), 0)).toBe(4);
  });

  it('la ruta reparte y llama con la variante pedida, y la página pide tres pasadas (lectura del fuente)', () => {
    const ruta = readFileSync('app/api/admin/fase2-sombra/lectura/route.ts', 'utf8');
    expect(ruta).toContain("variantePedida(req.nextUrl.searchParams.get('variante'))");
    expect(ruta).toContain('lotesDeLaVariante(armada.consultas, variante.reparto)');
    expect(ruta).toContain('outputConfig: { effort: variante.esfuerzo }');
    expect(ruta).not.toMatch(/effort: '/);
    expect(ruta).not.toContain('repartirEnLotes(');
    const pagina = readFileSync('app/api/admin/fase2-sombra/page.tsx', 'utf8');
    expect(pagina).toContain('const PASADAS = 3;');
    expect(pagina).toContain('pedir(`lectura?leer=ensayo&variante=${variante}`)');
    expect(pagina).toContain('resumenDeLasPasadas(variante, salidas)');
  });

  it('una consulta que sola pasa del presupuesto va igual, sola en su lote', () => {
    const grande: ConsultaParaLeer[] = [{ consulta: 7, texto: 't', pasajes: [p('z', 0, 60_000)] }];
    expect(lotesDeLaVariante(grande, 'consulta')).toHaveLength(1);
  });
});
