import { ANALIZADOS, type CodigoDelAnalizado } from '../exigencias';
import { sembradosDe, type CuentaDeLaPasada, type MotivoDelChoque } from './contar';

/**
 * LAS TRES PASADAS DE LAS AFIRMACIONES, JUNTAS (arquitecto, 21/12/2026, 00:40). Puro. La página pide seis peticiones, una
 * detrás de otra —por pasada, NOR-11 y después NOR-10— y las junta aquí. EL CRITERIO, escrito antes de pulsar: los seis
 * choques sembrados, recuperados entre las 5 vecinas y marcados, en las tres pasadas. Una petición que falla no cumple.
 * Lo demás se cuenta. El detalle con textos (las parejas marcadas) va sólo de la primera pasada, para que la salida se
 * pueda pegar.
 */

export type SalidaDeUnaPasada = Partial<CuentaDeLaPasada> & {
  estadoHttp: number;
  error?: string;
  duracionMs?: number;
  coste?: { dolares: number };
  pasos?: Record<string, unknown>;
  documentos?: unknown;
  respuestasIlegibles?: unknown[];
};

export interface PeticionHecha {
  pasada: number;
  analizado: CodigoDelAnalizado;
  salida: SalidaDeUnaPasada;
}

export function resumenDeLasAfirmaciones(peticiones: readonly PeticionHecha[], pasadas: number) {
  const porChoque = new Map<string, { codigo: string; analizado: CodigoDelAnalizado; pasadas: (MotivoDelChoque | 'peticion_fallida')[]; puestos: (number | null)[]; puestosReales: (number | null)[] }>();
  for (const p of peticiones) {
    for (const c of p.salida.choques?.detalle ?? []) {
      const clave = `${p.analizado} · ${c.codigo}`;
      if (!porChoque.has(clave)) porChoque.set(clave, { codigo: c.codigo, analizado: p.analizado, pasadas: [], puestos: [], puestosReales: [] });
    }
  }
  const filas = [...porChoque.values()];
  for (const f of filas) {
    for (let n = 1; n <= pasadas; n++) {
      const p = peticiones.find(x => x.pasada === n && x.analizado === f.analizado);
      const c = p?.salida.choques?.detalle.find(d => d.codigo === f.codigo);
      f.pasadas.push(c ? c.motivo : 'peticion_fallida');
      f.puestos.push(c ? c.puesto : null);
      f.puestosReales.push(c ? c.puestoReal : null);
    }
  }
  const fallidas = peticiones.filter(p => p.salida.estadoHttp !== 200 || p.salida.choques === undefined);
  const esperadas = pasadas * ANALIZADOS.length;
  // Una petición que falla o falta deja su pasada como «peticion_fallida» en cada choque de su analizado: con eso basta.
  const cumple = filas.length === ANALIZADOS.reduce((s, a) => s + sembradosDe(a).length, 0)
    && filas.every(f => f.pasadas.every(m => m === 'cumple'));

  return {
    criterio: {
      enunciado: 'los seis choques sembrados, recuperados entre las 5 vecinas y marcados, en las tres pasadas',
      cumple,
      peticiones: `${peticiones.length - fallidas.length} bien de ${esperadas}`,
      porChoque: filas.map(f => ({ ...f, cumpleEnLasTres: f.pasadas.every(m => m === 'cumple') })),
    },
    porPasada: peticiones.map(p => ({
      pasada: p.pasada, analizado: p.analizado, estadoHttp: p.salida.estadoHttp, error: p.salida.error,
      duracionMs: p.salida.duracionMs, dolares: p.salida.coste?.dolares, pasos: p.salida.pasos,
      choques: p.salida.choques?.cumplen, resumen: p.salida.resumen,
      falsosAmigos: p.salida.falsosAmigos?.map(f => `${f.codigo}: ${f.marcadas.length} marcadas de ${f.parejas}`),
      tarjetas: p.salida.tarjetas?.map(t => `${t.codigo}: ${t.marcadas} marcadas de ${t.parejas}${t.quedaMarcado ? '' : ' (NO QUEDA MARCADO)'}`),
      porDocumento: p.salida.porDocumento,
      detalleDeLosChoques: p.salida.choques?.detalle,
      respuestasIlegibles: p.salida.respuestasIlegibles,
      ...(p.pasada === 1 ? { documentos: p.salida.documentos, marcadas: p.salida.marcadas, falsosAmigosMarcados: p.salida.falsosAmigos } : {}),
    })),
  };
}
