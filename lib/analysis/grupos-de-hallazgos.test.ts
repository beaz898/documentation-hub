import { readFileSync } from 'node:fs';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { extractSegments, joinSegments, stripSegmentationMarkers } from '@/lib/chunking';
import { agrupar, agruparSinTumbar, solas } from './grupos-de-hallazgos';
import { recordar } from './memoria-de-hallazgos';
import { normalize } from './normalize';
import { llegaElLado } from './regla-del-tramo';
import { prepararTexto } from './ubicar-cita';
import type { FinalAnalysis } from './tipos-del-analisis-publicado';

/**
 * LOS GRUPOS DE PROSA, FASE 1 (director, 08/12/2026). La prueba obligada: las 16 tarjetas de NOR-10 del 07/12 (copia
 * de la pantalla del modal con la memoria, citas literales) dan 10 grupos, uno de siete (1, 2, 3, 7, 10, 13 y 16, las
 * del §2.1) y nueve de una. Ningún par de las 16 es «el mismo» (la identidad, dos lados): nueve llegan en un solo lado.
 */
type Contradiccion = FinalAnalysis['discrepancies'][number];
const DOC = 'nor-10';
const C12 = 'cli-12';
const C13 = 'cli-13';
let NOR = '';
let CANDIDATOS = new Map<string, string>();
beforeAll(async () => {
  const texto = async (n: string) => stripSegmentationMarkers(joinSegments(await extractSegments(readFileSync(`corpus-pruebas/${n}`), n)));
  NOR = await texto('NOR-10_protocolo-esterilizacion-instrumental.docx');
  CANDIDATOS = new Map([[C12, await texto('CLI-12_manual-calidad-clinica.docx')], [C13, await texto('CLI-13_instrucciones-clinicas-residuos.docx')]]);
}, 60_000);

const AUTOCLAVE = 'la decisión de retirar del servicio un autoclave que no supere un control biológico— no es delegable y recae siempre sobre esta figura';
const RESPONSABLE_CLI = 'El responsable último de la esterilización del instrumental en cada clínica es el Coordinador de Calidad del centro, no el Director Clínico';
const t = (n: number, cand: string, nuevo: string, existente: string, extra: Partial<Contradiccion> = {}): Contradiccion => ({
  topic: `T${n}`, newDocSays: nuevo, existingDocSays: existente, existingDocumentId: cand,
  existingDocument: cand === C12 ? 'CLI-12_manual-calidad-clinica.docx' : 'CLI-13_instrucciones-clinicas-residuos.docx', confirmedBy: 'juicio', ...extra,
});
const LAS_16: Contradiccion[] = [
  t(1, C12, 'El responsable último del cumplimiento de este protocolo en cada centro es el Director Clínico de la clínica correspondiente', RESPONSABLE_CLI),
  t(2, C12, AUTOCLAVE, 'quien decide, con criterio técnico y sin necesidad de validación adicional del Director Clínico, la retirada de servicio de un autoclave que no supere un control biológico'),
  t(3, C12, 'incluida la firma de los registros de auditoría trimestral', 'quien firma los registros de auditoría trimestral del área'),
  t(4, C12, 'El control biológico del autoclave se realiza semanalmente, todos los lunes a primera hora', 'El control biológico del autoclave se realiza con periodicidad mensual, el primer día laborable de cada mes'),
  t(5, C12, 'mantiene su esterilidad durante un máximo de 6 meses desde la fecha de esterilización impresa en la etiqueta', 'el material esterilizado y envasado se considera válido durante un periodo máximo de 12 meses desde su esterilización'),
  t(6, C12, 'El Director Clínico designa a una persona de referencia por clínica, habitualmente el propio Director Clínico o el Coordinador de Calidad, como interlocutor único ante una inspección', 'el Coordinador de Calidad del centro actúa como interlocutor de referencia junto con el Director Clínico'),
  t(7, C12, 'quien autoriza cualquier excepción documentada al procedimiento', 'autoriza cualquier excepción documentada al protocolo de esterilización'),
  t(8, C12, 'formado por los Directores Clínicos de las tres clínicas y el Coordinador de Calidad Central', 'El comité de calidad de la red está formado por los tres Coordinadores de Calidad de las clínicas y un responsable de Dirección de Operaciones'),
  t(9, C13, 'que se rige por el protocolo NOR-04 de gestión de residuos sanitarios', 'lo establecido en el protocolo NOR-11 de gestión de residuos sanitarios'),
  t(10, C12, AUTOCLAVE, 'prevalece el criterio del Coordinador de Calidad en las materias descritas en el apartado 3.1, sin perjuicio'),
  t(11, C12, 'con un objetivo interno de red del 98 % o superior', 'con un objetivo interno de red del 100 %'),
  t(12, C12, 'el autoclave se retira inmediatamente de servicio, se notifica al Director Clínico', 'activa de forma automática una auditoría extraordinaria del área'),
  t(13, C12, AUTOCLAVE, 'El Coordinador de Calidad es quien autoriza cualquier excepción documentada al protocolo de esterilización, quien firma los registros de auditoría trimestral del área y quien decide'),
  t(14, C12, 'figura que puede recaer en el propio Director Clínico o en otro profesional designado por él', 'nunca por el Director Clínico del propio centro, precisamente para mantener la separación de funciones descrita en el apartado 3.1'),
  t(15, C12, 'capacidad de reconstruir, para cada paquete esterilizado, el ciclo concreto de autoclave', 'capacidad de reconstruir, para cualquier proceso crítico, la secuencia completa de decisiones y ejecuciones'),
  t(16, C12, AUTOCLAVE, `${RESPONSABLE_CLI}.`),
];

let n = 0;
const nuevoId = () => `g${++n}`;
const correr = (d: Contradiccion[], candidatos = CANDIDATOS) => agrupar({ discrepancias: d, analizado: NOR, candidatos, nuevoId });
/** Los grupos como listas de números de tarjeta (por el `topic` T<n>), en el orden de su primera tarjeta. */
const particion = (d: Contradiccion[]) => {
  const m = new Map<string, number[]>();
  for (const x of d) if (x.grupo) m.set(x.grupo.id, [...(m.get(x.grupo.id) ?? []), Number(x.topic.slice(1))]);
  return [...m.values()];
};
const SIETE = [1, 2, 3, 7, 10, 13, 16];
const NUEVE = [[4], [5], [6], [8], [9], [11], [12], [14], [15]];

describe('la prueba obligada: las 16 de NOR-10 del 07/12', () => {
  it('10 grupos: uno de siete (1, 2, 3, 7, 10, 13 y 16) y nueve de una; mayor 7, ninguna suelta por no poder compararse', () => {
    const r = correr(LAS_16);
    expect(particion(r.discrepancies)).toEqual([SIETE, ...NUEVE]);
    expect({ tarjetas: r.tarjetas, grupos: r.grupos, mayor: r.mayor }).toEqual({ tarjetas: 16, grupos: 10, mayor: 7 });
    expect(r.contadores).toEqual({ 'grupos.sueltas_sin_comparar': 0, 'grupos.ids_heredados': 0 });
  });

  it('ninguna tarjeta se quita, se funde ni cambia de sitio: sólo gana el campo grupo', () => {
    const r = correr(LAS_16);
    expect(r.discrepancies.map(({ grupo: _g, ...d }) => d)).toEqual(LAS_16);
  });

  it('las 16 de NOR-10 dan 16, también con la opción C (11/12): ningún par llega en los dos lados, y nada se funde por la corta', () => {
    const m = recordar({ nuevas: [], memoria: [{ creado: '2026-12-07T21:56:00.000Z', discrepancias: LAS_16 }], documento: DOC, analizado: NOR, candidatos: CANDIDATOS, ahora: '2026-12-08T09:00:00.000Z' });
    expect(m.discrepancies).toHaveLength(16);
    expect(m.contadores['memoria.fundidos_por_cita_corta']).toBe(0);
    // Y con los puentes de la memoria (un problema no se parte solo, 11/12): no hay ninguno, y los grupos son los de hoy.
    expect(m.puentes).toEqual([]);
    expect(particion(correr(m.discrepancies).discrepancies)).toEqual([SIETE, ...NUEVE]);
  });

  it('el grupo no depende de los descartes: con la mitad tachadas, los mismos grupos', () => {
    const tachadas = LAS_16.map((d, i) => (i % 2 ? { ...d, dismissed: true } : d));
    expect(particion(correr(tachadas).discrepancies)).toEqual([SIETE, ...NUEVE]);
  });
});

describe('quién se compara con quién', () => {
  it('sólo con el mismo candidato: la frase del autoclave contra CLI-13 no entra en el grupo de siete', () => {
    const otra = t(17, C13, AUTOCLAVE, 'lo establecido en el protocolo NOR-11 de gestión de residuos sanitarios');
    const g = particion(correr([...LAS_16, otra]).discrepancies);
    expect(g[0]).toEqual(SIETE);
    expect(g).toContainEqual([9, 17]);
  });

  it('la frase del analizado que ya no está (texto editado) deja la tarjeta sola aunque el candidato sea el del grupo', () => {
    const r = correr([LAS_16[0], t(17, C12, 'una frase del analizado que el usuario ha cambiado y que ya no está en el protocolo', RESPONSABLE_CLI)]);
    expect(particion(r.discrepancies)).toEqual([[1], [17]]);
    expect(r.contadores['grupos.sueltas_sin_comparar']).toBe(1);
  });

  it('una cita que ya no está en el texto (editado) deja la tarjeta sola', () => {
    const r = correr([LAS_16[1], t(17, C12, AUTOCLAVE, 'una frase que no está en el manual de calidad de la clínica, de ninguna forma')]);
    expect(particion(r.discrepancies)).toEqual([[2], [17]]);
    expect(r.contadores['grupos.sueltas_sin_comparar']).toBe(1);
  });

  it('sin el texto del candidato, sola', () => {
    const r = correr([LAS_16[1], LAS_16[9]], new Map());
    expect(particion(r.discrepancies)).toEqual([[2], [10]]);
    expect(r.contadores['grupos.sueltas_sin_comparar']).toBe(2);
  });

  it('las filas de tabla quedan fuera: sin grupo, con su groupId, y no cuentan como tarjeta', () => {
    const fila = { ...t(17, C12, AUTOCLAVE, RESPONSABLE_CLI), origen: 'diff_tabular' as const, groupId: 'tabla-1' };
    const r = correr([LAS_16[0], fila, LAS_16[15]]);
    expect(r.discrepancies[1]).toEqual(fila);
    expect(particion(r.discrepancies)).toEqual([[1, 16]]);
    expect(r.tarjetas).toBe(2);
  });
});

describe('las citas cortas en los grupos (director, 10/12/2026, opción B): 20 a 39, enteras dentro de la otra', () => {
  // T2: el autoclave (largo) ↔ «quien decide, con criterio técnico y sin necesidad… control biológico» (largo).
  const DECIDE = LAS_16[1].existingDocSays;
  const ESTERILIDAD = LAS_16[4].newDocSays;   // una frase del analizado sin relación con T2
  const CONTROL = LAS_16[3].newDocSays;       // otra, también sin relación
  const CORTA_DECIDE = 'quien decide, con criterio técnico';
  const CORTA_AUTOCLAVE = 'retirar del servicio un autoclave';
  /** El prefijo de DECIDE que mide `n` caracteres normalizados. */
  const prefijo = (n: number) => {
    for (let k = 1; k <= DECIDE.length; k++) if (normalize(DECIDE.slice(0, k)).length === n && !/\s$/.test(DECIDE.slice(0, k))) return DECIDE.slice(0, k);
    throw new Error(`sin prefijo de ${n}`);
  };

  it('los casos miden lo que dicen: cortas de 20 a 39, y los bordes en 19 y 20', () => {
    for (const c of [CORTA_DECIDE, CORTA_AUTOCLAVE]) expect(normalize(c).length).toBeGreaterThanOrEqual(20);
    for (const c of [CORTA_DECIDE, CORTA_AUTOCLAVE]) expect(normalize(c).length).toBeLessThan(40);
    expect([normalize(prefijo(19)).length, normalize(prefijo(20)).length]).toEqual([19, 20]);
    expect(normalize(AUTOCLAVE)).toContain(normalize(CORTA_AUTOCLAVE));
    expect(normalize(DECIDE).startsWith(normalize(CORTA_DECIDE))).toBe(true);
  });

  it('CORTA DENTRO DE LARGA, en los dos lados: une, y por el analizado comparte la frase de la larga', () => {
    const r = correr([LAS_16[1], t(17, C12, CORTA_AUTOCLAVE, CORTA_DECIDE)]);
    expect(particion(r.discrepancies)).toEqual([[2, 17]]);
    expect(r.contadores['grupos.sueltas_sin_comparar']).toBe(0);
    expect(r.discrepancies[1].grupo?.frase).toBe(r.discrepancies[0].grupo?.frase);
  });

  it('UN LADO CORTO CONTENIDO Y EL OTRO SIN RELACIÓN: une (basta un lado, como con las largas), y la frase no es la misma', () => {
    const r = correr([LAS_16[1], t(17, C12, ESTERILIDAD, CORTA_DECIDE)]);
    expect(particion(r.discrepancies)).toEqual([[2, 17]]);
    expect(r.discrepancies[1].grupo?.frase).not.toBe(r.discrepancies[0].grupo?.frase);
  });

  it('CORTA IGUAL A CORTA: une', () => {
    const r = correr([t(17, C12, ESTERILIDAD, CORTA_DECIDE), t(18, C12, CONTROL, CORTA_DECIDE)]);
    expect(particion(r.discrepancies)).toEqual([[17, 18]]);
  });

  it('CORTA QUE COMPARTE TEXTO PERO NO ESTÁ ENTERA DENTRO: no une (con 40 o más, el 40 % sí la uniría)', () => {
    const texto = CANDIDATOS.get(C12)!;
    const k = texto.indexOf(DECIDE);
    expect(k).toBeGreaterThanOrEqual(0);
    const a_caballo = texto.slice(k + DECIDE.length - 15, k + DECIDE.length + 15).trim();
    expect(normalize(a_caballo).length).toBeGreaterThanOrEqual(20);
    expect(normalize(a_caballo).length).toBeLessThan(40);
    expect(normalize(DECIDE)).not.toContain(normalize(a_caballo));
    const r = correr([LAS_16[1], t(17, C12, ESTERILIDAD, a_caballo)]);
    expect(particion(r.discrepancies)).toEqual([[2], [17]]);
    expect(r.contadores['grupos.sueltas_sin_comparar']).toBe(0);
  });

  it('EL BORDE: 20 caracteres une; 19, suelta', () => {
    const con20 = correr([LAS_16[1], t(17, C12, ESTERILIDAD, prefijo(20))]);
    expect(particion(con20.discrepancies)).toEqual([[2, 17]]);
    const con19 = correr([LAS_16[1], t(17, C12, ESTERILIDAD, prefijo(19))]);
    expect(particion(con19.discrepancies)).toEqual([[2], [17]]);
    expect(con19.contadores['grupos.sueltas_sin_comparar']).toBe(1);
  });

  it('la regla sola, sin los grupos alrededor: entera dentro con 19 no une, con 20 sí; compartir el 99 % con 39, no', () => {
    expect(llegaElLado({ porcentaje: 1, igual: false, corta: 19 })).toBe(false);
    expect(llegaElLado({ porcentaje: 1, igual: false, corta: 20 })).toBe(true);
    expect(llegaElLado({ porcentaje: 0.99, igual: false, corta: 39 })).toBe(false);
    expect(llegaElLado({ porcentaje: 0.4, igual: false, corta: 40 })).toBe(true);
    expect(llegaElLado({ porcentaje: 0.39, igual: false, corta: 40 })).toBe(false);
  });

  it('OPCIÓN C (11/12): la memoria funde la corta entera dentro de la larga en los dos lados, y se queda la larga', () => {
    const corta = t(17, C12, CORTA_AUTOCLAVE, CORTA_DECIDE);
    const m = recordar({ nuevas: [], memoria: [{ creado: '2026-12-07T21:56:00.000Z', discrepancias: [corta, LAS_16[1]] }], documento: DOC, analizado: NOR, candidatos: CANDIDATOS, ahora: '2026-12-08T09:00:00.000Z' });
    expect(m.discrepancies.map(d => d.topic)).toEqual(['T2']);
    expect(m.contadores['memoria.fundidos_por_cita_corta']).toBe(1);
  });
});

describe('fase 2a: el sitio y la frase', () => {
  /** El sitio medido aparte: dónde empieza la cita en el texto normalizado de NOR-10. */
  const sitioDe = (cita: string) => prepararTexto(NOR).texto.indexOf(normalize(cita));
  const porTopic = (d: Contradiccion[]) => new Map(d.map(x => [x.topic, x.grupo]));

  it('sitio: el menor de las citas del analizado del grupo, el mismo en todas sus tarjetas, en cualquier orden de la lista', () => {
    for (const lista of [LAS_16, [...LAS_16].reverse()]) {
      const r = correr(lista);
      const porGrupo = new Map<string, Contradiccion[]>();
      for (const d of r.discrepancies) porGrupo.set(d.grupo!.id, [...(porGrupo.get(d.grupo!.id) ?? []), d]);
      for (const g of porGrupo.values()) {
        const esperado = Math.min(...g.map(d => sitioDe(d.newDocSays)));
        expect(esperado).toBeGreaterThanOrEqual(0);
        for (const d of g) expect(d.grupo!.sitio).toBe(esperado);
      }
    }
  });

  it('frase: el grupo de siete tiene cuatro; las cuatro del autoclave comparten una; 1 y 16, que llegan por el candidato, no', () => {
    const r = correr(LAS_16);
    const f = (n: number) => r.discrepancies[n - 1].grupo!.frase;
    expect([f(10), f(13), f(16)]).toEqual([f(2), f(2), f(2)]);
    expect(new Set(SIETE.map(f)).size).toBe(4);
    expect(f(1)).not.toBe(f(16));
    for (const [n] of NUEVE) expect(f(n)).toBe(0);
  });

  it('las frases se numeran por su sitio en el documento, no por el orden de la lista', () => {
    const r = correr([...LAS_16].reverse());
    const f = (n: number) => porTopic(r.discrepancies).get(`T${n}`)!.frase;
    const enElDocumento = [1, 2, 3, 7].sort((x, y) => sitioDe(LAS_16[x - 1].newDocSays) - sitioDe(LAS_16[y - 1].newDocSays));
    expect(enElDocumento.map(f)).toEqual([0, 1, 2, 3]);
    const lugar = (d: Contradiccion[]) => new Map(d.map(x => [x.topic, [x.grupo!.sitio, x.grupo!.frase]]));
    expect(lugar(r.discrepancies)).toEqual(lugar(correr(LAS_16).discrepancies));
  });

  it('una cita que aparece dos veces en el analizado: el sitio es el de la primera aparición', () => {
    const frase = 'esta frase aparece dos veces en el documento analizado, al principio y al final';
    const analizado = `${frase}. ${'relleno sin importancia. '.repeat(20)}${frase}.`;
    const r = agrupar({ discrepancias: [t(17, C12, frase, RESPONSABLE_CLI)], analizado, candidatos: new Map(), nuevoId });
    expect(r.discrepancies[0].grupo!.sitio).toBe(0);
  });

  it('sin la cita del analizado en el texto, sin sitio; con ella, aunque el candidato no tenga texto, con sitio', () => {
    const editada = t(17, C12, 'una frase del analizado que el usuario ha cambiado y que ya no está en el protocolo', RESPONSABLE_CLI);
    expect(correr([editada]).discrepancies[0].grupo).toEqual({ id: expect.any(String), titulo: 'T17', frase: 0 });
    expect(correr([LAS_16[1]], new Map()).discrepancies[0].grupo).toEqual({ id: expect.any(String), titulo: 'T2', sitio: sitioDe(AUTOCLAVE), frase: 0 });
  });
});

describe('el id y el título no cambian entre pasadas mientras siga la tarjeta más antigua', () => {
  const con = (d: Contradiccion, desde: string): Contradiccion => ({ ...d, memoria: { encontradaPorElJuez: false, desde } });

  it('el título es el de la más antigua por memoria.desde, no el de la primera de la lista', () => {
    const d = LAS_16.map(x => con(x, '2026-12-05T00:00:00.000Z'));
    d[12] = con(LAS_16[12], '2026-12-02T10:36:00.000Z');
    const r = correr(d);
    expect(r.discrepancies[0].grupo!.titulo).toBe('T13');
    expect(r.discrepancies[3].grupo!.titulo).toBe('T4');
  });

  it('a igual fecha, la primera de la lista', () => {
    const r = correr(LAS_16.map(x => con(x, '2026-12-05T00:00:00.000Z')));
    expect(r.discrepancies[15].grupo!.titulo).toBe('T1');
  });

  it('segunda pasada, en otro orden: la memoria trae el grupo guardado y los diez ids se heredan; los títulos, también', () => {
    const primera = correr(LAS_16.map((x, i) => con(x, `2026-12-0${1 + (i % 8)}T00:00:00.000Z`))).discrepancies;
    const segunda = correr([...primera].reverse());
    expect(segunda.contadores['grupos.ids_heredados']).toBe(10);
    const de = (d: Contradiccion[]) => new Map(d.map(x => [x.topic, x.grupo]));
    expect(de(segunda.discrepancies)).toEqual(de(primera));
  });

  // Hasta el 11/12 un grupo se podía partir (y la otra parte estrenaba id). Desde «un problema no se parte solo»
  // (director, 11/12), dos que traen el mismo problema guardado siguen juntas aunque por sus citas no lleguen.
  it('dos que traen el mismo problema guardado siguen en él, aunque por sus citas no lleguen; sin id guardado, separadas', () => {
    const a = { ...con(LAS_16[0], '2026-12-02T00:00:00.000Z'), grupo: { id: 'viejo', titulo: 'T1' } };
    const b = { ...con(LAS_16[3], '2026-12-01T00:00:00.000Z'), grupo: { id: 'viejo', titulo: 'T1' } };
    const r = correr([a, b]);
    expect(r.discrepancies.map(d => d.grupo!.id)).toEqual(['viejo', 'viejo']);
    expect([r.grupos, r.contadores['grupos.ids_heredados']]).toEqual([1, 1]);
    const sinId = correr([con(LAS_16[0], '2026-12-02T00:00:00.000Z'), con(LAS_16[3], '2026-12-01T00:00:00.000Z')]);
    expect(sinId.grupos).toBe(2);
  });
});

describe('no tumba, y el registro sólo lleva números', () => {
  const analisis = (d: Contradiccion[]) => ({ discrepancies: d, pipelineCounters: {} }) as unknown as FinalAnalysis;
  afterEach(() => vi.restoreAllMocks());

  it('bien: la línea [grupos] con cinco números y nada del texto; grupos.fallo 0', async () => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});
    const r = await agruparSinTumbar(analisis(LAS_16), { analizado: NOR, leerCandidatos: async () => CANDIDATOS, nuevoId });
    expect(log.mock.calls.map(c => c[0])).toEqual(['[grupos] tarjetas=16 | grupos=10 | mayor=7 | sueltas_sin_comparar=0 | ids_heredados=0']);
    expect(r.pipelineCounters).toEqual({ 'grupos.sueltas_sin_comparar': 0, 'grupos.ids_heredados': 0, 'grupos.fallo': 0 });
  });

  it('si la lectura falla, cada tarjeta va sola, con grupos.fallo 1 y sin el mensaje del error', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const r = await agruparSinTumbar(analisis(LAS_16), { analizado: NOR, leerCandidatos: async () => { throw new TypeError(LAS_16[0].newDocSays); }, nuevoId });
    expect(particion(r.discrepancies)).toHaveLength(16);
    expect(r.pipelineCounters).toEqual({ 'grupos.fallo': 1 });
    expect(warn.mock.calls.map(c => c[0])).toEqual(['[grupos] falló (TypeError): cada tarjeta va sola']);
  });

  it('solas: conserva el id que trae si no está repetido; las filas de tabla, sin tocar', () => {
    const fila = { ...LAS_16[0], origen: 'diff_tabular' as const };
    const r = solas([{ ...LAS_16[0], grupo: { id: 'a', titulo: 'x' } }, { ...LAS_16[1], grupo: { id: 'a', titulo: 'x' } }, fila], () => 'nuevo');
    expect(r.map(d => d.grupo?.id)).toEqual(['a', 'nuevo', undefined]);
    expect(r[0].grupo).toEqual({ id: 'a', titulo: 'T1', frase: 0 });
  });
});

describe('el cableado (se lee el código)', () => {
  const ruta = readFileSync('app/api/analyze-v2/route.ts', 'utf8');
  const pos = (s: string) => { const i = ruta.indexOf(s); expect(i, s).toBeGreaterThan(-1); return i; };

  it('después de la memoria y antes del portero, de los descartes y del guardado (que guarda lo agrupado)', () => {
    // 21/12 (3c): con lo traído que no pasa por la memoria juntado delante (`lo-ya-comparado.test.ts`).
    const grupos = pos('const analysis = await agruparSinTumbar(juntarLoTraido(recordado, loTraido.aLaVista), {');
    expect(pos('const recordado = await recordarSinTumbar(delPipeline, {')).toBeLessThan(grupos);
    for (const despues of ['= problemasDelAnalisis(analysis);', 'const marcado = await marcarSinTumbar(', 'const saveResult = await saveAnalysisResult(']) {
      expect(pos(despues)).toBeGreaterThan(grupos);
    }
  });

  it('sólo el rápido: ni el pipeline ni el worker lo conocen', () => {
    expect(readFileSync('lib/analysis/pipeline.ts', 'utf8')).not.toContain('grupos-de-hallazgos');
    expect(readFileSync('worker/src/index.ts', 'utf8')).not.toContain('agrupar');
  });
});
