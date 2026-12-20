/**
 * LO QUE SE EXIGE A LA LECTURA BARATA, ESCRITO ANTES DE CONSTRUIR (arquitecto, 20/12/2026, 20:40, punto 2d). Todo sale
 * de lo medido, no de la memoria:
 * - las parejas del choque, de `SQL_ENS_01` del 20/12 (18:42 y 18:44), archivadas en
 *   `claude/Predicciones_34_Conflicto_Normativo.md`: RRHH-09 2→2, RRHH-10 8→2 y OPE-16 36→1 (línea 28242), FIN-01 9→2
 *   (28324) y WEB-01 por las consultas 15, 14 y 22, trozo 1 (28325). La consulta 29 de NOR-10, la de la frase que choca
 *   con WEB-01, no lo encuentra entre sus 25: por eso WEB-01 va como «al menos una»;
 * - los exigidos para encender, del punto d del arquitecto: los que dan tarjeta hoy y los choques de la cola. TIC-01 no
 *   está en la cola de NOR-10, así que no se puede exigir aquí: lo mide la profundidad, aparte;
 * - las frases, de `SQL_ENS_01_el_ensayo_NOR-1x.sql` (la columna `marca` del control y `choque` del analizado). Sólo
 *   sirven para comprobar que el trozo guardado es el que creemos: no se imprimen. Una prueba las ata a esos ficheros.
 */

export type CodigoDelAnalizado = 'NOR-11' | 'NOR-10';

export interface ParejaExigida {
  codigo: string;
  consulta: number;
  trozo: number;
}

export interface Exigencias {
  /** Tienen que quedar marcadas todas, en cada pulsación. */
  choque: ParejaExigida[];
  /** Tiene que quedar marcada al menos una, en cada pulsación. */
  alMenosUna: ParejaExigida[];
  /** Tienen que caer entre los 10 primeros de la cola por marcas (dos tandas de 5). */
  exigidos: string[];
}

export const ANALIZADOS: readonly CodigoDelAnalizado[] = ['NOR-11', 'NOR-10'];

export const EXIGENCIAS: Readonly<Record<CodigoDelAnalizado, Exigencias>> = {
  'NOR-11': {
    choque: [
      { codigo: 'FIN-01', consulta: 9, trozo: 2 },
      { codigo: 'RRHH-09', consulta: 2, trozo: 2 },
      { codigo: 'RRHH-10', consulta: 8, trozo: 2 },
    ],
    alMenosUna: [],
    exigidos: ['CLI-13', 'CLI-12', 'FIN-01', 'RRHH-09', 'RRHH-10'],
  },
  'NOR-10': {
    choque: [{ codigo: 'OPE-16', consulta: 36, trozo: 1 }],
    alMenosUna: [
      { codigo: 'WEB-01', consulta: 15, trozo: 1 },
      { codigo: 'WEB-01', consulta: 14, trozo: 1 },
      { codigo: 'WEB-01', consulta: 22, trozo: 1 },
    ],
    exigidos: ['CLI-12', 'CLI-01', 'OPE-01', 'OPE-16', 'WEB-01'],
  },
};

/** Los falsos amigos: no se exige nada; se cuenta cuántas parejas suyas se marcan y en qué puesto quedan. */
export const FALSOS_AMIGOS: readonly string[] = ['OPE-17', 'OPE-18', 'CLI-21'];

/** La frase sembrada de cada control (en el trozo del candidato) y, por analizado, la frase con la que choca. */
export const FRASES: Readonly<Record<string, { marca: string; choque: Partial<Record<CodigoDelAnalizado, string>> }>> = {
  'RRHH-09': { marca: 'diez días naturales', choque: { 'NOR-11': '72 horas' } },
  'RRHH-10': { marca: 'no tiene un punto de retirada centralizado', choque: { 'NOR-11': 'punto de retirada centralizado' } },
  'OPE-16': { marca: 'periodicidad trimestral', choque: { 'NOR-10': 'todos los lunes' } },
  'FIN-01': { marca: 'se guardan dos años', choque: { 'NOR-11': 'mínimo de cinco años' } },
  'WEB-01': { marca: '121 grados durante quince minutos', choque: { 'NOR-10': 'durante 18 minutos' } },
  // No está en la cola de NOR-10: no se exige a la lectura. Lo usa la profundidad, para el radio de sus trozos.
  'TIC-01': { marca: 'a los doce meses', choque: { 'NOR-10': 'de forma indefinida' } },
};

/** Como en `SQL_ENS_01`: minúsculas y los espacios juntados. */
export const normalizar = (t: string) => t.toLowerCase().replace(/\s+/g, ' ');

/** El código de un documento por su nombre, con la guarda del dígito de `SQL_ENS_01` (`^CODIGO([^0-9]|$)`). */
export function casaConElCodigo(nombre: string, codigo: string): boolean {
  if (!nombre.startsWith(codigo)) return false;
  const siguiente = nombre.charAt(codigo.length);
  return siguiente === '' || !/[0-9]/.test(siguiente);
}

/** El código del principio de un nombre («OPE-16_politica…» → «OPE-16»), o null. */
export function codigoDelNombre(nombre: string): string | null {
  const m = /^[A-Z]+-[0-9]+/.exec(nombre);
  return m ? m[0] : null;
}
