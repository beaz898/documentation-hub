import { FALSOS_AMIGOS, FRASES, normalizar, type CodigoDelAnalizado } from '../exigencias';
import type { Afirmacion, TrozoDelDocumento } from './extraer';
import { MANERAS, REGLAS, clave, deLaClave, type Buscador, type Manera, type Regla } from './buscar';

/**
 * CONTAR UNA PASADA DE LAS AFIRMACIONES CONTRA LO QUE YA SABEMOS (arquitecto, 21/12/2026, 00:40 punto 4; segunda ronda,
 * 14:45 punto 5, 14:55 y 15:00). Escrito antes de pulsar.
 *
 * LOS CASOS: los seis choques sembrados salen de `FRASES` (`../exigencias.ts`), con su dato de cada lado (`DATOS`); y el
 * SÉPTIMO, NOR-11 §10.5 ↔ CLI-12 §6.2 (`corpus-pruebas/SIEMBRA_corpus_ampliado.md` §9, no sembrado), va APARTE: no está
 * en `FRASES` porque otras rutas las leen y el criterio estricto son los seis. El trozo de cada lado es el que lleva su
 * frase. LA PAREJA DEL CASO es una afirmación de ese trozo del analizado con su dato y una de ese trozo del candidato con
 * el suyo. Un caso CUMPLE con una manera y una regla si alguna de sus parejas está entre las de la regla y el lector la
 * marca; si no, el motivo dice en qué paso se perdió.
 *
 * LA LECTURA ES UNA: cada pareja se lee una vez, aunque salga en varias maneras y reglas; lo que cambia de una regla a
 * otra es qué parejas cuentan.
 */

export type EstadoDeLaPareja = 'marcada' | 'no_marcada' | 'sin_leer';

/** El dato de cada lado, con sus formas en cifra y en letra. Una prueba comprueba que cada uno casa con su frase. */
export const DATOS: Readonly<Record<string, { candidato: RegExp; analizado: RegExp }>> = {
  'RRHH-09': { candidato: /diez d[ií]as|10 d[ií]as/i, analizado: /72 horas|setenta y dos horas/i },
  'RRHH-10': { candidato: /centraliz/i, analizado: /centraliz/i },
  'FIN-01': { candidato: /dos años|2 años/i, analizado: /cinco años|5 años/i },
  'OPE-16': { candidato: /trimestral|cada tres meses/i, analizado: /lunes|semanal/i },
  'WEB-01': { candidato: /121|quince minutos|15 minutos/i, analizado: /18 minutos|dieciocho minutos|134/i },
  'TIC-01': { candidato: /doce meses|12 meses/i, analizado: /indefinid/i },
};

export interface Caso {
  codigo: string;
  candidato: string;
  analizado: CodigoDelAnalizado;
  frases: { analizado: string; candidato: string };
  datos: { analizado: RegExp; candidato: RegExp };
  aparte: boolean;
}

/** El séptimo caso (arquitecto, 14:55): quién revisa el cumplimiento del almacenamiento de residuos. Las frases, del §9. */
export const SEPTIMO: Caso = {
  codigo: 'NOR-11 §10.5 ↔ CLI-12 §6.2', candidato: 'CLI-12', analizado: 'NOR-11',
  frases: {
    analizado: 'el coordinador de calidad de cada clínica revisa trimestralmente',
    candidato: 'las auditorías internas las realiza siempre personal ajeno al área auditada',
  },
  datos: { analizado: /coordinador de calidad/i, candidato: /ajeno|otra cl[ií]nica|no como auditor/i },
  aparte: true,
};

/** Los documentos del paso «por documento» (director, 14:55): los sembrados SIN TIC-01, que va aparte. */
export const APARTE = 'TIC-01';

/** Los documentos que hoy dan tarjeta con cada analizado (arquitecto, 00:40, punto 4). */
export const TARJETAS: Readonly<Record<CodigoDelAnalizado, readonly string[]>> = {
  'NOR-11': ['CLI-13', 'CLI-12'],
  'NOR-10': ['CLI-12', 'CLI-01', 'OPE-01'],
};

export function sembradosDe(analizado: CodigoDelAnalizado): string[] {
  return Object.keys(FRASES).filter(c => FRASES[c].choque[analizado] !== undefined);
}

export function casosDe(analizado: CodigoDelAnalizado): Caso[] {
  const sembrados = sembradosDe(analizado).map((c): Caso => ({
    codigo: c, candidato: c, analizado, frases: { analizado: FRASES[c].choque[analizado] as string, candidato: FRASES[c].marca },
    datos: DATOS[c], aparte: c === APARTE,
  }));
  return SEPTIMO.analizado === analizado ? [...sembrados, SEPTIMO] : sembrados;
}

export type MotivoDelCaso =
  | 'cumple' | 'documento_no_esta' | 'frase_no_encontrada' | 'dato_no_extraido_en_el_analizado'
  | 'dato_no_extraido_en_el_candidato' | 'no_recuperada' | 'sin_leer' | 'no_marcada';

export interface EntradaDeLaCuenta {
  analizado: CodigoDelAnalizado;
  analizadoId: string;
  codigoDe: ReadonlyMap<string, string>;
  trozosDe: ReadonlyMap<string, readonly TrozoDelDocumento[]>;
  afirmaciones: readonly Afirmacion[];
  buscador: Buscador;
  /** Las parejas de cada regla, por manera (`./buscar.ts`). */
  reglas: ReadonlyMap<Manera, ReadonlyMap<Regla, ReadonlySet<number>>>;
  /** Lo que dijo el lector de cada pareja leída; la que no está, sin leer. */
  estados: ReadonlyMap<number, EstadoDeLaPareja>;
}

const TEXTOS_POR_LADO = 12;
const redondo = (x: number) => Number(x.toFixed(4));

function contarUnCaso(e: EntradaDeLaCuenta, caso: Caso) {
  const n = e.afirmaciones.length;
  const candId = [...e.codigoDe].find(([, c]) => c === caso.candidato)?.[0];
  const trozosCon = (id: string, frase: string) =>
    (e.trozosDe.get(id) ?? []).filter(t => normalizar(t.text).includes(frase)).map(t => t.chunkIndex);
  const trozosA = trozosCon(e.analizadoId, caso.frases.analizado);
  const trozosB = candId ? trozosCon(candId, caso.frases.candidato) : [];
  const delLado = (id: string | undefined, trozos: number[], re: RegExp) => {
    const del = e.afirmaciones.map((x, i) => ({ x, i })).filter(o => o.x.documentId === id && trozos.includes(o.x.trozo));
    return { del, con: del.filter(o => re.test(o.x.texto)).map(o => o.i) };
  };
  const A = delLado(e.analizadoId, trozosA, caso.datos.analizado);
  const B = delLado(candId, trozosB, caso.datos.candidato);
  const delCaso = A.con.flatMap(a => B.con.map(b => ({ a, b, k: clave(a, b, n) })));
  const previo: MotivoDelCaso | null = !candId ? 'documento_no_esta'
    : trozosA.length === 0 || trozosB.length === 0 ? 'frase_no_encontrada'
    : A.con.length === 0 ? 'dato_no_extraido_en_el_analizado'
    : B.con.length === 0 ? 'dato_no_extraido_en_el_candidato' : null;

  const mejorPuesto = (m: Manera, desde: 'analizado' | 'candidato') => {
    let mejor: { puesto: number; score: number } | null = null;
    for (const p of delCaso) {
      const puesto = desde === 'analizado' ? e.buscador.puesto(m, p.a, p.b) : e.buscador.puesto(m, p.b, p.a);
      if (puesto !== null && (mejor === null || puesto < mejor.puesto)) mejor = { puesto, score: redondo(e.buscador.parecido(m, p.a, p.b)) };
    }
    return mejor;
  };
  const porManera = Object.fromEntries(MANERAS.map(m => [m, {
    desdeElAnalizado: mejorPuesto(m, 'analizado'),
    desdeElCandidato: mejorPuesto(m, 'candidato'),
    porRegla: Object.fromEntries(REGLAS.map(r => {
      const deLaRegla = delCaso.filter(p => e.reglas.get(m)?.get(r)?.has(p.k));
      const motivo: MotivoDelCaso = previo ?? (deLaRegla.length === 0 ? 'no_recuperada'
        : deLaRegla.some(p => e.estados.get(p.k) === 'marcada') ? 'cumple'
        : deLaRegla.every(p => (e.estados.get(p.k) ?? 'sin_leer') === 'sin_leer') ? 'sin_leer' : 'no_marcada');
      return [r, motivo];
    })) as Record<Regla, MotivoDelCaso>,
  }])) as Record<Manera, { desdeElAnalizado: { puesto: number; score: number } | null; desdeElCandidato: { puesto: number; score: number } | null; porRegla: Record<Regla, MotivoDelCaso> }>;
  const textos = (l: typeof A) => l.del.slice(0, TEXTOS_POR_LADO).map(o => ({ texto: o.x.texto, asunto: o.x.asunto, conElDato: l.con.includes(o.i) }));
  return {
    codigo: caso.codigo, candidato: caso.candidato, aparte: caso.aparte, previo,
    trozos: { analizado: trozosA, candidato: trozosB },
    extraidas: { analizado: { delTrozo: A.del.length, conElDato: A.con.length }, candidato: { delTrozo: B.del.length, conElDato: B.con.length } },
    textos: { analizado: textos(A), candidato: textos(B) },
    parejasDelCaso: delCaso.length,
    porManera,
  };
}

export type CuentaDeUnCaso = ReturnType<typeof contarUnCaso>;

export function contarLaPasada(e: EntradaDeLaCuenta) {
  const n = e.afirmaciones.length;
  const codigo = (id: string) => e.codigoDe.get(id) ?? id;
  const docDeB = (k: number) => codigo(e.afirmaciones[deLaClave(k, n).b].documentId);
  const estado = (k: number) => e.estados.get(k) ?? 'sin_leer';
  const casos = casosDe(e.analizado).map(c => contarUnCaso(e, c));
  const porDocumentoQueChoca = casos.filter(c => !c.aparte).map(c => c.candidato);
  const vigilados = [...new Set([...porDocumentoQueChoca, ...FALSOS_AMIGOS, ...TARJETAS[e.analizado]])];

  const porManera = Object.fromEntries(MANERAS.map(m => [m, Object.fromEntries(REGLAS.map(r => {
    const ks = [...(e.reglas.get(m)?.get(r) ?? [])];
    const leidas = ks.filter(k => estado(k) !== 'sin_leer');
    const marcadas = ks.filter(k => estado(k) === 'marcada');
    const marcadasCon = (c: string) => marcadas.filter(k => docDeB(k) === c).length;
    return [r, {
      parejas: ks.length, leidas: leidas.length, sinLeer: ks.length - leidas.length, marcadas: marcadas.length,
      porcentajeDeMarcas: leidas.length === 0 ? null : Number(((100 * marcadas.length) / leidas.length).toFixed(1)),
      casos: Object.fromEntries(casos.map(c => [c.codigo, c.porManera[m].porRegla[r]])),
      marcadasPorDocumento: Object.fromEntries(vigilados.map(c => [c, `${marcadasCon(c)} de ${ks.filter(k => docDeB(k) === c).length}`])),
      documentosQueChocanMarcados: porDocumentoQueChoca.filter(c => marcadasCon(c) > 0),
    }];
  }))]));

  return {
    analizado: e.analizado,
    casos,
    porManera: porManera as Record<Manera, Record<Regla, {
      parejas: number; leidas: number; sinLeer: number; marcadas: number; porcentajeDeMarcas: number | null;
      casos: Record<string, MotivoDelCaso>; marcadasPorDocumento: Record<string, string>; documentosQueChocanMarcados: string[];
    }>>,
    afirmaciones: {
      delAnalizado: e.afirmaciones.filter(x => x.documentId === e.analizadoId).length,
      delRestoDelCorpus: e.afirmaciones.filter(x => x.documentId !== e.analizadoId).length,
    },
  };
}

export type CuentaDeLaPasada = ReturnType<typeof contarLaPasada>;
