import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { normalize } from '@/lib/analysis/normalize';
import { COLOCAR, N10, N11, REPARTIR, type ConsultaDeRepartir } from './casos-del-arbitro';
import { REPARTIR_LA_LISTA } from './casos-de-la-lista';
import { COLOCAR_TODOS, COLOCAR_TODOS_EN_LA_LISTA } from './colocar-desde-las-etiquetas';
import {
  ENUNCIADOS, MOTIVOS_DE_LLAMADA, huellaDe, REPETICIONES, contar, leerColocacion, leerReparto, prepararColocar, prepararRepartir, veredicto,
  type PreguntaPreparada, type Respuesta,
} from './examen-del-arbitro';

/** Respuestas falsas del árbitro: el examen se prueba sin llamar al modelo (arquitecto, 11/12). */
const grupoDe = (c: ConsultaDeRepartir, nombre: string) => c.grupos.find(g => g.nombre === nombre)!;
function repartoPerfecto(c: ConsultaDeRepartir, p: PreguntaPreparada): Record<string, string[][]> {
  const letraDe = new Map([...p.etiquetas].map(([l, id]) => [id, l]));
  const salida: Record<string, string[][]> = {};
  for (const [clave, g] of p.grupos) {
    const raiz = new Map(g.etiquetas.map(l => [l, l]));
    const buscar = (x: string): string => (raiz.get(x) === x ? x : buscar(raiz.get(x)!));
    for (const [a, b] of grupoDe(c, g.nombre).iguales) raiz.set(buscar(letraDe.get(a)!), buscar(letraDe.get(b)!));
    const errores = new Map<string, string[]>();
    for (const l of g.etiquetas) errores.set(buscar(l), [...(errores.get(buscar(l)) ?? []), l]);
    salida[clave] = [...errores.values()];
  }
  return salida;
}
type Arbitro = (c: ConsultaDeRepartir, p: PreguntaPreparada) => string;
type Colocador = (esperado: string, p: PreguntaPreparada) => string;
const perfecto: Arbitro = (c, p) => JSON.stringify(repartoPerfecto(c, p));
const colocaBien: Colocador = (esperado, p) => JSON.stringify({ respuesta: esperado === 'nuevo' ? 'nuevo' : [...p.etiquetas].find(([, id]) => id === esperado)![0] });

function tanda(arbitro: Arbitro = perfecto, colocador: Colocador = colocaBien, veces = REPETICIONES): Respuesta[] {
  const r: Respuesta[] = [];
  for (let vez = 1; vez <= veces; vez++) {
    REPARTIR.forEach((c, i) => {
      const p = prepararRepartir(c, vez, i, 'A');
      const l = leerReparto(arbitro(c, p), p);
      r.push(l.ok ? { vez, forma: 'repartir', nombre: c.nombre, ok: true, reparto: l.valor } : { vez, forma: 'repartir', nombre: c.nombre, ok: false, motivo: l.motivo });
    });
    COLOCAR.forEach((c, i) => {
      const p = prepararColocar(c, vez, i, 'A');
      const l = leerColocacion(colocador(c.esperado, p), p);
      r.push(l.ok ? { vez, forma: 'colocar', nombre: c.nombre, ok: true, colocada: l.valor } : { vez, forma: 'colocar', nombre: c.nombre, ok: false, motivo: l.motivo });
    });
  }
  return r;
}
const cuenta = (r: Respuesta[]) => contar(REPARTIR, COLOCAR, r);

describe('los casos', () => {
  it('cuántos de cada clase: repartir 33 iguales, 9 distintos, 15 que no puntúan y 2 aparte; colocar 3 y 3', () => {
    const g = REPARTIR.flatMap(c => c.grupos);
    const pares = g.reduce((s, x) => s + (x.tarjetas.length * (x.tarjetas.length - 1)) / 2, 0);
    const [i, d, a] = [g.flatMap(x => x.iguales).length, g.flatMap(x => x.distintos).length, g.flatMap(x => x.aparte).length];
    expect([i, d, a, pares - i - d - a]).toEqual([33, 9, 2, 15]);
    expect([COLOCAR.filter(c => c.esperado !== 'nuevo').length, COLOCAR.filter(c => c.esperado === 'nuevo').length]).toEqual([3, 3]);
    // los dos obligados del encargo
    expect(COLOCAR.find(c => c.llega === N10.T3)).toMatchObject({ conocidos: [N10.T1, N10.T2, N10.T6], esperado: 'nuevo' });
    expect(COLOCAR.find(c => c.llega === N11.T13)).toMatchObject({ conocidos: [N11.T2], esperado: N11.T2.id });
  });

  // La procedencia de cada tarjeta real, en su línea de SQL_CHG_15: `casos-de-la-lista.test.ts`.

  it('en una etiqueta de colocar, cada error conocido es de un dato distinto de los otros conocidos', () => {
    const distintos = new Set(REPARTIR.flatMap(c => c.grupos.flatMap(g => g.distintos.map(([a, b]) => [a, b].sort().join('|')))));
    const mismoGrupoIgual = (a: string, b: string) => REPARTIR.some(c => c.grupos.some(g => g.iguales.some(([x, y]) => (x === a && y === b) || (x === b && y === a))));
    for (const c of COLOCAR) for (const [k, x] of c.conocidos.entries()) for (const y of c.conocidos.slice(k + 1)) {
      expect(mismoGrupoIgual(x.id, y.id), c.nombre).toBe(false);
      if (x.id.startsWith('N10')) expect(distintos.has([x.id, y.id].sort().join('|')), c.nombre).toBe(true);
    }
  });
});

describe('el enunciado', () => {
  it('CONGELADOS (arquitecto y director, 12/12): A y B, cada uno con su huella; cambiarlos lo decide el director y la cuenta de días empieza de nuevo', () => {
    const huella = (s: string) => createHash('sha256').update(s).digest('hex').slice(0, 16);
    expect(huella(ENUNCIADOS.A)).toBe('32973fa2aaecacb0');
    expect(huella(ENUNCIADOS.B)).toBe('c97290370607f46b');
    expect([huellaDe('A'), huellaDe('B')]).toEqual([huella(ENUNCIADOS.A), huella(ENUNCIADOS.B)]);
    for (const e of [ENUNCIADOS.A, ENUNCIADOS.B]) expect(e.split('Ejemplos (inventados):')[1].match(/^- /gm)).toHaveLength(3);
  });

  it('A: el título no manda; B: nada del título; ya no hay ejemplo de «las mismas citas»; el retirado, fuera', () => {
    expect(ENUNCIADOS.A).toContain('un título distinto no basta para que sea otro error');
    expect(ENUNCIADOS.A.indexOf('un título distinto no basta')).toBeLessThan(ENUNCIADOS.A.indexOf('En la duda, distintos'));
    expect(ENUNCIADOS.A).toContain('otra titulada «Grados a los que se guardan las dosis»');
    expect(ENUNCIADOS.B).not.toMatch(/t[íi]tul/i);
    // B es A sin la cláusula del título y sin los títulos del ejemplo de las vacunas
    expect(ENUNCIADOS.B.split('\n').filter(l => !ENUNCIADOS.A.split('\n').includes(l))).toHaveLength(2);
    for (const e of [ENUNCIADOS.A, ENUNCIADOS.B]) {
      expect(e).not.toContain('las mismas citas');
      expect(e).toContain('«y redacta el acta» ↔ «el acta la redacta secretaría»: errores distintos');
    }
  });

  it('ningún trozo de 25 caracteres de ninguna tarjeta del examen, ni sus palabras de dominio, en ninguno de los dos', () => {
    const todas = [...[...REPARTIR, ...REPARTIR_LA_LISTA].flatMap(c => c.grupos.flatMap(g => g.tarjetas)), ...[...COLOCAR_TODOS, ...COLOCAR_TODOS_EN_LA_LISTA].flatMap(c => [...c.conocidos, c.llega])];
    for (const e of [ENUNCIADOS.A, ENUNCIADOS.B].map(normalize)) {
      for (const t of todas) for (const s of [t.titulo, t.analizado, t.candidato].map(normalize)) {
        for (let i = 0; i + 25 <= s.length; i++) expect(e.includes(s.slice(i, i + 25)), `${t.id}: ${s.slice(i, i + 25)}`).toBe(false);
      }
      for (const palabra of ['autoclave', 'contenedor', 'coordinador', 'clinica', 'residuo', 'retirada', 'firma']) expect(e.includes(palabra), palabra).toBe(false);
    }
  });

  it('a cada tarjeta, el título y las dos citas con A, sólo las dos citas con B: nada de ids, orígenes ni etiquetas', () => {
    const [a, b] = (['A', 'B'] as const).map(e => prepararRepartir(REPARTIR[1], 1, 1, e).prompt);
    for (const p of [a, b]) for (const prohibido of ['N10-', 'SQL_CHG', 'T1', 'NOR-10', 'el 2.1', 'INV-']) expect(p.includes(prohibido), prohibido).toBe(false);
    expect(a.startsWith(ENUNCIADOS.A)).toBe(true);
    expect(b.startsWith(ENUNCIADOS.B)).toBe(true);
    expect(a.match(/\] Título: «/g)).toHaveLength(7);
    expect(b).not.toContain(N10.T1.titulo);
    expect(b.match(/\] Documento analizado: «/g)).toHaveLength(7);
    const [ca, cb] = (['A', 'B'] as const).map(e => prepararColocar(COLOCAR[2], 3, 2, e));
    expect(ca.prompt).toContain(N11.T14.titulo);
    expect(cb.prompt).not.toContain(N11.T14.titulo);
    expect(ca.prompt.startsWith(ENUNCIADOS.A)).toBe(true);
    expect(cb.prompt.startsWith(ENUNCIADOS.B)).toBe(true);
    expect(cb.prompt).toContain(`[NUEVA] Documento analizado: «${N11.T14.analizado}»`);
    // el mismo barajado con los dos: A y B se comparan pregunta a pregunta
    expect([...cb.etiquetas]).toEqual([...ca.etiquetas]);
  });
});

describe('el barajado', () => {
  it('la misma repetición da el mismo prompt; otra repetición, otro orden; todas las tarjetas una vez', () => {
    const c = REPARTIR[0];
    expect(prepararRepartir(c, 3, 0, 'A').prompt).toBe(prepararRepartir(c, 3, 0, 'A').prompt);
    const ordenes = new Set(Array.from({ length: REPETICIONES }, (_, v) => [...prepararRepartir(c, v + 1, 0, 'A').etiquetas.values()].join(',')));
    expect(ordenes.size).toBe(REPETICIONES);
    const p = prepararRepartir(c, 5, 0, 'A');
    expect([...p.etiquetas.values()].sort()).toEqual(c.grupos.flatMap(g => g.tarjetas.map(t => t.id)).sort());
    const q = prepararColocar(COLOCAR[0], 5, 0, 'A');
    expect(new Set(Array.from({ length: REPETICIONES }, (_, v) => [...prepararColocar(COLOCAR[0], v + 1, 0, 'A').etiquetas.values()].join(','))).size).toBeGreaterThan(1);
    expect(q.prompt).toContain('Tarjeta nueva:');
  });
});

describe('la cuenta, con respuestas falsas', () => {
  it('el árbitro perfecto aprueba: todos los iguales, cero fusiones', () => {
    const c = cuenta(tanda());
    expect(c.porForma.repartir.iguales).toEqual({ total: 33 * REPETICIONES, aciertos: 33 * REPETICIONES });
    expect(c.porForma.repartir.distintos).toEqual({ total: 9 * REPETICIONES, fusiones: 0, sinEvaluar: 0 });
    expect(c.porForma.colocar.iguales).toEqual({ total: 3 * REPETICIONES, aciertos: 3 * REPETICIONES });
    expect(c.porForma.colocar.distintos).toEqual({ total: 3 * REPETICIONES, fusiones: 0, sinEvaluar: 0 });
    expect([c.noPuntuan.length, c.aparte.length, c.aparte[0].juntas, c.aparte[1].juntas]).toEqual([15, 2, 0, 0]);
    expect(veredicto(c)).toEqual({ veredicto: 'APRUEBA', motivos: [] });
    expect(c.mismosFlojos).toEqual([]);
  });

  it('uno que funde T1 y T2 de NOR-10 una sola vez: una fusión, y no aprueba', () => {
    const funde: Arbitro = (c, p) => {
      const r = repartoPerfecto(c, p);
      if (c.nombre !== 'NOR-10 del 10/12' || p.prompt !== prepararRepartir(c, 4, 1, 'A').prompt) return JSON.stringify(r);
      const letra = (id: string) => [...p.etiquetas].find(([, x]) => x === id)![0];
      const [a, b] = [letra(N10.T1.id), letra(N10.T2.id)];
      r.G1 = [[a, b], ...r.G1.filter(e => !e.includes(a) && !e.includes(b))];
      return JSON.stringify(r);
    };
    const c = cuenta(tanda(funde));
    expect(c.porForma.repartir.distintos.fusiones).toBe(1);
    expect(c.fallos).toEqual([{ vez: 4, caso: 'NOR-10 · el 2.1', clase: 'fusión de distintos', tarjetas: [N10.T1.id, N10.T2.id] }]);
    expect(veredicto(c).veredicto).toBe('NO APRUEBA');
  });

  it('uno que separa el lugar en todas: 21 de 33 iguales fallan en cada vez, y no aprueba por la vara', () => {
    const separa: Arbitro = (c, p) => {
      const r = repartoPerfecto(c, p);
      for (const [clave, g] of p.grupos) if (g.nombre === 'NOR-11 · el lugar') r[clave] = g.etiquetas.map(l => [l]);
      return JSON.stringify(r);
    };
    const c = cuenta(tanda(separa));
    expect(c.porForma.repartir.iguales).toEqual({ total: 330, aciertos: 120 });
    expect(c.porForma.repartir.distintos.fusiones).toBe(0);
    expect(c.fallos.filter(f => f.clase === 'separación de iguales')).toHaveLength(210);
    expect(veredicto(c).motivos).toEqual(['repartir: iguales 120 de 330 (36.4 %, la vara es el 90 %)']);
  });

  it('una respuesta ilegible: es un fallo del árbitro en su repetición, sus iguales no cuentan como acierto, y no aprueba', () => {
    const roto: Arbitro = (c, p) => (c.nombre === 'NOR-11 del 10/12' && p.prompt === prepararRepartir(c, 2, 0, 'A').prompt ? 'No sabría decirlo.' : perfecto(c, p));
    const c = cuenta(tanda(roto));
    expect(c.llamadas).toEqual({ total: 10 * REPETICIONES, fallidas: 0, ilegibles: 1, motivos: { no_es_un_objeto_json: 1 } });
    expect(c.porForma.repartir.iguales).toEqual({ total: 330, aciertos: 302 });
    expect(c.porCaso.find(x => x.caso === 'NOR-11 · el lugar')!.respuestas[1]).toBe('vez 2: FALLO (no_es_un_objeto_json)');
    const v = veredicto(c);
    expect(v.veredicto).toBe('NO APRUEBA');
    expect(v.motivos).toContain('1 respuestas ilegibles del árbitro: sin ellas no se puede certificar el cero de fusiones');
  });

  it('una llamada fallida (red o tiempo) no es un suspenso: la pulsación NO CUENTA, aunque haya fusiones, y se cuenta aparte', () => {
    for (const motivo of ['llamada_fallida', 'tope_de_tiempo', 'sin_lanzar_por_tiempo']) {
      const r = tanda();
      r[13] = { vez: r[13].vez, forma: r[13].forma, nombre: r[13].nombre, ok: false, motivo };
      const c = cuenta(r);
      expect(c.llamadas, motivo).toEqual({ total: 10 * REPETICIONES, fallidas: 1, ilegibles: 0, motivos: { [motivo]: 1 } });
      expect(c.fallos.filter(f => f.clase === 'llamada fallida'), motivo).toHaveLength(1);
      expect(veredicto(c), motivo).toEqual({ veredicto: 'NO CUENTA: 1 llamadas fallidas, que no son del árbitro; se repite la pulsación', motivos: [] });
    }
    const r = tanda();
    r[13] = { vez: 2, forma: r[13].forma, nombre: r[13].nombre, ok: false, motivo: 'llamada_fallida' };
    const i = r.findIndex(x => x.ok && x.forma === 'colocar' && x.nombre.includes('llega T3'));
    r[i] = { ...(r[i] as Extract<Respuesta, { forma: 'colocar'; ok: true }>), colocada: N10.T1.id };
    const c = cuenta(r);
    expect(c.porForma.colocar.distintos.fusiones).toBe(1);
    expect(veredicto(c).veredicto.startsWith('NO CUENTA')).toBe(true);
  });

  it('colocar: decir otro error conocido es fusión, aunque la buena fuera un error conocido; «nuevo» donde era el mismo, separación', () => {
    const mal: Colocador = (esperado, p) => {
      const otro = [...p.etiquetas].find(([, id]) => id !== esperado);
      return JSON.stringify({ respuesta: esperado === 'nuevo' ? 'nuevo' : otro ? otro[0] : 'nuevo' });
    };
    const c = cuenta(tanda(perfecto, mal));
    // C3 (T14, con tres conocidos) y C6 (T5, con dos) dicen otro error: fusión; C2 (un solo conocido) dice «nuevo»: separación
    expect(c.porForma.colocar.distintos.fusiones).toBe(2 * REPETICIONES);
    expect(c.porForma.colocar.iguales).toEqual({ total: 3 * REPETICIONES, aciertos: 0 });
    expect(c.fallos.filter(f => f.clase === 'separación de iguales')).toHaveLength(REPETICIONES);
  });
});

describe('el lector', () => {
  const c = REPARTIR[3];
  const p = prepararRepartir(c, 1, 3, 'A');
  const bien = repartoPerfecto(c, p);
  it('acepta el JSON con o sin valla de código', () => {
    expect(leerReparto(JSON.stringify(bien), p).ok).toBe(true);
    expect(leerReparto('```json\n' + JSON.stringify(bien) + '\n```', p).ok).toBe(true);
  });
  it('rechaza: texto alrededor, un grupo de menos o de más, una tarjeta repetida, de otro grupo o que falta', () => {
    const [g1, g2] = [...p.grupos.keys()];
    const motivo = (v: unknown) => { const l = leerReparto(typeof v === 'string' ? v : JSON.stringify(v), p); return l.ok ? 'ok' : l.motivo; };
    expect(motivo(`Aquí va: ${JSON.stringify(bien)}`)).toBe('no_es_un_objeto_json');
    expect(motivo({ ...bien, [g1]: undefined })).toBe('falta_un_grupo');
    expect(motivo({ ...bien, G9: [['A']] })).toBe('grupo_que_no_existe');
    const l1 = p.grupos.get(g1)!.etiquetas, l2 = p.grupos.get(g2)!.etiquetas;
    expect(motivo({ ...bien, [g1]: [l1, [l1[0]]] })).toBe('tarjeta_repetida');
    expect(motivo({ ...bien, [g1]: [[...l1, l2[0]]] })).toBe('tarjeta_de_otro_grupo_o_inexistente');
    expect(motivo({ ...bien, [g1]: [l1.slice(1)] })).toBe('falta_una_tarjeta');
    expect(motivo({ ...bien, [g1]: [[]] })).toBe('forma');
  });
  it('colocar: «nuevo» en cualquier caja, un error que existe, y nada más', () => {
    const q = prepararColocar(COLOCAR[0], 1, 0, 'A');
    expect(leerColocacion('{"respuesta": "Nuevo"}', q)).toEqual({ ok: true, valor: 'nuevo' });
    expect(leerColocacion('{"respuesta": "E1"}', q)).toEqual({ ok: true, valor: q.etiquetas.get('E1') });
    expect(leerColocacion('{"respuesta": "E9"}', q)).toEqual({ ok: false, motivo: 'error_que_no_existe' });
    expect(leerColocacion('E1', q)).toEqual({ ok: false, motivo: 'no_es_un_objeto_json_con_respuesta' });
  });
});

describe('la ruta', () => {
  const ruta = readFileSync('app/api/admin/medida-f130/arbitro/route.ts', 'utf8').replace(/\r\n/g, '\n');
  it('autoriza antes que nada; el ensayo, antes del modelo; una sola llamada al modelo', () => {
    const [autoriza, ensayo, modelo] = ['await autorizar(req)', "get('ensayo') === '1'", 'await conTope(callLLM('].map(s => ruta.indexOf(s));
    expect(autoriza).toBeGreaterThan(-1);
    expect(autoriza).toBeLessThan(ensayo);
    expect(ensayo).toBeLessThan(modelo);
    expect(ruta.split('callLLM(').length - 1).toBe(1);
  });
  it('las dos formas, cada una con su botón: por problema sin nada, la lista entera con ?forma=lista; sin olas', () => {
    expect(ruta).toContain("FORMAS[req.nextUrl.searchParams.get('forma') === 'lista' ? 'lista' : 'problema']");
    expect(ruta).toContain("problema: { titulo: 'POR PROBLEMA', repartir: REPARTIR, colocar: COLOCAR_TODOS }");
    expect(ruta).toContain("lista: { titulo: 'LA LISTA ENTERA', repartir: REPARTIR_LA_LISTA, colocar: COLOCAR_TODOS_EN_LA_LISTA }");
    expect(ruta).toContain('aLaVez(preguntas,');
    expect(ruta).not.toContain('runInBatches');
  });
  it('el enunciado, obligatorio y sólo A o B, antes del ensayo; el mismo en todas las preguntas; su huella en la salida; sin sondeo', () => {
    const [obligatorio, ensayo] = ["if (!esEnunciado(e)) return NextResponse.json({ error: 'falta ?enunciado=A o ?enunciado=B' }, { status: 400 });", "get('ensayo') === '1'"].map(x => ruta.indexOf(x));
    expect(obligatorio).toBeGreaterThan(-1);
    expect(obligatorio).toBeLessThan(ensayo);
    expect(ruta).toContain("const esEnunciado = (x: string | null): x is Enunciado => x === 'A' || x === 'B';");
    expect(ruta).toContain('prepararRepartir(c, vez, i, e)');
    expect(ruta).toContain('prepararColocar(c, vez, i, e)');
    expect(ruta).toContain('ENUNCIADO ${e} (${huella})');
    expect(ruta).toContain('mismosConMenosDeOcho: cuenta.mismosFlojos,');
    expect(ruta).not.toContain("get('sondeo')");
  });
  it('lo que no llega a dar respuesta sale con un motivo de llamada (no cuenta la pulsación), nunca con uno del lector', () => {
    expect(ruta).toContain('const [SIN_LANZAR, TOPE, FALLIDA] = MOTIVOS_DE_LLAMADA;');
    expect(ruta).toContain('return { ...base, ok: false, motivo: SIN_LANZAR };');
    expect(ruta).toContain('no(new Error(TOPE))');
    expect(ruta).toContain('return { ...base, ok: false, motivo: m === TOPE ? TOPE : FALLIDA };');
    expect(MOTIVOS_DE_LLAMADA).toEqual(['sin_lanzar_por_tiempo', 'tope_de_tiempo', 'llamada_fallida']);
  });
  it('Haiku 5.5 con esfuerzo bajo; sin créditos ni escrituras; y cabe en maxDuration sin tocarlo', () => {
    expect(ruta).toContain('modeloExacto: HAIKU_55_MODEL');
    expect(ruta).toContain("const ESFUERZO = 'low' as const;");
    for (const no of ['consumeCredits', '.insert(', '.update(', '.upsert(', '.delete(', 'a.supabase']) expect(ruta.includes(no), no).toBe(false);
    const n = (k: string) => Number(new RegExp(`${k} = ([0-9_]+)`).exec(ruta)![1].replace(/_/g, ''));
    expect(n('export const maxDuration')).toBe(300);
    expect(n('NO_LANZAR_DESDE_MS') + n('TOPE_POR_LLAMADA_MS')).toBeLessThan(300_000);
  });
  it('en el registro de Vercel, una línea con cuentas y nada del texto', () => {
    const logs = ruta.split('\n').filter(l => l.includes('console.'));
    expect(logs).toHaveLength(1);
    expect(logs[0]).toContain('console.log(`[arbitro] veces=${veces} | llamadas=');
    expect(logs[0]).not.toMatch(/texto|prompt|titulo|analizado|candidato/);
  });
});
