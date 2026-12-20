import { EXIGENCIAS, FALSOS_AMIGOS, type CodigoDelAnalizado, type ParejaExigida } from './exigencias';

/**
 * LA CUENTA DE UNA PULSACIÓN DE LA LECTURA BARATA, POR ANALIZADO (arquitecto, 20/12/2026, 20:40, punto 2d). Pura: recibe
 * la cola guardada del rápido y el estado de cada pareja, y devuelve la cola por marcas, los dos criterios (encontrar y
 * cribar), las dos reglas de selección del punto d y los falsos amigos. No decide si se enciende nada: lo dice.
 */

export interface DocumentoDeLaColaGuardada {
  documentId: string;
  codigo: string | null;
  /** Su puesto en la cola de la criba, por parecido. */
  puesto: number;
  mejorScore: number;
  afin: boolean;
  alJuez: boolean;
  /** Sus parejas guardadas; null si la criba no le guardó pasajes (tope de la pasada). */
  pasajes: { consulta: number; trozo: number; score: number }[] | null;
}

/** marcada / no marcada: se leyó. sin_leer: su lote falló o su consulta no tuvo respuesta. no_leible: no se pudo armar. */
export type EstadoDeLaPareja = 'marcada' | 'no_marcada' | 'sin_leer' | 'no_leible';

export interface EstadoDeUnaPareja {
  consulta: number;
  documentId: string;
  trozo: number;
  estado: EstadoDeLaPareja;
}

export type Tanda = 1 | 2 | 'fuera';

export interface DocumentoContado {
  codigo: string | null;
  documentId: string;
  puestoPorParecido: number;
  /** null si no tiene pasajes guardados: no entra en la cola por marcas. */
  puestoPorMarcas: number | null;
  tanda: Tanda | null;
  parejas: number;
  leidas: number;
  marcadas: number;
  sinLeer: number;
  noLeibles: number;
  mejorScore: number;
  afin: boolean;
  alJuez: boolean;
}

export type EstadoDeLaExigida = EstadoDeLaPareja | 'documento_fuera_de_la_cola' | 'pareja_no_guardada';

export interface CuentaDeLaPulsacion {
  analizado: CodigoDelAnalizado;
  resumen: {
    documentosEnLaCola: number;
    documentosConPasajes: number;
    documentosConAlgunaMarca: number;
    parejasGuardadas: number;
    parejasLeidas: number;
    parejasMarcadas: number;
    parejasSinLeer: number;
    parejasNoLeibles: number;
  };
  /** La cola por marcas: más parejas marcadas primero; empate, el puesto de la criba, que ya es por mejor parecido (y después más trozos y el id, `lib/analysis/criba-en-sombra.ts:113`). */
  cola: DocumentoContado[];
  encontrar: { cumple: boolean; parejas: (ParejaExigida & { exigencia: 'choque' | 'al_menos_una'; estado: EstadoDeLaExigida })[] };
  cribar: {
    cumple: boolean;
    exigidos: { codigo: string; puestoPorMarcas: number | null; tanda: Tanda | 'no_esta_en_la_cola'; marcadas: number }[];
    /** Exigidos que caen entre los 10 primeros SIN ninguna marca: entran por el desempate, no por la lectura. */
    entranSinMarcas: string[];
  };
  reglas: {
    todosLosMarcados: Regla;
    seisPrimeros: Regla;
  };
  falsosAmigos: { codigo: string; enLaCola: boolean; leidas: number; marcadas: number; puestoPorMarcas: number | null; tanda: Tanda | null }[];
}

export interface Regla {
  seleccionados: string[];
  cumple: boolean;
  faltan: string[];
  ademas: string[];
}

/** El tope del rápido (`MAX_SELECTED_QUICK`, `lib/analysis/rerank.ts:29`): la segunda regla del punto d. */
export const SEIS = 6;
/** Las dos tandas de 5 del criterio de cribar. */
export const TAMANO_DE_LA_TANDA = 5;

const tandaDe = (puesto: number): Tanda => (puesto <= TAMANO_DE_LA_TANDA ? 1 : puesto <= 2 * TAMANO_DE_LA_TANDA ? 2 : 'fuera');
const nombre = (d: { codigo: string | null; documentId: string }) => d.codigo ?? `sin código (${d.documentId})`;

export function contarLaPulsacion(
  analizado: CodigoDelAnalizado,
  colaGuardada: readonly DocumentoDeLaColaGuardada[],
  estados: readonly EstadoDeUnaPareja[],
): CuentaDeLaPulsacion {
  const porPareja = new Map(estados.map(e => [`${e.documentId}#${e.consulta}#${e.trozo}`, e.estado]));
  const contados: DocumentoContado[] = colaGuardada.map(d => {
    const suyos = (d.pasajes ?? []).map(p => porPareja.get(`${d.documentId}#${p.consulta}#${p.trozo}`) ?? 'no_leible');
    const n = (e: EstadoDeLaPareja) => suyos.filter(x => x === e).length;
    return {
      codigo: d.codigo, documentId: d.documentId, puestoPorParecido: d.puesto, puestoPorMarcas: null, tanda: null,
      parejas: suyos.length, leidas: n('marcada') + n('no_marcada'), marcadas: n('marcada'), sinLeer: n('sin_leer'),
      noLeibles: n('no_leible'), mejorScore: d.mejorScore, afin: d.afin, alJuez: d.alJuez,
    };
  });
  const conPasajes = contados.filter((_, i) => colaGuardada[i].pasajes !== null);
  const cola = [...conPasajes].sort((a, b) => b.marcadas - a.marcadas || a.puestoPorParecido - b.puestoPorParecido);
  cola.forEach((d, i) => { d.puestoPorMarcas = i + 1; d.tanda = tandaDe(i + 1); });
  const sinPasajes = contados.filter((_, i) => colaGuardada[i].pasajes === null);
  const porCodigo = new Map(contados.filter(d => d.codigo !== null).map(d => [d.codigo as string, d]));

  const exig = EXIGENCIAS[analizado];
  const estadoDe = (p: ParejaExigida): EstadoDeLaExigida => {
    const d = porCodigo.get(p.codigo);
    const guardada = colaGuardada.find(g => g.codigo === p.codigo);
    if (!d || !guardada) return 'documento_fuera_de_la_cola';
    if (!(guardada.pasajes ?? []).some(x => x.consulta === p.consulta && x.trozo === p.trozo)) return 'pareja_no_guardada';
    return porPareja.get(`${d.documentId}#${p.consulta}#${p.trozo}`) ?? 'no_leible';
  };
  const parejas = [
    ...exig.choque.map(p => ({ ...p, exigencia: 'choque' as const, estado: estadoDe(p) })),
    ...exig.alMenosUna.map(p => ({ ...p, exigencia: 'al_menos_una' as const, estado: estadoDe(p) })),
  ];
  const encuentra = parejas.filter(p => p.exigencia === 'choque').every(p => p.estado === 'marcada')
    && (exig.alMenosUna.length === 0 || parejas.some(p => p.exigencia === 'al_menos_una' && p.estado === 'marcada'));

  const exigidos = exig.exigidos.map(codigo => {
    const d = porCodigo.get(codigo);
    return { codigo, puestoPorMarcas: d?.puestoPorMarcas ?? null, tanda: d?.tanda ?? ('no_esta_en_la_cola' as const), marcadas: d?.marcadas ?? 0 };
  });
  const cribar = {
    cumple: exigidos.every(e => e.tanda === 1 || e.tanda === 2),
    exigidos,
    entranSinMarcas: exigidos.filter(e => (e.tanda === 1 || e.tanda === 2) && e.marcadas === 0).map(e => e.codigo),
  };

  // Las dos reglas del punto d. Una regla que elige por marcas no elige a un documento sin ninguna.
  const marcados = cola.filter(d => d.marcadas > 0);
  const regla = (sel: DocumentoContado[]): Regla => {
    const nombres = sel.map(nombre);
    return {
      seleccionados: nombres,
      cumple: exig.exigidos.every(c => nombres.includes(c)),
      faltan: exig.exigidos.filter(c => !nombres.includes(c)),
      ademas: nombres.filter(c => !exig.exigidos.includes(c)),
    };
  };

  const todas = [...cola, ...sinPasajes];
  return {
    analizado,
    resumen: {
      documentosEnLaCola: colaGuardada.length,
      documentosConPasajes: conPasajes.length,
      documentosConAlgunaMarca: marcados.length,
      parejasGuardadas: todas.reduce((s, d) => s + d.parejas, 0),
      parejasLeidas: todas.reduce((s, d) => s + d.leidas, 0),
      parejasMarcadas: todas.reduce((s, d) => s + d.marcadas, 0),
      parejasSinLeer: todas.reduce((s, d) => s + d.sinLeer, 0),
      parejasNoLeibles: todas.reduce((s, d) => s + d.noLeibles, 0),
    },
    cola: todas,
    encontrar: { cumple: encuentra, parejas },
    cribar,
    reglas: { todosLosMarcados: regla(marcados), seisPrimeros: regla(marcados.slice(0, SEIS)) },
    falsosAmigos: FALSOS_AMIGOS.map(codigo => {
      const d = porCodigo.get(codigo);
      return { codigo, enLaCola: d !== undefined, leidas: d?.leidas ?? 0, marcadas: d?.marcadas ?? 0, puestoPorMarcas: d?.puestoPorMarcas ?? null, tanda: d?.tanda ?? null };
    }),
  };
}
