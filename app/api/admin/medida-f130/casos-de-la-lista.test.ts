import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { aLaVez } from './a-la-vez';
import { N10, N11, type Tarjeta } from './casos-del-arbitro';
import { LISTAS_ENTERAS } from './casos-de-la-lista';
import { COLOCAR_POR_GRUPO, GRUPOS, LISTAS_DEL_14_12 } from './casos-de-la-puerta';
import { H10, H11, N10_MAS, N11_MAS, P11 } from './tarjetas-del-arbitro';

/**
 * LAS LISTAS (11/12/2026, por la tarde) y LA PROCEDENCIA DE TODAS LAS TARJETAS REALES DEL EXAMEN: cada una se busca
 * en SU línea de `SQL_CHG_15` dentro del archivo (el bloque de su pasada, su número), y de esa línea salen su candidato
 * y su problema. Así las listas no pueden mezclar candidatos ni inventarse problemas.
 */
const archivo = readFileSync('claude/Predicciones_34_Conflicto_Normativo.md', 'utf8').replace(/\r\n/g, '\n').split('\n');
/** «NOR-11|10/12/2026 20:39|T5» → las líneas de esa tarjeta en ese bloque. */
const lineas = new Map<string, string[]>();
let pasada = '';
for (const l of archivo) {
  const t = /(NOR-1\d), LA ÚLTIMA PASADA: (\d\d\/\d\d\/\d{4} \d\d:\d\d)/.exec(l);
  if (t && l.startsWith('0 · titular')) pasada = `${t[1]}|${t[2]}`;
  const c = /^1 · tarjetas,\d+,0,"(T\d+) · /.exec(l);
  if (c && pasada) lineas.set(`${pasada}|${c[1]}`, [...(lineas.get(`${pasada}|${c[1]}`) ?? []), l]);
}
function dondeEsta(t: Tarjeta): { candidato: string; problema: string } {
  const o = /^SQL_CHG_15 (NOR-1\d) \((\d\d\/\d\d), (\d\d:\d\d)\), (T\d+)$/.exec(t.origen);
  if (!o) throw new Error(`${t.id}: origen sin forma: ${t.origen}`);
  const suyas = (lineas.get(`${o[1]}|${o[2]}/2026 ${o[3]}|${o[4]}`) ?? []).filter(l =>
    l.includes(`TÍTULO «${t.titulo}» · ANALIZADO «${t.analizado}» · CANDIDATO «${t.candidato}» · CLAVES`));
  if (suyas.length === 0) throw new Error(`${t.id}: no está en su línea de ${t.origen}`);
  const m = /problema (P\d+) \(de \d+\) · candidato (\S+)/.exec(suyas[0])!;
  return { problema: m[1], candidato: m[2] };
}
const REALES: Tarjeta[] = [N11, N10, N11_MAS, N10_MAS, H11, H10, P11].flatMap(x => Object.values(x));

describe('la procedencia de cada tarjeta real', () => {
  it('título y citas, en SU línea de SQL_CHG_15, en el bloque de su pasada', () => {
    expect(REALES).toHaveLength(13 + 7 + 3 + 8 + 11 + 15 + 12);
    for (const t of REALES) expect(() => dondeEsta(t), t.id).not.toThrow();
    // las listas del 14/12: un solo candidato cada una, el suyo, y el lugar es su problema P2 entero
    for (const l of LISTAS_DEL_14_12) expect([...new Set(l.tarjetas.map(t => dondeEsta(t).candidato.slice(0, 6)))], l.nombre).toEqual([/contra (CLI-1\d)/.exec(l.nombre)![1]]);
    expect(Object.values(P11).filter(t => dondeEsta(t).problema === 'P2').map(t => t.id)).toEqual(['P11-T2', 'P11-T5', 'P11-T12']);
    // las del examen con la puerta: reales, salvo las inventadas y las semirreales (que no sale de ninguna pasada)
    for (const t of [...GRUPOS.flatMap(g => g.tarjetas), ...COLOCAR_POR_GRUPO.flatMap(c => [...c.conocidos, c.llega])]) {
      if (t.origen !== 'inventado' && !t.origen.startsWith('semirreal:')) expect(REALES, t.id).toContain(t);
    }
  });
});

describe('las listas enteras', () => {
  it('cada lista: un solo candidato, y sus problemas son los de la pasada, ni más ni menos', () => {
    for (const l of LISTAS_ENTERAS) {
      const de = l.problemas.flat().map(dondeEsta);
      expect(new Set(de.map(x => x.candidato)).size, l.nombre).toBe(1);
      const porProblema = new Map<string, string[]>();
      l.problemas.flat().forEach((t, i) => porProblema.set(de[i].problema, [...(porProblema.get(de[i].problema) ?? []), t.id]));
      expect([...porProblema.values()].map(x => x.sort().join()).sort(), l.nombre).toEqual(l.problemas.map(p => p.map(t => t.id).sort().join()).sort());
      expect(new Set(l.problemas.flat()).size, l.nombre).toBe(l.problemas.flat().length);
    }
  });

  it('las listas que faltan son las de una sola tarjeta: NOR-10 contra CLI-13 los dos días', () => {
    const fuera = [N10_MAS, H10, N11, N11_MAS, H11, N10].flatMap(x => Object.values(x)).filter(t => !LISTAS_ENTERAS.some(l => l.problemas.flat().includes(t)));
    expect(fuera).toEqual([]);
    expect(LISTAS_ENTERAS.map(l => l.problemas.flat().length)).toEqual([13, 3, 15, 8, 3, 15]);
  });
});

describe('aLaVez', () => {
  it('nunca más de n a la vez, llega a n, y devuelve en el orden de entrada', async () => {
    let dentro = 0, maximo = 0;
    const r = await aLaVez(Array.from({ length: 23 }, (_, i) => i), async i => {
      dentro++; maximo = Math.max(maximo, dentro);
      await new Promise(res => setTimeout(res, (i * 7) % 5));
      dentro--;
      return i * 2;
    }, 10);
    expect(maximo).toBe(10);
    expect(r).toEqual(Array.from({ length: 23 }, (_, i) => i * 2));
  });
});
