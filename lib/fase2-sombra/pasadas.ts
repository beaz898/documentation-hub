import type { CuentaDeLaPulsacion, DocumentoContado, EstadoDeUnaPareja } from './cuenta';
import type { EstadosDeLosLotes } from './estados';
import type { MotivoDeMarcaInvalida } from './lectura';

/**
 * LAS TRES PASADAS DE UNA VARIANTE (arquitecto, 20/12/2026, 22:05, puntos 2b, 2c y 2d). Puro. La ruta lee UNA pasada por
 * petición y le añade sus dos listas (las parejas marcadas y las marcas inválidas, sin texto); el botón de la página pide
 * las tres seguidas, una detrás de otra, y las junta con `resumenDeLasPasadas`. Son tres peticiones y no una porque tres
 * pasadas con esfuerzo medio, o con una consulta por llamada, pueden no caber en los 300 s de la ruta.
 */

const codigoDe = (cola: readonly DocumentoContado[], documentId: string) =>
  cola.find(d => d.documentId === documentId)?.codigo ?? `sin código (${documentId})`;

/** Las parejas marcadas de una pasada, «consulta → documento · trozo», por consulta. */
export function listaDeMarcadas(estados: readonly EstadoDeUnaPareja[], cola: readonly DocumentoContado[]): string[] {
  return estados
    .filter(e => e.estado === 'marcada')
    .map(e => ({ consulta: e.consulta, codigo: codigoDe(cola, e.documentId), trozo: e.trozo }))
    .sort((a, b) => a.consulta - b.consulta || a.codigo.localeCompare(b.codigo) || a.trozo - b.trozo)
    .map(m => `${m.consulta} → ${m.codigo} · trozo ${m.trozo}`);
}

export interface InvalidaDeLaPasada {
  consulta: number | null;
  marca: number | null;
  motivo: MotivoDeMarcaInvalida;
  /** Si el número marcado es un pasaje del lote, pero de OTRA consulta: cuál. */
  pasajeDelLote: string | null;
}

export function listaDeInvalidas(invalidas: EstadosDeLosLotes['invalidas'], cola: readonly DocumentoContado[]): InvalidaDeLaPasada[] {
  return invalidas.map(i => ({
    consulta: i.consulta, marca: i.marca, motivo: i.motivo,
    pasajeDelLote: i.pasajeDelLote ? `${codigoDe(cola, i.pasajeDelLote.documentId)} · trozo ${i.pasajeDelLote.trozo}` : null,
  }));
}

/** Lo que devuelve la ruta de una pasada, en lo que el resumen usa. */
export interface AnalizadoDeLaPasada extends CuentaDeLaPulsacion {
  marcadas: string[];
  invalidas: InvalidaDeLaPasada[];
  lotes: { total: number; fallidos: Record<string, number>; consultasSinRespuesta: number };
}
export interface SalidaDeLaPasada {
  estadoHttp: number;
  error?: string;
  duracionMs?: number;
  porAnalizado?: AnalizadoDeLaPasada[];
  coste?: { tokens: { entrada: number; salida: number }; dolares: number };
  peticiones?: { total: number; reintentos: number; noOk: number };
}

const porciento = (a: number, b: number) => (b === 0 ? '—' : `${((100 * a) / b).toFixed(1).replace('.', ',')} %`);
const puesto = (p: number | null) => (p === null ? 'sin puesto' : `${p}.º`);

type Buena = { pasada: number; salida: SalidaDeLaPasada & { porAnalizado: AnalizadoDeLaPasada[] } };

/** Las pasadas se numeran por su orden de petición, también si alguna falló: la 3 sigue siendo la 3. */
export function resumenDeLasPasadas(variante: string, salidas: readonly SalidaDeLaPasada[]) {
  const buenas: Buena[] = [];
  const fallidas: { pasada: number; estadoHttp: number; error: string | null }[] = [];
  salidas.forEach((s, i) => {
    if (s.estadoHttp === 200 && Array.isArray(s.porAnalizado)) buenas.push({ pasada: i + 1, salida: s as Buena['salida'] });
    else fallidas.push({ pasada: i + 1, estadoHttp: s.estadoHttp, error: s.error ?? null });
  });
  const analizados = buenas[0]?.salida.porAnalizado.map(a => a.analizado) ?? [];

  const porAnalizado = analizados.map(analizado => {
    const de = buenas.flatMap(b => {
      const a = b.salida.porAnalizado.find(x => x.analizado === analizado);
      return a ? [{ pasada: b.pasada, a }] : [];
    });
    const parejas = (de[0]?.a.encontrar.parejas ?? []).map(p => {
      const estados = de.map(({ a }) => a.encontrar.parejas.find(x =>
        x.codigo === p.codigo && x.consulta === p.consulta && x.trozo === p.trozo)?.estado ?? 'falta');
      return {
        pareja: `${p.consulta} → ${p.codigo} · trozo ${p.trozo}`, exigencia: p.exigencia,
        marcadaEn: `${estados.filter(e => e === 'marcada').length} de ${de.length}`, estados,
      };
    });
    return {
      analizado,
      encontrar: { cumpleEn: `${de.filter(({ a }) => a.encontrar.cumple).length} de ${de.length}`, parejas },
      porPasada: de.map(({ pasada, a }) => ({
        pasada,
        encontrar: a.encontrar.cumple,
        cribar: a.cribar.cumple,
        exigidos: a.cribar.exigidos.map(x => `${x.codigo} ${puesto(x.puestoPorMarcas)} (tanda ${x.tanda}, ${x.marcadas} marcas)`),
        entranSinMarcas: a.cribar.entranSinMarcas,
        todosLosMarcados: { cumple: a.reglas.todosLosMarcados.cumple, faltan: a.reglas.todosLosMarcados.faltan, ademas: a.reglas.todosLosMarcados.ademas },
        seisPrimeros: { cumple: a.reglas.seisPrimeros.cumple, faltan: a.reglas.seisPrimeros.faltan, ademas: a.reglas.seisPrimeros.ademas },
        marcas: `${a.resumen.parejasMarcadas} de ${a.resumen.parejasLeidas} leídas (${porciento(a.resumen.parejasMarcadas, a.resumen.parejasLeidas)})`,
        sinLeer: a.resumen.parejasSinLeer,
        documentos: `${a.resumen.documentosConAlgunaMarca} con alguna marca de ${a.resumen.documentosConPasajes} leídos`,
        falsosAmigos: a.falsosAmigos.map(f => `${f.codigo}: ${f.marcadas} de ${f.leidas}, ${puesto(f.puestoPorMarcas)}`),
        cola: a.cola.map(d => `${d.codigo ?? d.documentId} ${d.marcadas}/${d.leidas}`),
        lotes: a.lotes,
        marcadas: a.marcadas,
        invalidas: a.invalidas,
      })),
    };
  });

  return {
    variante,
    pasadas: `${buenas.length} de ${salidas.length} leídas`,
    fallidas,
    porAnalizado,
    porPasada: buenas.map(({ pasada, salida: b }) => ({
      pasada, duracionMs: b.duracionMs ?? null, tokens: b.coste?.tokens ?? null, dolares: b.coste?.dolares ?? null,
      peticiones: b.peticiones ?? null,
    })),
    dolares: Number(buenas.reduce((s, b) => s + (b.salida.coste?.dolares ?? 0), 0).toFixed(4)),
  };
}
