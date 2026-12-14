import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { normalize } from '@/lib/analysis/normalize';
import type { ConsultaDeRepartir } from './casos-del-arbitro';
import { COLOCAR_POR_GRUPO, GRUPOS, REPARTIR_POR_GRUPO } from './casos-de-la-puerta';
import {
  ENUNCIADO, HUELLA, MOTIVOS_DE_LLAMADA, REPETICIONES, contar, leerColocacion, leerReparto, prepararColocar, prepararRepartir, semillaDelReloj, veredicto,
  type PreguntaPreparada, type Respuesta,
} from './examen-del-arbitro';
import { gruposDe } from './la-puerta';

/** Respuestas falsas del árbitro: el examen se prueba sin llamar al modelo (arquitecto, 11/12). */
const SEMILLA = 1_234_567;
function repartoPerfecto(c: ConsultaDeRepartir, p: PreguntaPreparada): Record<string, string[][]> {
  const letraDe = new Map([...p.etiquetas].map(([l, id]) => [id, l]));
  const salida: Record<string, string[][]> = {};
  for (const [clave, g] of p.grupos) {
    const raiz = new Map(g.etiquetas.map(l => [l, l]));
    const buscar = (x: string): string => (raiz.get(x) === x ? x : buscar(raiz.get(x)!));
    for (const [a, b] of c.grupos.find(x => x.nombre === g.nombre)!.iguales) raiz.set(buscar(letraDe.get(a)!), buscar(letraDe.get(b)!));
    const errores = new Map<string, string[]>();
    for (const l of g.etiquetas) errores.set(buscar(l), [...(errores.get(buscar(l)) ?? []), l]);
    salida[clave] = [...errores.values()];
  }
  return salida;
}
type Arbitro = (c: ConsultaDeRepartir, p: PreguntaPreparada, vez: number) => string;
type Colocador = (esperado: string, p: PreguntaPreparada) => string;
const perfecto: Arbitro = (c, p) => JSON.stringify(repartoPerfecto(c, p));
const colocaBien: Colocador = (esperado, p) => JSON.stringify({ respuesta: esperado === 'nuevo' ? 'nuevo' : [...p.etiquetas].find(([, id]) => id === esperado)![0] });

function tanda(arbitro: Arbitro = perfecto, colocador: Colocador = colocaBien): Respuesta[] {
  const r: Respuesta[] = [];
  for (let vez = 1; vez <= REPETICIONES; vez++) {
    REPARTIR_POR_GRUPO.forEach((c, i) => {
      const p = prepararRepartir(c, vez, i, SEMILLA);
      const l = leerReparto(arbitro(c, p, vez), p);
      r.push(l.ok ? { vez, forma: 'repartir', nombre: c.nombre, ok: true, reparto: l.valor } : { vez, forma: 'repartir', nombre: c.nombre, ok: false, motivo: l.motivo });
    });
    COLOCAR_POR_GRUPO.forEach((c, i) => {
      const p = prepararColocar(c, vez, i, SEMILLA);
      const l = leerColocacion(colocador(c.esperado, p), p);
      r.push(l.ok ? { vez, forma: 'colocar', nombre: c.nombre, ok: true, colocada: l.valor } : { vez, forma: 'colocar', nombre: c.nombre, ok: false, motivo: l.motivo });
    });
  }
  return r;
}
const cuenta = (r: Respuesta[]) => contar(REPARTIR_POR_GRUPO, COLOCAR_POR_GRUPO, r);
const LLAMADAS = (REPARTIR_POR_GRUPO.length + COLOCAR_POR_GRUPO.length) * REPETICIONES;
const consulta = (empieza: string) => REPARTIR_POR_GRUPO.find(c => c.nombre.startsWith(empieza))!;
const TODAS = [...GRUPOS.flatMap(g => g.tarjetas), ...COLOCAR_POR_GRUPO.flatMap(c => [...c.conocidos, c.llega])];

/** Los cambios literales de A5 sobre A4, letra por letra: los dos del director (14/12, 14:25) y el retoque del
 *  arquitecto (14/12, 15:15), la segunda tarjeta del ejemplo con las dos frases enteras. */
const CAMBIOS_DE_A5: [string, string][] = [
  ['con «convoca la reunión semanal y redacta el acta» ↔ «la convoca la dirección y el acta la redacta secretaría»',
    'con «el jefe de turno convoca la reunión semanal y redacta el acta» ↔ «la reunión semanal la convoca la dirección y el acta la redacta secretaría»'],
  ['- El título lo escribe otro programa y cambia de una pasada a otra: puede llamar al mismo dato de otra manera. Decide por lo que contradicen las citas; un título distinto no basta para que sea otro error.',
    '- El título dice de qué dato habla la tarjeta. Lo escribe otro programa y cambia de una pasada a otra: puede llamar al mismo dato con otras palabras, y eso no basta para que sea otro error. Pero si dos tarjetas hablan de datos distintos, son errores distintos, aunque la cita de una incluya también el dato de la otra.'],
  ['errores distintos, aunque las citas salgan de las mismas frases.',
    'errores distintos, aunque las citas salgan de las mismas frases y aunque la segunda tarjeta cite también quién convoca.'],
];

describe('el enunciado A5', () => {
  it('A4 CON ESTOS TRES CAMBIOS Y NADA MÁS: deshechos, sale A4 con su huella (d27167d9bacc7693)', () => {
    let a4 = ENUNCIADO;
    for (const [viejo, nuevo] of CAMBIOS_DE_A5) {
      expect(a4.split(nuevo).length, nuevo).toBe(2);
      a4 = a4.split(nuevo).join(viejo);
    }
    expect(createHash('sha256').update(a4).digest('hex').slice(0, 16)).toBe('d27167d9bacc7693');
  });
  it('CONGELADO (director, 14/12, 14:25; retoque del arquitecto, 15:15) con su huella; cambiarlo lo decide el director', () => {
    expect(HUELLA).toBe('e6c024a7196af12d');
    expect(createHash('sha256').update(ENUNCIADO).digest('hex').slice(0, 16)).toBe(HUELLA);
    expect(ENUNCIADO.split('Ejemplos (inventados):')[1].match(/^- /gm)).toHaveLength(2);
  });
  it('cada ejemplo pasa la puerta: sus citas se pisan 20 caracteres o más en los dos lados, de una sola frase cada lado (director, 14/12, 12:54)', () => {
    const ejemplo = (frases: [string, string], citas: [string, string][]) => {
      for (const [a, c] of citas) expect(ENUNCIADO, a).toContain(`«${a}» ↔ «${c}»`);
      const tarjetas = citas.map(([a, c], i) => ({ id: `e${i}`, titulo: '', analizado: a, candidato: c, origen: 'inventado' }));
      for (const t of tarjetas) expect([frases[0].includes(t.analizado), frases[1].includes(t.candidato)], t.analizado).toEqual([true, true]);
      return gruposDe(tarjetas, ...frases).grupos.length;
    };
    expect(ejemplo(['Las vacunas se conservan entre 2 y 8 grados.', 'Las vacunas se guardan entre 4 y 10 grados en la nevera de la planta.'], [
      ['Las vacunas se conservan entre 2 y 8 grados', 'Las vacunas se guardan entre 4 y 10 grados'], ['se conservan entre 2 y 8 grados', 'se guardan entre 4 y 10 grados en la nevera de la planta'],
    ])).toBe(1);
    expect(ejemplo(['el jefe de turno convoca la reunión semanal y redacta el acta.', 'la reunión semanal la convoca la dirección y el acta la redacta secretaría.'], [
      ['el jefe de turno convoca la reunión semanal', 'la reunión semanal la convoca la dirección'], ['el jefe de turno convoca la reunión semanal y redacta el acta', 'la reunión semanal la convoca la dirección y el acta la redacta secretaría'],
    ])).toBe(1);
    // el retoque del arquitecto (14/12, 15:15): la primera tarjeta queda entera dentro de la segunda, en los dos lados
    const [primera, segunda] = [['el jefe de turno convoca la reunión semanal', 'la reunión semanal la convoca la dirección'],
      ['el jefe de turno convoca la reunión semanal y redacta el acta', 'la reunión semanal la convoca la dirección y el acta la redacta secretaría']];
    expect([segunda[0].includes(primera[0]), segunda[1].includes(primera[1])]).toEqual([true, true]);
    // el control: la cita del otro documento de A3 («el acta la redacta secretaría») no pasaba la puerta
    expect(gruposDe([{ id: 'a', titulo: '', analizado: 'el jefe de turno convoca la reunión semanal', candidato: 'la reunión semanal la convoca la dirección', origen: '' },
      { id: 'b', titulo: '', analizado: 'convoca la reunión semanal y redacta el acta', candidato: 'el acta la redacta secretaría', origen: '' }],
    'el jefe de turno convoca la reunión semanal y redacta el acta.', 'la reunión semanal la convoca la dirección y el acta la redacta secretaría.').grupos).toHaveLength(2);
    // cada tarjeta de los ejemplos lleva su título
    expect(ENUNCIADO.split('Ejemplos (inventados):')[1].match(/titulada «/g)).toHaveLength(4);
  });
  it('lo que tiene y lo que no: el mismo sitio de los dos documentos; la cláusula nueva del título; en la duda, distintos; fuera la otra frase, el aparcamiento y «decide por lo que contradicen las citas»', () => {
    for (const frase of [
      'Todas las tarjetas que se te enseñan citan el mismo sitio de los dos documentos: las mismas frases, recortadas de una manera u otra.',
      'Da igual que una cite la frase entera y otra sólo un trozo.\n',
      'Son errores distintos si el dato es distinto, aunque citen la misma frase y aunque los valores coincidan',
      `${CAMBIOS_DE_A5[1][1]}\n- En la duda, distintos.`,
      `${CAMBIOS_DE_A5[2][1]}`,
    ]) expect(ENUNCIADO, frase).toContain(frase);
    expect(ENUNCIADO.endsWith(CAMBIOS_DE_A5[2][1])).toBe(true);
    for (const fuera of ['sea otra frase', 'aparcamiento', 'del documento analizado.', 'que el dato aparezca en otra frase', 'visitas',
      'Decide por lo que contradicen las citas', 'de otra manera.', 'un título distinto no basta']) expect(ENUNCIADO.includes(fuera), fuera).toBe(false);
  });
  it('ningún trozo de 25 caracteres de ninguna tarjeta del examen, ni sus palabras de dominio', () => {
    const e = normalize(ENUNCIADO);
    for (const t of TODAS) for (const s of [t.titulo, t.analizado, t.candidato].map(normalize)) {
      for (let i = 0; i + 25 <= s.length; i++) expect(e.includes(s.slice(i, i + 25)), `${t.id}: ${s.slice(i, i + 25)}`).toBe(false);
    }
    for (const palabra of ['autoclave', 'contenedor', 'coordinador', 'clinica', 'residuo', 'retirada', 'firma', 'biblioteca', 'cocina', 'comedor',
      'flota', 'pintura', 'acogida', 'termolabil', 'laboratorio', 'natacion', 'matricula', 'ropa de cama', 'expediente', 'aforo',
      'cooperativa', 'caldera', 'radiador', 'autobus', 'ferry', 'refugio', 'desparasit', 'consigna', 'equipaje']) expect(e.includes(palabra), palabra).toBe(false);
    // y al revés: las palabras de los ejemplos no salen en los casos
    for (const t of TODAS) for (const palabra of ['vacuna', 'nevera', 'reunion', 'acta', 'secretaria', 'convoca']) {
      expect(normalize(`${t.titulo} ${t.analizado} ${t.candidato}`).split(' ').some(w => w.startsWith(palabra)), `${t.id}: ${palabra}`).toBe(false);
    }
  });
  it('a cada tarjeta, el título y las dos citas: nada de ids, orígenes, nombres de sitio ni etiquetas', () => {
    const c = consulta('NOR-11 del 10/12 · el lugar');
    const p = prepararRepartir(c, 1, 0, SEMILLA).prompt;
    for (const prohibido of ['N11-', 'N10-', 'H11-', 'SR-', 'INV-', 'SQL_CHG', 'NOR-11', 'el lugar', 'semirreal', 'dos datos']) expect(p.includes(prohibido), prohibido).toBe(false);
    expect(p.startsWith(ENUNCIADO)).toBe(true);
    expect(p.match(/\] Título: «/g)).toHaveLength(7);
    expect(p.match(/\n {4}Documento analizado: «/g)).toHaveLength(7);
    expect(p.match(/\n {4}Otro documento: «/g)).toHaveLength(7);
    expect(p.match(/^Grupo G1:$/gm)).toHaveLength(1);
    const q = prepararColocar(COLOCAR_POR_GRUPO[0], 3, 0, SEMILLA);
    expect(q.prompt.startsWith(ENUNCIADO)).toBe(true);
    expect(q.prompt).toContain(`[NUEVA] Título: «${COLOCAR_POR_GRUPO[0].llega.titulo}»`);
  });
});

describe('el barajado', () => {
  it('la misma semilla y la misma repetición dan el mismo prompt; otra repetición u otra semilla, otro orden; todas las tarjetas una vez', () => {
    const c = consulta('NOR-11 del 10/12 · el lugar');
    expect(prepararRepartir(c, 3, 0, SEMILLA).prompt).toBe(prepararRepartir(c, 3, 0, SEMILLA).prompt);
    const orden = (vez: number, s: number) => [...prepararRepartir(c, vez, 0, s).etiquetas.values()].join(',');
    expect(new Set(Array.from({ length: REPETICIONES }, (_, v) => orden(v + 1, SEMILLA))).size).toBe(REPETICIONES);
    // tres pulsaciones seguidas, tres semillas: las diez ordenaciones no se repiten de una a otra
    const pulsacion = (s: number) => Array.from({ length: REPETICIONES }, (_, v) => orden(v + 1, s)).join('|');
    expect(new Set([SEMILLA, SEMILLA + 1, SEMILLA + 2].map(pulsacion)).size).toBe(3);
    expect([...prepararRepartir(c, 5, 0, SEMILLA).etiquetas.values()].sort()).toEqual(c.grupos[0].tarjetas.map(t => t.id).sort());
  });
  it('la semilla del reloj: los milisegundos en 32 bits, distinta de una pulsación a otra', () => {
    expect(semillaDelReloj(1_765_700_000_123)).toBe(1_765_700_000_123 % 4294967296);
    expect(semillaDelReloj(1_765_700_000_123)).not.toBe(semillaDelReloj(1_765_700_000_124));
    expect(semillaDelReloj(1_765_700_000_123)).toBeLessThan(4294967296);
  });
});

describe('la cuenta, con respuestas falsas', () => {
  it('el árbitro perfecto aprueba: todos los iguales, cero fusiones', () => {
    const c = cuenta(tanda());
    expect(c.porForma.repartir.iguales).toEqual({ total: 39 * REPETICIONES, aciertos: 39 * REPETICIONES });
    expect(c.porForma.repartir.distintos).toEqual({ total: 17 * REPETICIONES, fusiones: 0, sinEvaluar: 0 });
    expect(c.porForma.colocar.iguales).toEqual({ total: 19 * REPETICIONES, aciertos: 19 * REPETICIONES });
    expect(c.porForma.colocar.distintos).toEqual({ total: 34 * REPETICIONES, fusiones: 0, sinEvaluar: 0 });
    expect([c.noPuntuan.length, c.aparte.length, c.aparte.every(x => x.juntas === 0)]).toEqual([15, 1, true]);
    expect(c.llamadas.total).toBe(LLAMADAS);
    expect(veredicto(c)).toEqual({ veredicto: 'APRUEBA', motivos: [] });
    expect(c.mismosFlojos).toEqual([]);
  });

  it('uno que funde la firma y la retirada del semirreal una sola vez: una fusión, y no aprueba', () => {
    const funde: Arbitro = (c, p, vez) => {
      const r = repartoPerfecto(c, p);
      if (!c.nombre.startsWith('semirreal') || vez !== 4) return JSON.stringify(r);
      const letra = (id: string) => [...p.etiquetas].find(([, x]) => x === id)![0];
      const [a, b] = [letra('N10-T3'), letra('N10-T2')];
      r.G1 = [[a, b], ...r.G1.filter(e => !e.includes(a) && !e.includes(b))];
      return JSON.stringify(r);
    };
    const c = cuenta(tanda(funde));
    expect(c.porForma.repartir.distintos.fusiones).toBe(1);
    expect(c.fallos).toEqual([{ vez: 4, caso: consulta('semirreal').nombre, clase: 'fusión de distintos', tarjetas: ['N10-T3', 'N10-T2'] }]);
    expect(veredicto(c).veredicto).toBe('NO APRUEBA');
  });

  it('uno que separa el lugar del 10/12 en todas: 21 de 39 iguales fallan en cada vez, y no aprueba por la vara', () => {
    const separa: Arbitro = (c, p) => {
      const r = repartoPerfecto(c, p);
      if (c.nombre === 'NOR-11 del 10/12 · el lugar') r.G1 = p.grupos.get('G1')!.etiquetas.map(l => [l]);
      return JSON.stringify(r);
    };
    const c = cuenta(tanda(separa));
    expect(c.porForma.repartir.iguales).toEqual({ total: 390, aciertos: 180 });
    expect(c.porForma.repartir.distintos.fusiones).toBe(0);
    expect(c.fallos.filter(f => f.clase === 'separación de iguales')).toHaveLength(210);
    expect(veredicto(c).motivos).toEqual(['repartir: iguales 180 de 390 (46.2 %, la vara es el 90 %)']);
    // los flojos miran también repartir (director, 14/12, 14:25): los 21 pares del lugar, 0 de 10 cada uno
    expect(c.mismosFlojos).toHaveLength(21);
    expect(c.mismosFlojos.every(x => x.forma === 'repartir' && x.caso === 'NOR-11 del 10/12 · el lugar' && x.aciertos === 0 && x.de === REPETICIONES && x.par !== undefined)).toBe(true);
  });

  it('una respuesta ilegible: es un fallo del árbitro en su repetición, sus iguales no cuentan como acierto, y no aprueba', () => {
    const roto: Arbitro = (c, p, vez) => (c.nombre === 'NOR-11 del 10/12 · el lugar' && vez === 2 ? 'No sabría decirlo.' : perfecto(c, p, vez));
    const c = cuenta(tanda(roto));
    expect(c.llamadas).toEqual({ total: LLAMADAS, fallidas: 0, ilegibles: 1, motivos: { no_es_un_objeto_json: 1 } });
    expect(c.porForma.repartir.iguales).toEqual({ total: 390, aciertos: 369 });
    expect(c.porCaso.find(x => x.caso === 'NOR-11 del 10/12 · el lugar')!.respuestas[1]).toBe('vez 2: FALLO (no_es_un_objeto_json)');
    const v = veredicto(c);
    expect(v.veredicto).toBe('NO APRUEBA');
    expect(v.motivos).toContain('1 respuestas ilegibles del árbitro: sin ellas no se puede certificar el cero de fusiones');
  });

  it('una llamada fallida (red o tiempo) no es un suspenso: la pulsación NO CUENTA, aunque haya fusiones, y se cuenta aparte', () => {
    for (const motivo of MOTIVOS_DE_LLAMADA) {
      const r = tanda();
      r[13] = { vez: r[13].vez, forma: r[13].forma, nombre: r[13].nombre, ok: false, motivo };
      const c = cuenta(r);
      expect(c.llamadas, motivo).toEqual({ total: LLAMADAS, fallidas: 1, ilegibles: 0, motivos: { [motivo]: 1 } });
      expect(c.fallos.filter(f => f.clase === 'llamada fallida'), motivo).toHaveLength(1);
      expect(veredicto(c), motivo).toEqual({ veredicto: 'NO CUENTA: 1 llamadas fallidas, que no son del árbitro; se repite la pulsación', motivos: [] });
    }
  });

  it('colocar: decir el otro error conocido es fusión; «nuevo» donde era el mismo, separación', () => {
    const mal: Colocador = (esperado, p) => {
      const otro = [...p.etiquetas].find(([, id]) => id !== esperado);
      return JSON.stringify({ respuesta: esperado === 'nuevo' ? (otro ? otro[0] : 'nuevo') : 'nuevo' });
    };
    const c = cuenta(tanda(perfecto, mal));
    expect(c.porForma.colocar.distintos.fusiones).toBe(34 * REPETICIONES);
    expect(c.porForma.colocar.iguales).toEqual({ total: 19 * REPETICIONES, aciertos: 0 });
    expect(c.fallos.filter(f => f.clase === 'separación de iguales')).toHaveLength(19 * REPETICIONES);
    expect(c.mismosFlojos).toHaveLength(19);
    expect(c.mismosFlojos.every(x => x.forma === 'colocar')).toBe(true);
  });
});

describe('el lector', () => {
  const c = consulta('NOR-11 del 10/12 · el lugar');
  const p = prepararRepartir(c, 1, 0, SEMILLA);
  const bien = repartoPerfecto(c, p);
  const letras = p.grupos.get('G1')!.etiquetas;
  const motivo = (v: unknown) => { const l = leerReparto(typeof v === 'string' ? v : JSON.stringify(v), p); return l.ok ? 'ok' : l.motivo; };
  it('acepta el JSON con o sin valla de código', () => {
    expect(motivo(bien)).toBe('ok');
    expect(motivo('```json\n' + JSON.stringify(bien) + '\n```')).toBe('ok');
  });
  it('rechaza: texto alrededor, sin el grupo, un grupo de más, una tarjeta repetida, inexistente o que falta', () => {
    expect(motivo(`Aquí va: ${JSON.stringify(bien)}`)).toBe('no_es_un_objeto_json');
    expect(motivo({})).toBe('falta_un_grupo');
    expect(motivo({ ...bien, G2: [['A']] })).toBe('grupo_que_no_existe');
    expect(motivo({ G1: [letras, [letras[0]]] })).toBe('tarjeta_repetida');
    expect(motivo({ G1: [[...letras, 'Z']] })).toBe('tarjeta_de_otro_grupo_o_inexistente');
    expect(motivo({ G1: [letras.slice(1)] })).toBe('falta_una_tarjeta');
    expect(motivo({ G1: [[]] })).toBe('forma');
  });
  it('colocar: «nuevo» en cualquier caja, un error que existe, y nada más', () => {
    const q = prepararColocar(COLOCAR_POR_GRUPO[0], 1, 0, SEMILLA);
    expect(leerColocacion('{"respuesta": "Nuevo"}', q)).toEqual({ ok: true, valor: 'nuevo' });
    expect(leerColocacion('{"respuesta": "E1"}', q)).toEqual({ ok: true, valor: q.etiquetas.get('E1') });
    expect(leerColocacion('{"respuesta": "E9"}', q)).toEqual({ ok: false, motivo: 'error_que_no_existe' });
    expect(leerColocacion('E1', q)).toEqual({ ok: false, motivo: 'no_es_un_objeto_json_con_respuesta' });
  });
});

describe('la ruta', () => {
  const ruta = readFileSync('app/api/admin/medida-f130/arbitro/route.ts', 'utf8').replace(/\r\n/g, '\n');
  it('autoriza antes que nada; la semilla del reloj, antes de preparar; el ensayo, antes del modelo; una sola llamada al modelo', () => {
    const [autoriza, semilla, prepara, ensayo, modelo] = ['await autorizar(req)', 'const semilla = semillaDelReloj(Date.now());', 'prepararRepartir(c, vez, i, semilla)', "get('ensayo') === '1'", 'await conTope(callLLM('].map(s => ruta.indexOf(s));
    expect(autoriza).toBeGreaterThan(-1);
    expect([autoriza < semilla, semilla < prepara, prepara < ensayo, ensayo < modelo]).toEqual([true, true, true, true]);
    expect(ruta.split('callLLM(').length - 1).toBe(1);
  });
  it('un solo examen: los grupos y su colocar, con A5; sin enunciado ni forma en la URL; la semilla y la huella, en la salida y en el ensayo', () => {
    expect(ruta).toContain('REPARTIR_POR_GRUPO.forEach((c, i) => preguntas.push({ vez, p: prepararRepartir(c, vez, i, semilla) }));');
    expect(ruta).toContain('COLOCAR_POR_GRUPO.forEach((c, i) => preguntas.push({ vez, p: prepararColocar(c, vez, i, semilla) }));');
    expect(ruta).toContain('const cuenta = contar(REPARTIR_POR_GRUPO, COLOCAR_POR_GRUPO, respuestas);');
    for (const fuera of ["get('enunciado')", "get('forma')", "get('sondeo')", 'ENUNCIADOS', 'FORMAS']) expect(ruta.includes(fuera), fuera).toBe(false);
    expect(ruta).toContain('ENUNCIADO A5 (${HUELLA}), SEMILLA ${semilla}');
    expect(ruta).toContain("medida, ensayo: 'sin llamar al modelo', semilla,");
    expect(ruta).toContain('medida, semilla, cuando:');
    expect(ruta).toContain('mismosConMenosDeOcho: cuenta.mismosFlojos,');
    expect(ruta).toContain('aLaVez(preguntas,');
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
  it('en el registro de Vercel, una línea con cuentas y la semilla, nada del texto', () => {
    const logs = ruta.split('\n').filter(l => l.includes('console.'));
    expect(logs).toHaveLength(1);
    expect(logs[0]).toContain('console.log(`[arbitro] veces=${veces} | llamadas=');
    expect(logs[0]).toContain('| semilla=${semilla}');
    expect(logs[0]).not.toMatch(/texto|prompt|titulo|analizado|candidato/);
  });
});
