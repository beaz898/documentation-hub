import { FALSOS_AMIGOS, FRASES, normalizar, type CodigoDelAnalizado } from '../exigencias';
import type { Afirmacion, TrozoDelDocumento } from './extraer';
import type { ParejaBuscada, PuestoReal } from './buscar';

/**
 * CONTAR UNA PASADA DE LAS AFIRMACIONES CONTRA LO QUE YA SABEMOS (arquitecto, 21/12/2026, 00:40, punto 4). Escrito antes
 * de pulsar.
 *
 * LOS SEIS CHOQUES SEMBRADOS salen de `FRASES` (`../exigencias.ts`), no de las parejas de consulta de `EXIGENCIAS`, que
 * son de la lectura por trozos y llevan la exigencia vieja de WEB-01: RRHH-09, RRHH-10 y FIN-01 con NOR-11; OPE-16, WEB-01
 * y TIC-01 con NOR-10. El trozo de cada lado es el que lleva su frase. LA PAREJA DEL CHOQUE es una afirmación de ese trozo
 * del analizado que lleva su dato y una de ese trozo del candidato que lleva el suyo (`DATOS`): así no cuenta una pareja
 * de otras dos afirmaciones de los mismos trozos. Un choque CUMPLE si esa pareja sale entre las 5 vecinas y el lector la
 * marca; si no, el motivo dice en qué paso se perdió.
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

/** Los documentos que hoy dan tarjeta con cada analizado (arquitecto, 00:40, punto 4). */
export const TARJETAS: Readonly<Record<CodigoDelAnalizado, readonly string[]>> = {
  'NOR-11': ['CLI-13', 'CLI-12'],
  'NOR-10': ['CLI-12', 'CLI-01', 'OPE-01'],
};

export function sembradosDe(analizado: CodigoDelAnalizado): string[] {
  return Object.keys(FRASES).filter(c => FRASES[c].choque[analizado] !== undefined);
}

export type MotivoDelChoque =
  | 'cumple' | 'documento_no_esta' | 'frase_no_encontrada' | 'dato_no_extraido_en_el_analizado'
  | 'dato_no_extraido_en_el_candidato' | 'no_recuperada' | 'sin_leer' | 'no_marcada';

export interface CuentaDeUnChoque {
  codigo: string;
  cumple: boolean;
  motivo: MotivoDelChoque;
  trozos: { analizado: number[]; candidato: number[] };
  extraidas: { analizado: { delTrozo: number; conElDato: number }; candidato: { delTrozo: number; conElDato: number } };
  /** Lo que se sacó de esos trozos, con el dato o no: para ver qué falló. Corpus del ensayo, sintético. */
  textos: { analizado: { texto: string; conElDato: boolean }[]; candidato: { texto: string; conElDato: boolean }[] };
  parejasDelChoque: number;
  puesto: number | null;
  score: number | null;
  /** EL PUESTO REAL (arquitecto, 09:20, punto 3): el mejor de las parejas posibles del choque (una afirmación con el dato
   *  de cada lado) entre TODAS las de los otros documentos, aunque quede fuera de las 5. null si falta el dato en un lado. */
  puestoReal: number | null;
  scoreReal: number | null;
  /** ¿Habría entrado con 10 vecinas? La lectura sigue con 5. */
  entraConDiez: boolean | null;
}

export interface EntradaDeLaCuenta {
  analizado: CodigoDelAnalizado;
  analizadoId: string;
  codigoDe: ReadonlyMap<string, string>;
  trozosDe: ReadonlyMap<string, readonly TrozoDelDocumento[]>;
  afirmaciones: readonly Afirmacion[];
  parejas: readonly ParejaBuscada[];
  estados: readonly EstadoDeLaPareja[];
  /** El mismo orden que dio las vecinas (`./buscar.ts`), preguntado para cualquier pareja. */
  puestoReal: PuestoReal;
}

const TEXTOS_POR_LADO = 12;

function contarUnChoque(e: EntradaDeLaCuenta, codigo: string): CuentaDeUnChoque {
  const f = FRASES[codigo];
  const dato = DATOS[codigo];
  const candId = [...e.codigoDe].find(([, c]) => c === codigo)?.[0];
  const trozosCon = (id: string, frase: string) =>
    (e.trozosDe.get(id) ?? []).filter(t => normalizar(t.text).includes(frase)).map(t => t.chunkIndex);
  const trozosA = trozosCon(e.analizadoId, f.choque[e.analizado] as string);
  const trozosB = candId ? trozosCon(candId, f.marca) : [];
  const delLado = (id: string | undefined, trozos: number[], re: RegExp) => {
    const del = e.afirmaciones.map((x, i) => ({ x, i })).filter(o => o.x.documentId === id && trozos.includes(o.x.trozo));
    return { del, con: new Set(del.filter(o => re.test(o.x.texto)).map(o => o.i)) };
  };
  const A = delLado(e.analizadoId, trozosA, dato.analizado);
  const B = delLado(candId, trozosB, dato.candidato);
  const delChoque = e.parejas.map((p, k) => ({ p, k })).filter(o => A.con.has(o.p.a) && B.con.has(o.p.b));
  const mejor = delChoque.reduce<(typeof delChoque)[number] | null>((m, o) => (m === null || o.p.puesto < m.p.puesto ? o : m), null);
  let real: { puesto: number; score: number } | null = null;
  for (const a of A.con) {
    for (const b of B.con) {
      const r = e.puestoReal(a, b);
      if (r && (real === null || r.puesto < real.puesto)) real = r;
    }
  }
  const marcada = delChoque.some(o => e.estados[o.k] === 'marcada');
  const todasSinLeer = delChoque.length > 0 && delChoque.every(o => e.estados[o.k] === 'sin_leer');

  const motivo: MotivoDelChoque = !candId ? 'documento_no_esta'
    : trozosA.length === 0 || trozosB.length === 0 ? 'frase_no_encontrada'
    : A.con.size === 0 ? 'dato_no_extraido_en_el_analizado'
    : B.con.size === 0 ? 'dato_no_extraido_en_el_candidato'
    : delChoque.length === 0 ? 'no_recuperada'
    : marcada ? 'cumple'
    : todasSinLeer ? 'sin_leer' : 'no_marcada';
  const textos = (l: typeof A) => l.del.slice(0, TEXTOS_POR_LADO).map(o => ({ texto: o.x.texto, conElDato: l.con.has(o.i) }));
  return {
    codigo, cumple: motivo === 'cumple', motivo,
    trozos: { analizado: trozosA, candidato: trozosB },
    extraidas: { analizado: { delTrozo: A.del.length, conElDato: A.con.size }, candidato: { delTrozo: B.del.length, conElDato: B.con.size } },
    textos: { analizado: textos(A), candidato: textos(B) },
    parejasDelChoque: delChoque.length, puesto: mejor?.p.puesto ?? null, score: mejor ? Number(mejor.p.score.toFixed(4)) : null,
    puestoReal: real?.puesto ?? null, scoreReal: real ? Number(real.score.toFixed(4)) : null,
    entraConDiez: real === null ? null : real.puesto <= 10,
  };
}

export interface ParejaMarcada {
  codigo: string;
  trozoDelAnalizado: number;
  trozoDelCandidato: number;
  puesto: number;
  score: number;
  a: string;
  b: string;
}

export function contarLaPasada(e: EntradaDeLaCuenta) {
  if (e.estados.length !== e.parejas.length) throw new Error(`${e.parejas.length} parejas y ${e.estados.length} estados`);
  const codigo = (id: string) => e.codigoDe.get(id) ?? id;
  const marcadaComo = (k: number): ParejaMarcada => {
    const p = e.parejas[k], a = e.afirmaciones[p.a], b = e.afirmaciones[p.b];
    return { codigo: codigo(b.documentId), trozoDelAnalizado: a.trozo, trozoDelCandidato: b.trozo, puesto: p.puesto, score: Number(p.score.toFixed(4)), a: a.texto, b: b.texto };
  };
  const indices = e.parejas.map((_, k) => k);
  const conB = (c: string) => indices.filter(k => codigo(e.afirmaciones[e.parejas[k].b].documentId) === c);
  const marcadasDe = (ks: number[]) => ks.filter(k => e.estados[k] === 'marcada');

  const choques = sembradosDe(e.analizado).map(c => contarUnChoque(e, c));
  const porDocumento = [...e.codigoDe].map(([id, c]) => {
    const ks = id === e.analizadoId ? indices : conB(c);
    return { codigo: c, afirmaciones: e.afirmaciones.filter(x => x.documentId === id).length, parejas: ks.length, marcadas: marcadasDe(ks).length };
  }).sort((x, y) => (x.codigo < y.codigo ? -1 : x.codigo > y.codigo ? 1 : 0));
  const falsosAmigos = FALSOS_AMIGOS.map(c => {
    const ks = conB(c);
    return { codigo: c, parejas: ks.length, marcadas: marcadasDe(ks).map(marcadaComo) };
  });
  const tarjetas = TARJETAS[e.analizado].map(c => {
    const ks = conB(c);
    const m = marcadasDe(ks).length;
    return { codigo: c, parejas: ks.length, marcadas: m, quedaMarcado: m > 0 };
  });
  const marcadas = marcadasDe(indices);
  const leidas = e.estados.filter(s => s !== 'sin_leer').length;
  return {
    analizado: e.analizado,
    choques: { cumplen: `${choques.filter(c => c.cumple).length} de ${choques.length}`, todos: choques.every(c => c.cumple), detalle: choques },
    resumen: {
      afirmacionesDelAnalizado: e.afirmaciones.filter(x => x.documentId === e.analizadoId).length,
      afirmacionesDelRestoDelCorpus: e.afirmaciones.filter(x => x.documentId !== e.analizadoId).length,
      parejasBuscadas: e.parejas.length, leidas, sinLeer: e.parejas.length - leidas, marcadas: marcadas.length,
      porcentajeDeMarcas: leidas === 0 ? null : Number(((100 * marcadas.length) / leidas).toFixed(1)),
    },
    falsosAmigos, tarjetas, porDocumento,
    marcadas: marcadas.map(marcadaComo),
  };
}

export type CuentaDeLaPasada = ReturnType<typeof contarLaPasada>;
