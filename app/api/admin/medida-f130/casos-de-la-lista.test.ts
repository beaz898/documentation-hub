import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { normalize } from '@/lib/analysis/normalize';
import { aLaVez } from './a-la-vez';
import { COLOCAR, N10, N11, REPARTIR, type CasoDeColocar, type ConsultaDeRepartir, type Tarjeta } from './casos-del-arbitro';
import { COLOCAR_EN_LA_LISTA, LISTAS_ENTERAS, REPARTIR_LA_LISTA } from './casos-de-la-lista';
import { ENUNCIADOS, REPETICIONES, contar, leerColocacion, leerReparto, prepararColocar, prepararRepartir, veredicto, type Respuesta } from './examen-del-arbitro';
import { H10, H11, N10_MAS, N11_MAS } from './tarjetas-del-arbitro';

/**
 * LA LISTA ENTERA (11/12/2026, por la tarde) y LA PROCEDENCIA DE TODAS LAS TARJETAS REALES DEL EXAMEN: cada una se busca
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
const REALES: Tarjeta[] = [N11, N10, N11_MAS, N10_MAS, H11, H10].flatMap(x => Object.values(x));

describe('la procedencia de cada tarjeta real', () => {
  it('título y citas, en SU línea de SQL_CHG_15, en el bloque de su pasada', () => {
    expect(REALES).toHaveLength(13 + 7 + 3 + 8 + 11 + 15);
    for (const t of REALES) expect(() => dondeEsta(t), t.id).not.toThrow();
    const todas = [...REPARTIR, ...REPARTIR_LA_LISTA].flatMap(c => c.grupos.flatMap(g => g.tarjetas));
    for (const t of [...todas, ...[...COLOCAR, ...COLOCAR_EN_LA_LISTA].flatMap(c => [...c.conocidos, c.llega])]) {
      if (t.origen !== 'inventado') expect(REALES, t.id).toContain(t);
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

  it('cuántos pares de cada clase: 33 iguales, 261 distintos, 27 que no puntúan y 1 aparte; colocar 3 y 3', () => {
    const cuenta = (g: ConsultaDeRepartir['grupos'][number]) => {
      const n = g.tarjetas.length;
      return [g.iguales.length, g.distintos.length, n * (n - 1) / 2 - g.iguales.length - g.distintos.length - g.aparte.length, g.aparte.length];
    };
    const porLista = REPARTIR_LA_LISTA.map(c => cuenta(c.grupos[0]));
    expect(porLista).toEqual([[27, 51, 0, 0], [1, 2, 0, 0], [0, 92, 13, 0], [4, 23, 0, 1], [1, 2, 0, 0], [0, 91, 14, 0]]);
    expect(porLista.reduce((s, x) => s.map((v, i) => v + x[i]))).toEqual([33, 261, 27, 1]);
    // T3 de hoy con T6 no puntúa; con T1, T2 y T9, distinta. El 10/12, T3 con T6 sí era distinta.
    const hoy = REPARTIR_LA_LISTA[5].grupos[0].distintos.map(p => [...p].sort().join('|'));
    expect(hoy).not.toContain([H10.T3.id, H10.T6.id].sort().join('|'));
    for (const x of [H10.T1, H10.T2, H10.T9]) expect(hoy).toContain([H10.T3.id, x.id].sort().join('|'));
    expect(REPARTIR_LA_LISTA[2].grupos[0].distintos.map(p => [...p].sort().join('|'))).toContain([N10.T3.id, N10.T6.id].sort().join('|'));
    expect([COLOCAR_EN_LA_LISTA.filter(c => c.esperado !== 'nuevo').length, COLOCAR_EN_LA_LISTA.filter(c => c.esperado === 'nuevo').length]).toEqual([3, 3]);
  });

  it('entre problemas distintos, todos los pares puntúan como distintos (también los dudosos del 2.1)', () => {
    const g = REPARTIR_LA_LISTA[2].grupos[0];
    const es = (a: Tarjeta, b: Tarjeta) => g.distintos.some(([x, y]) => (x === a.id && y === b.id) || (x === b.id && y === a.id));
    expect(es(N10.T12, N10_MAS.T11)).toBe(true);
    expect(es(N10.T15, N10_MAS.T13)).toBe(true);
    expect(es(N10.T9, N10.T1)).toBe(false);
    expect(es(N10.T12, N10.T2)).toBe(false);
    const h = REPARTIR_LA_LISTA[3].grupos[0];
    expect(h.iguales.length + h.distintos.length + h.aparte.length).toBe(28);
  });
});

describe('colocar en la lista entera', () => {
  const grupoDe = (c: CasoDeColocar) => {
    const { candidato } = dondeEsta(c.llega);
    return REPARTIR_LA_LISTA.slice(0, 3).find(x => dondeEsta(x.grupos[0].tarjetas[0]).candidato === candidato && x.grupos[0].tarjetas.includes(c.llega))!.grupos[0];
  };
  const etiqueta = (g: ReturnType<typeof grupoDe>, a: string, b: string) => {
    const en = (ps: readonly (readonly [string, string])[]) => ps.some(([x, y]) => (x === a && y === b) || (x === b && y === a));
    return en(g.iguales) ? 'igual' : en(g.distintos) ? 'distinto' : 'no puntúa';
  };
  it('los mismos seis, del mismo candidato, con todos los errores de su lista: cada problema enseñado, una tarjeta por error', () => {
    expect(COLOCAR_EN_LA_LISTA.map(c => [c.llega, c.esperado])).toEqual(COLOCAR.map(c => [c.llega, c.esperado]));
    COLOCAR_EN_LA_LISTA.forEach((c, i) => {
      const g = grupoDe(c);
      const lista = LISTAS_ENTERAS.find(l => l.nombre === g.nombre)!;
      expect(c.conocidos.every(t => g.tarjetas.includes(t)), c.nombre).toBe(true);
      // lo del examen por problema sigue, salvo lo de otro candidato
      for (const t of COLOCAR[i].conocidos) if (g.tarjetas.includes(t)) expect(c.conocidos, c.nombre).toContain(t);
      for (const p of lista.problemas) expect(p.some(t => c.conocidos.includes(t)), `${c.nombre}: ${p[0].id}`).toBe(true);
      c.conocidos.forEach((x, k) => c.conocidos.slice(k + 1).forEach(y => expect(etiqueta(g, x.id, y.id), `${c.nombre}: ${x.id} ${y.id}`).toBe('distinto')));
      for (const x of c.conocidos) expect(etiqueta(g, c.llega.id, x.id), `${c.nombre}: ${x.id}`).toBe(x.id === c.esperado ? 'igual' : 'distinto');
    });
  });
});

describe('la lista entera, con respuestas falsas', () => {
  function tanda(funde?: { vez: number; a: Tarjeta; b: Tarjeta }): Respuesta[] {
    const r: Respuesta[] = [];
    for (let vez = 1; vez <= REPETICIONES; vez++) {
      REPARTIR_LA_LISTA.forEach((c, i) => {
        const p = prepararRepartir(c, vez, i, 'A');
        const g = c.grupos[0];
        const letra = new Map([...p.etiquetas].map(([l, id]) => [id, l]));
        const lista = LISTAS_ENTERAS[i];
        const errores = lista.problemas.flatMap(pr => (lista.iguales.some(([x]) => pr.some(t => t.id === x)) ? [pr] : pr.map(t => [t])))
          .map(e => e.map(t => letra.get(t.id)!));
        if (funde?.vez === vez && g.tarjetas.includes(funde.a)) {
          const [a, b] = [letra.get(funde.a.id)!, letra.get(funde.b.id)!];
          errores.splice(0, errores.length, [a, b], ...errores.map(e => e.filter(x => x !== a && x !== b)).filter(e => e.length));
        }
        const l = leerReparto(JSON.stringify({ G1: errores }), p);
        r.push(l.ok ? { vez, forma: 'repartir', nombre: c.nombre, ok: true, reparto: l.valor } : { vez, forma: 'repartir', nombre: c.nombre, ok: false, motivo: l.motivo });
      });
      COLOCAR_EN_LA_LISTA.forEach((c, i) => {
        const p = prepararColocar(c, vez, i, 'A');
        const resp = c.esperado === 'nuevo' ? 'nuevo' : [...p.etiquetas].find(([, id]) => id === c.esperado)![0];
        const l = leerColocacion(JSON.stringify({ respuesta: resp }), p);
        r.push(l.ok ? { vez, forma: 'colocar', nombre: c.nombre, ok: true, colocada: l.valor } : { vez, forma: 'colocar', nombre: c.nombre, ok: false, motivo: l.motivo });
      });
    }
    return r;
  }
  it('el perfecto aprueba con 330 de 330 iguales y 2.610 distintos sin fundir', () => {
    const c = contar(REPARTIR_LA_LISTA, COLOCAR_EN_LA_LISTA, tanda());
    expect(c.porForma.repartir.iguales).toEqual({ total: 330, aciertos: 330 });
    expect(c.porForma.repartir.distintos).toEqual({ total: 2610, fusiones: 0, sinEvaluar: 0 });
    expect(c.llamadas).toEqual({ total: 120, fallidas: 0, ilegibles: 0, motivos: {} });
    expect(veredicto(c)).toEqual({ veredicto: 'APRUEBA', motivos: [] });
  });
  it('fundir el plazo con la etiqueta del 10/12 (dos problemas distintos) es una fusión, y no aprueba', () => {
    const c = contar(REPARTIR_LA_LISTA, COLOCAR_EN_LA_LISTA, tanda({ vez: 7, a: N11_MAS.T1, b: N11_MAS.T16 }));
    expect(c.fallos).toEqual([{ vez: 7, caso: 'NOR-11 contra CLI-13, del 10/12', clase: 'fusión de distintos', tarjetas: [N11_MAS.T1.id, N11_MAS.T16.id] }]);
    expect(veredicto(c).veredicto).toBe('NO APRUEBA');
  });
});

describe('el prompt de la lista entera', () => {
  it('sin ids ni orígenes, y el enunciado sin trozos de 25 caracteres de ninguna de sus tarjetas', () => {
    for (const [i, c] of REPARTIR_LA_LISTA.entries()) {
      const p = prepararRepartir(c, 1, i, 'A').prompt;
      for (const prohibido of ['H10-', 'H11-', 'N10-', 'N11-', 'SQL_CHG', 'NOR-10', 'NOR-11 contra', 'CLI-1']) expect(p.includes(prohibido), prohibido).toBe(false);
      expect(p.startsWith(ENUNCIADOS.A)).toBe(true);
    }
    for (const e of [ENUNCIADOS.A, ENUNCIADOS.B].map(normalize)) for (const t of REALES) for (const s of [t.titulo, t.analizado, t.candidato].map(normalize)) {
      for (let i = 0; i + 25 <= s.length; i++) expect(e.includes(s.slice(i, i + 25)), `${t.id}`).toBe(false);
    }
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
