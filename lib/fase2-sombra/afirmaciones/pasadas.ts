import { ANALIZADOS, type CodigoDelAnalizado } from '../exigencias';
import { MANERAS, REGLAS, type Manera, type Regla } from './buscar';
import { APARTE, casosDe, type CuentaDeLaPasada, type MotivoDelCaso } from './contar';

/**
 * LAS TRES PASADAS DE LAS AFIRMACIONES, JUNTAS (arquitecto, 21/12/2026, 00:40; segunda ronda, 14:45 punto 5e y 14:55).
 * Puro. La página pide seis peticiones, una detrás de otra —por pasada, NOR-11 y después NOR-10— y las junta aquí.
 *
 * EL CRITERIO, escrito antes de pulsar, en DOS ESCALONES y para cada manera y cada regla:
 * - ESTRICTO (el de la primera ronda): los seis choques sembrados, con su pareja de los dos datos entre las de la regla
 *   y marcada, en las tres pasadas.
 * - POR DOCUMENTO: cada documento que choca —RRHH-09, RRHH-10 y FIN-01 con NOR-11; OPE-16 y WEB-01 con NOR-10, SIN
 *   TIC-01 (director, 14:55)— queda con alguna pareja suya marcada entre las de la regla, en las tres pasadas.
 * Una petición que falla no cumple. TIC-01 y el séptimo caso se dan aparte, con sus puestos. El detalle con textos va
 * sólo de la primera pasada, para que la salida se pueda pegar.
 */

export type SalidaDeUnaPasada = Partial<CuentaDeLaPasada> & {
  estadoHttp: number;
  error?: string;
  duracionMs?: number;
  coste?: { dolares: number };
  pasos?: Record<string, unknown>;
  documentos?: unknown;
  marcadas?: unknown;
  respuestasIlegibles?: unknown[];
};

export interface PeticionHecha {
  pasada: number;
  analizado: CodigoDelAnalizado;
  salida: SalidaDeUnaPasada;
}

type EnLasPasadas = (MotivoDelCaso | 'peticion_fallida')[];

export function resumenDeLasAfirmaciones(peticiones: readonly PeticionHecha[], pasadas: number) {
  const laPasada = (n: number, a: CodigoDelAnalizado) => {
    const p = peticiones.find(x => x.pasada === n && x.analizado === a);
    return p && p.salida.estadoHttp === 200 && p.salida.porManera && p.salida.casos ? p.salida : null;
  };
  const enLasPasadas = (a: CodigoDelAnalizado, codigo: string, m: Manera, r: Regla): EnLasPasadas =>
    Array.from({ length: pasadas }, (_, k) => laPasada(k + 1, a)?.porManera?.[m][r].casos[codigo] ?? 'peticion_fallida');
  const documentoEnLasPasadas = (a: CodigoDelAnalizado, codigo: string, m: Manera, r: Regla) =>
    Array.from({ length: pasadas }, (_, k) => laPasada(k + 1, a)?.porManera?.[m][r].documentosQueChocanMarcados.includes(codigo) ?? false);

  const casos = ANALIZADOS.flatMap(a => casosDe(a).map(c => ({ a, c })));
  const estrictos = casos.filter(x => x.c.codigo === x.c.candidato);
  const porDocumento = casos.filter(x => !x.c.aparte);
  const criterio = MANERAS.flatMap(m => REGLAS.map(r => {
    const estricto = estrictos.map(x => ({ caso: `${x.a} · ${x.c.codigo}`, pasadas: enLasPasadas(x.a, x.c.codigo, m, r) }));
    const documentos = porDocumento.map(x => ({ documento: `${x.a} · ${x.c.candidato}`, pasadas: documentoEnLasPasadas(x.a, x.c.candidato, m, r) }));
    const cumplenEstricto = estricto.filter(x => x.pasadas.every(p => p === 'cumple')).length;
    const cumplenDocumento = documentos.filter(x => x.pasadas.every(Boolean)).length;
    return {
      manera: m, regla: r,
      estricto: { cumple: cumplenEstricto === estricto.length, cumplen: `${cumplenEstricto} de ${estricto.length}`, detalle: estricto },
      porDocumento: { cumple: cumplenDocumento === documentos.length, cumplen: `${cumplenDocumento} de ${documentos.length}`, detalle: documentos },
    };
  }));

  const aparte = casos.filter(x => x.c.aparte).map(x => ({
    caso: `${x.a} · ${x.c.codigo}`,
    porPasada: Array.from({ length: pasadas }, (_, k) => {
      const c = laPasada(k + 1, x.a)?.casos?.find(d => d.codigo === x.c.codigo);
      return c ? { pasada: k + 1, previo: c.previo, extraidas: c.extraidas, porManera: c.porManera } : { pasada: k + 1, peticion: 'fallida' };
    }),
    porReglaEnLasPasadas: Object.fromEntries(MANERAS.map(m => [m, Object.fromEntries(REGLAS.map(r => [r, enLasPasadas(x.a, x.c.codigo, m, r)]))])),
  }));

  const puestosDeLosChoques = estrictos.filter(x => !x.c.aparte).map(x => ({
    caso: `${x.a} · ${x.c.codigo}`,
    porPasada: Array.from({ length: pasadas }, (_, k) => {
      const c = laPasada(k + 1, x.a)?.casos?.find(d => d.codigo === x.c.codigo);
      return c ? Object.fromEntries(MANERAS.map(m => [m, {
        desdeElAnalizado: c.porManera[m].desdeElAnalizado?.puesto ?? null, desdeElCandidato: c.porManera[m].desdeElCandidato?.puesto ?? null,
      }])) : 'peticion_fallida';
    }),
  }));

  const bien = peticiones.filter(p => p.salida.estadoHttp === 200 && p.salida.porManera !== undefined).length;
  return {
    criterio: {
      enunciado: 'por manera y regla: ESTRICTO, los seis choques sembrados (su pareja de los dos datos, entre las de la regla y marcada) en las tres pasadas; POR DOCUMENTO, cada documento que choca sin TIC-01, con alguna pareja marcada en las tres pasadas',
      peticiones: `${bien} bien de ${pasadas * ANALIZADOS.length}`,
      tabla: criterio.map(c => `${c.manera}/${c.regla}: estricto ${c.estricto.cumplen}${c.estricto.cumple ? ' CUMPLE' : ''} · por documento ${c.porDocumento.cumplen}${c.porDocumento.cumple ? ' CUMPLE' : ''}`),
      detalle: criterio,
    },
    puestosDeLosChoques,
    aparte: { nota: `${APARTE} y el séptimo caso, con sus puestos desde los dos lados`, casos: aparte },
    porPasada: peticiones.map(p => ({
      pasada: p.pasada, analizado: p.analizado, estadoHttp: p.salida.estadoHttp, error: p.salida.error,
      duracionMs: p.salida.duracionMs, dolares: p.salida.coste?.dolares, pasos: p.salida.pasos,
      afirmaciones: p.salida.afirmaciones,
      porManera: p.salida.porManera,
      respuestasIlegibles: p.salida.respuestasIlegibles,
      ...(p.pasada === 1 ? { documentos: p.salida.documentos, casos: p.salida.casos, marcadas: p.salida.marcadas } : {}),
    })),
  };
}
