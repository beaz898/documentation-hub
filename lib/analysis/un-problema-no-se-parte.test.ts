import { readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { extractSegments, joinSegments, stripSegmentationMarkers } from '@/lib/chunking';
import { agrupar, agruparSinTumbar } from './grupos-de-hallazgos';
import { recordar, recordarSinTumbar, type PasadaRecordada } from './memoria-de-hallazgos';
import { posicionDeLaCita, preparar } from './posicion-de-las-citas';
import type { FinalAnalysis } from './tipos-del-analisis-publicado';

/**
 * UN PROBLEMA NO SE PARTE SOLO (director, 11/12/2026). El caso de producción, NOR-11 a las 13:28 del 11/12: la memoria
 * se quedó con las dos variantes más largas del lugar, de pasadas viejas (L1 y L2, abajo), y fundió en ellas las que
 * las unían. Entre L1 y L2 ningún lado llega (el 39,8 % en el analizado y el 35,0 % en el candidato, normalizados), y
 * `agrupar` partió el lugar en dos. Citas literales de la lista de pantalla del 11/12 y de SQL_CHG_15 (10/12, 20:39),
 * sobre los textos de corpus-pruebas/.
 */
type Contradiccion = FinalAnalysis['discrepancies'][number];
const N11 = 'nor-11';
const N10 = 'nor-10';
const C12 = 'cli-12';
const C13 = 'cli-13';

const N70 = 'en un punto de retirada centralizado, ubicado en la clínica de Chamberí';
const N67 = 'un punto de retirada centralizado, ubicado en la clínica de Chamberí';
const N57 = 'ubicado en la clínica de Chamberí, desde donde se coordina';
const N33 = 'ubicado en la clínica de Chamberí';
const R103 = 'El punto de retirada centralizado para las tres clínicas de la red se encuentra en la clínica de Retiro';
const R112 = 'se encuentra en la clínica de Retiro, que es el centro de referencia logística de residuos sanitarios de Dentavia';
const S = 'se encuentra en la clínica de Retiro';
const NEGRO = 'se depositan en el contenedor negro habilitado en cada gabinete';
const QUINTO = 'El Coordinador de Calidad de cada clínica revisa trimestralmente el cumplimiento de los criterios descritos en este apartado mediante observación directa del área de almacenamiento intermedio y de los gabinetes';
const ETIQUETA = 'la fecha de apertura del contenedor y el código de residuo aplicable';

const t = (topic: string, cand: string, nuevo: string, existente: string, desde: string): Contradiccion => ({
  topic, newDocSays: nuevo, existingDocSays: existente, existingDocumentId: cand,
  existingDocument: cand === C12 ? 'CLI-12_manual-calidad-clinica.docx' : 'CLI-13_instrucciones-clinicas-residuos.docx',
  confirmedBy: 'juicio', confidence: 'alta', memoria: { encontradaPorElJuez: false, desde },
} as Contradiccion);

const D = '2026-10-26T12:30:00.000Z';
/** Las 16 de NOR-11 del 10/12 (20:39), en su orden. */
const DEL_10_12 = (): Contradiccion[] => [
  t('T1', C13, 'los contenedores de residuos del grupo III no pueden permanecer en el área de almacenamiento intermedio más de 72 horas desde el momento en que se cierran',
    'ningún contenedor de residuos del grupo III debe permanecer en el almacén intermedio más de 7 días naturales desde que se cierra', D),
  t('T2', C13, N70, R103, D),
  t('T3', C13, 'que se depositan en bolsa de color amarillo dentro del contenedor correspondiente de cada gabinete', NEGRO, D),
  t('T4', C13, 'se depositan siempre en el contenedor o bolsa de color amarillo', NEGRO, D),
  t('T5', C13, N33, S, D),
  t('T6', C13, 'En ningún caso se depositan en el contenedor negro de zona común', NEGRO, D),
  t('T7', C12, QUINTO, 'Las auditorías internas las realiza siempre personal ajeno al área auditada, habitualmente el Coordinador de Calidad de otra clínica de la red, para garantizar independencia de criterio.', D),
  t('T8', C13, N67, S, D),
  t('T9', C13, N33, R103, D),
  t('T10', C12, QUINTO, 'El Coordinador de Calidad de la propia clínica participa en la auditoría como interlocutor, pero no como auditor de su propia área', D),
  t('T11', C12, 'con independencia de la experiencia previa acreditada en otro centro sanitario',
    'su expediente formativo individual le acompaña íntegramente, y el Coordinador de Calidad de la clínica de destino revisa si la formación recibida sigue siendo válida', D),
  t('T12', C13, N70, S, D),
  t('T13', C13, N57, R112, D),
  t('T14', C13, 'se depositan en bolsa de color amarillo', NEGRO, D),
  t('T15', C13, N33, R112, D),
  t('T16', C13, ETIQUETA, 'basta con mirar la fecha escrita en la etiqueta del contenedor al colocarlo en el almacén y comparar con la fecha de hoy', D),
];
/** Las dos variantes largas del lugar, de pasadas más viejas (las que salieron en pantalla el 11/12). */
const L1 = () => t('L1', C13, 'El gestor autorizado recoge los residuos de las tres clínicas en un punto de retirada centralizado, ubicado en la clínica de Chamberí', R103, '2026-10-20T10:00:00.000Z');
const L2 = () => t('L2', C13, 'ubicado en la clínica de Chamberí, desde donde se coordina y documenta el transporte', R112, '2026-10-21T10:00:00.000Z');
/** La nueva del juez del 11/12, 13:28: comparte la cita del analizado con T16. */
const ETIQUETA_NUEVA = () => ({ ...t('Etiqueta, cierre', C13, ETIQUETA, 'lo que cuenta es la fecha de cierre, no el volumen de contenido', ''), memoria: undefined }) as Contradiccion;

let TEXTOS = new Map<string, string>();
beforeAll(async () => {
  const texto = async (n: string) => stripSegmentationMarkers(joinSegments(await extractSegments(readFileSync(`corpus-pruebas/${n}`), n)));
  TEXTOS = new Map([
    [N11, await texto('NOR-11_gestion-de-residuos-sanitarios.docx')],
    [C12, await texto('CLI-12_manual-calidad-clinica.docx')],
    [C13, await texto('CLI-13_instrucciones-clinicas-residuos.docx')],
    [N10, await texto('NOR-10_protocolo-esterilizacion-instrumental.docx')],
  ]);
}, 60_000);

const candidatos = () => new Map([[C12, TEXTOS.get(C12)!], [C13, TEXTOS.get(C13)!]]);
const conPosicion = (lista: Contradiccion[]) => {
  const pa = preparar({ texto: TEXTOS.get(N11)!, trozos: [] });
  return lista.map(d => ({ ...d, posicion: { nuevo: posicionDeLaCita(pa, d.newDocSays), existente: posicionDeLaCita(preparar({ texto: TEXTOS.get(d.existingDocumentId!)!, trozos: [] }), d.existingDocSays) } }));
};
let k = 0;
const nuevoId = () => `n${++k}`;
const agruparCon = (d: Contradiccion[], puentes?: Contradiccion[]) =>
  agrupar({ discrepancias: d, analizado: TEXTOS.get(N11)!, candidatos: candidatos(), nuevoId, puentes });
/** La pasada como la guarda el producto, con sus grupos (ids g1, g2…). */
const guardada = (lista: Contradiccion[]) => {
  let g = 0;
  return agrupar({ discrepancias: conPosicion(lista), analizado: TEXTOS.get(N11)!, candidatos: candidatos(), nuevoId: () => `g${++g}` }).discrepancies;
};
const sinGrupo = (lista: Contradiccion[]) => lista.map(({ grupo: _g, ...d }) => d as Contradiccion);
const correr = (memoria: PasadaRecordada[], nuevas: Contradiccion[] = []) =>
  recordar({ nuevas, memoria, documento: N11, analizado: TEXTOS.get(N11)!, candidatos: candidatos(), ahora: '2026-12-11T12:28:00.000Z' });
const delLugar = (g: ReturnType<typeof agrupar>) => new Set(g.discrepancies.filter(d => d.topic === 'L1' || d.topic === 'L2').map(d => d.grupo!.id));

describe('el caso de producción: NOR-11, 11/12 (13:28)', () => {
  // La memoria: la pasada del 10/12 (la más reciente) y, detrás, una más vieja con L1 y L2.
  const memoria = (conIds: boolean): PasadaRecordada[] => [
    { creado: '2026-12-10T19:39:00.000Z', discrepancias: conIds ? guardada(DEL_10_12()) : sinGrupo(conPosicion(DEL_10_12())) },
    { creado: '2026-10-21T10:00:00.000Z', discrepancias: conIds ? guardada([L1(), L2()]) : sinGrupo(conPosicion([L1(), L2()])) },
  ];

  it('la memoria se queda con L1 y L2, que entre sí no llegan, y funde en ellas las que las unían', () => {
    const r = correr(memoria(false), [ETIQUETA_NUEVA()]);
    expect(r.discrepancies.map(d => d.topic)).toEqual(['T1', 'L1', 'T3', 'T4', 'T6', 'T7', 'T10', 'T11', 'L2', 'T16', 'Etiqueta, cierre']);
    expect(r.puentes.map(d => d.topic).sort()).toEqual(['T12', 'T13', 'T14', 'T15', 'T2', 'T5', 'T8', 'T9']);
  });

  it('sin ids guardados: con los puentes, el lugar es UN problema con dos líneas; sin ellos se partía (lo que pasó)', () => {
    const r = correr(memoria(false), [ETIQUETA_NUEVA()]);
    const con = agruparCon(r.discrepancies, r.puentes);
    expect(delLugar(con).size).toBe(1);
    expect([con.tarjetas, con.grupos, con.mayor, con.contadores['grupos.sueltas_sin_comparar']]).toEqual([11, 6, 3, 0]);
    const sin = agruparCon(r.discrepancies);
    expect(delLugar(sin).size).toBe(2);
    expect(sin.grupos).toBe(7);
  });

  it('con los ids guardados (como en producción): un problema, y el id del lugar es el que traía', () => {
    const r = correr(memoria(true), [ETIQUETA_NUEVA()]);
    const g = agruparCon(r.discrepancies, r.puentes);
    expect([g.tarjetas, g.grupos, g.mayor]).toEqual([11, 6, 3]);
    expect(delLugar(g).size).toBe(1);
    // Sin los puentes también: basta el id guardado. Y los seis ids se heredan, ninguno nuevo.
    expect(agruparCon(r.discrepancies).grupos).toBe(6);
    expect(g.contadores['grupos.ids_heredados']).toBe(6);
  });

  it('los puentes no se enseñan ni se cuentan: ni tarjetas, ni sueltas, ni el mayor', () => {
    const r = correr(memoria(false), [ETIQUETA_NUEVA()]);
    const g = agruparCon(r.discrepancies, [...r.puentes, { ...t('sin texto', C13, 'esta frase no está en ningún texto del corpus', S, D) }]);
    expect(g.discrepancies).toHaveLength(11);
    expect(g.contadores['grupos.sueltas_sin_comparar']).toBe(0);
  });
});

describe('la pasada siguiente, cuando los puentes ya no están', () => {
  it('con sólo L1 y L2 recordadas, siguen en un problema por el id guardado; sin él, dos', () => {
    const primera = correr([
      { creado: '2026-12-10T19:39:00.000Z', discrepancias: guardada(DEL_10_12()) },
      { creado: '2026-10-21T10:00:00.000Z', discrepancias: guardada([L1(), L2()]) },
    ], [ETIQUETA_NUEVA()]);
    const guardadaHoy = agruparCon(primera.discrepancies, primera.puentes).discrepancies;
    const lugar = guardadaHoy.filter(d => d.topic === 'L1' || d.topic === 'L2');
    const r = correr([{ creado: '2026-12-11T12:28:00.000Z', discrepancias: lugar }]);
    expect(r.discrepancies.map(d => d.topic)).toEqual(['L1', 'L2']);
    expect(r.puentes).toEqual([]);
    expect(delLugar(agruparCon(r.discrepancies, r.puentes)).size).toBe(1);
    expect(delLugar(agruparCon(sinGrupo(r.discrepancies))).size).toBe(2);
  });
});

describe('lo del juez que la memoria absorbe también hace de puente', () => {
  it('L1 y L2 recordadas sin id; el juez trae T2, que es L1 y llega a L2 por el analizado: un problema', () => {
    const r = correr([{ creado: '2026-10-21T10:00:00.000Z', discrepancias: sinGrupo(conPosicion([L1(), L2()])) }],
      [{ ...DEL_10_12()[1], memoria: undefined } as Contradiccion]);
    expect(r.discrepancies.map(d => d.topic)).toEqual(['L1', 'L2']);
    expect(r.puentes.map(d => d.topic)).toEqual(['T2']);
    expect(delLugar(agruparCon(r.discrepancies, r.puentes)).size).toBe(1);
    expect(delLugar(agruparCon(r.discrepancies)).size).toBe(2);
  });
});

describe('la propiedad: fundir nunca deja más grupos que agrupar antes de fundir', () => {
  it('en 40 listas barajadas y recortadas del lugar, el contenedor y la etiqueta, sin ids', () => {
    const todas = [...DEL_10_12(), L1(), L2()];
    let s = 1112;
    const azar = () => ((s = (s * 1103515245 + 12345) % 2147483648) / 2147483648);
    let fundieronAlgo = 0;
    for (let vez = 0; vez < 40; vez++) {
      const lista = todas.filter(() => azar() < 0.7).map(d => [azar(), d] as const).sort((x, y) => x[0] - y[0]).map(([, d]) => d);
      const guardadas = sinGrupo(conPosicion(lista));
      const antes = agruparCon(guardadas).grupos;
      const r = correr([{ creado: '2026-12-10T19:39:00.000Z', discrepancias: guardadas }]);
      if (r.puentes.length > 0) fundieronAlgo += 1;
      expect(agruparCon(r.discrepancies, r.puentes).grupos, `vez ${vez}`).toBeLessThanOrEqual(antes);
    }
    expect(fundieronAlgo).toBeGreaterThan(30); // la propiedad se ha puesto a prueba: casi siempre se funde algo
  // Tope propio (29/12/2026): 6 s a solas, y dos rojos por tiempo (15,7 y 15,8 s) con la suite entera, contra los 15 de todos.
  }, 60_000);
});

describe('las envolturas de la ruta pasan los puentes', () => {
  it('recordarSinTumbar llena la lista que se le da, y agruparSinTumbar la usa: el lugar, un problema', async () => {
    const memoria = [
      { creado: '2026-12-10T19:39:00.000Z', discrepancias: sinGrupo(conPosicion(DEL_10_12())) },
      { creado: '2026-10-21T10:00:00.000Z', discrepancias: sinGrupo(conPosicion([L1(), L2()])) },
    ];
    const puentes: Contradiccion[] = [];
    const analisis = { discrepancies: [ETIQUETA_NUEVA()], pipelineCounters: {} } as unknown as FinalAnalysis;
    const leerCandidatos = async () => candidatos();
    const recordado = await recordarSinTumbar(analisis, { documento: N11, leerMemoria: async () => memoria, leerCandidatos, analizado: TEXTOS.get(N11)!, ahora: '2026-12-11T12:28:00.000Z', puentes });
    expect(puentes).toHaveLength(8);
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});
    const agrupado = await agruparSinTumbar(recordado, { analizado: TEXTOS.get(N11)!, leerCandidatos, nuevoId, puentes });
    log.mockRestore();
    expect(new Set(agrupado.discrepancies.filter(d => d.topic === 'L1' || d.topic === 'L2').map(d => d.grupo!.id)).size).toBe(1);
  });
});

/**
 * LOS PUENTES UNEN PROBLEMAS, NO FRASES (arquitecto, 11/12 por la tarde). A las 14:54 la lista de pantalla de NOR-10
 * enseñó la firma bajo la frase de «la decisión de retirar…», y la de NOR-11 enseñó L2 bajo la frase de L1: un puente
 * que llega por el analizado a dos tarjetas les unía también la frase. La frase se calcula sólo con las que se enseñan.
 */
describe('los puentes unen problemas, no frases', () => {
  const fraseDe = (g: ReturnType<typeof agrupar>, topic: string) => g.discrepancies.find(d => d.topic === topic)!.grupo!;

  it('NOR-11: L1 y L2, en el mismo problema y cada una con su frase (sin ids y con ids)', () => {
    for (const conIds of [false, true]) {
      const memoria: PasadaRecordada[] = [
        { creado: '2026-12-10T19:39:00.000Z', discrepancias: conIds ? guardada(DEL_10_12()) : sinGrupo(conPosicion(DEL_10_12())) },
        { creado: '2026-10-21T10:00:00.000Z', discrepancias: conIds ? guardada([L1(), L2()]) : sinGrupo(conPosicion([L1(), L2()])) },
      ];
      const r = correr(memoria, [ETIQUETA_NUEVA()]);
      const g = agruparCon(r.discrepancies, r.puentes);
      const [l1, l2] = [fraseDe(g, 'L1'), fraseDe(g, 'L2')];
      expect(l1.id, `ids ${conIds}`).toBe(l2.id);
      expect(l1.frase, `ids ${conIds}`).not.toBe(l2.frase);
      // lo demás, como hoy: el contenedor, tres tarjetas en un problema
      expect([g.tarjetas, g.grupos, g.mayor]).toEqual([11, 6, 3]);
    }
  });

  it('NOR-10: la firma y la retirada, con la variante de frase entera como puente: un problema, dos frases', () => {
    const FIRMA = 'incluida la firma de los registros de auditoría trimestral';
    const RETIRAR = 'la decisión de retirar del servicio un autoclave que no supere un control biológico— no es delegable y recae siempre sobre esta figura';
    const ENTERA = `la responsabilidad última —${FIRMA} y ${RETIRAR}`;
    const firma = t('firma', C12, FIRMA, 'El Coordinador de Calidad es quien autoriza cualquier excepción documentada al protocolo de esterilización, quien firma los registros de auditoría trimestral del área', D);
    const retira = t('retirada', C12, RETIRAR, 'quien decide, con criterio técnico y sin necesidad de validación adicional del Director Clínico, la retirada de servicio de un autoclave que no supere un control biológico', D);
    const puente = t('entera', C12, ENTERA, 'El Coordinador de Calidad es quien autoriza cualquier excepción documentada al protocolo de esterilización, quien firma los registros de auditoría trimestral del área y quien decide', D);
    expect(TEXTOS.get(N10)!.includes(ENTERA)).toBe(true);
    const de10 = (puentes?: Contradiccion[]) => agrupar({ discrepancias: [firma, retira], analizado: TEXTOS.get(N10)!, candidatos: candidatos(), nuevoId, puentes });
    const sin = de10();
    expect(fraseDe(sin, 'firma').id).not.toBe(fraseDe(sin, 'retirada').id);
    const con = de10([puente]);
    expect(fraseDe(con, 'firma').id).toBe(fraseDe(con, 'retirada').id);
    expect(fraseDe(con, 'firma').frase).not.toBe(fraseDe(con, 'retirada').frase);
    // y entre dos que SÍ se enseñan, la frase se sigue uniendo por el analizado
    const juntas = agrupar({ discrepancias: [firma, retira, puente], analizado: TEXTOS.get(N10)!, candidatos: candidatos(), nuevoId });
    expect(new Set(juntas.discrepancies.map(d => d.grupo!.frase)).size).toBe(1);
  });
});

describe('la ruta pasa las fundidas de la memoria a los grupos', () => {
  it('las dos llamadas llevan `puentes`', () => {
    const ruta = readFileSync('app/api/analyze-v2/route.ts', 'utf8').replace(/\r\n/g, '\n');
    const memoria = ruta.slice(ruta.indexOf('const recordado = await recordarSinTumbar('), ruta.indexOf('const analysis = await agruparSinTumbar('));
    const grupos = ruta.slice(ruta.indexOf('const analysis = await agruparSinTumbar('), ruta.indexOf('const analysis = await agruparSinTumbar(') + 300);
    expect(memoria).toContain('      puentes,\n');
    expect(grupos).toContain('      puentes,\n');
  });
});
