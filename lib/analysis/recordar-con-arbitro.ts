import { randomUUID } from 'node:crypto';
import { leerDecisiones } from './decisiones-del-arbitro';
import { decidirConArbitro, prepararConArbitro, repartirEnLaPuerta, type CuentasDelArbitro } from './identidad-con-arbitro';
import { armar, prepararLoRecordado, type Contradiccion, type Decision, type PasadaRecordada } from './lo-recordado';
import { preguntarAlArbitro, votosDeLosPares, type CuentasDeLaLlamada, type LlamarAlArbitro } from './preguntar-al-arbitro';

/**
 * LA MEMORIA ENCENDIDA (fase 2 del identificador, director, 14/12/2026, 16:45): lo de `recordar` con el árbitro en lugar
 * de las reglas del 40 % y de la opción C. En orden: lo recordado contra el texto de AHORA (`prepararLoRecordado`, lo
 * mismo que apagado), los conocidos y los miembros de la puerta (`prepararConArbitro`), cuáles están descartados (D2),
 * los grupos que hay que preguntar (`repartirEnLaPuerta`, con lo ya decidido de TODA la ventana), las preguntas
 * (`preguntarAlArbitro`) y la decisión (`decidirConArbitro`).
 * SIN LOS DESCARTES NO SE PREGUNTA (falla cerrado): si `descartadas` lanza, no se sabe qué par es de D2, y en esa pasada
 * sólo se junta lo ya decidido. Se cuenta (`sinDescartes`). Esta función LANZA si lanza la decisión: quien la llama
 * (`recordarSinTumbar`) cae entonces a lo de apagado.
 * Sin los descartes la variante tampoco junta dos ids (D2 no se puede mirar); sí una sin id con un id, como la cita exacta.
 */
export interface CuentasDelEncendido extends CuentasDelArbitro, CuentasDeLaLlamada {
  tarjetasMiradas: number; gruposDeLaPuerta: number; gruposPreguntados: number; gruposSinRespuesta: number;
  gruposSinLanzarPorTope: number; noJuntaPorDescarte: number; sinDescartes: number;
  porCitaExacta: number; aliasEnDos: number; cambioPorEdicion: number;
  distintosAnulados: number; variantePorCadena: number; varianteAmbigua: number; votos: [number, number, number, number];
}

export async function recordarConArbitro(a: {
  nuevas: Contradiccion[];
  memoria: PasadaRecordada[];
  documento: string | null;
  analizado: string;
  candidatos: ReadonlyMap<string, string>;
  ahora: string;
  nuevoId?: () => string;
  llamar: LlamarAlArbitro;
  /** Por cada tarjeta, si está descartada (por la huella o por tramo, lo de la pantalla). LANZA si no lo puede saber. */
  descartadas: (tarjetas: Contradiccion[]) => Promise<boolean[]>;
}): Promise<{ discrepancies: Contradiccion[]; decision: Decision; cuentas: CuentasDelEncendido; preparado: ReturnType<typeof prepararLoRecordado> }> {
  const prep = prepararLoRecordado(a);
  const prepa = prepararConArbitro(prep, a.memoria, a.nuevas);
  let marcadas = new Set<string>();
  let sinDescartes = 0;
  try {
    // Con su posición de ahora, para que el tramo los reconozca como en la pantalla.
    const flags = await a.descartadas(prepa.miembros.map(m => ({ ...m.d, posicion: m.p })));
    marcadas = new Set(prepa.miembros.filter((_, i) => flags[i] === true).map(m => m.clave));
  } catch (e) {
    console.warn(`[arbitro] no se pudieron saber los descartes (${e instanceof Error ? e.name : 'error'}): en esta pasada no se pregunta`);
    sinDescartes = 1;
  }
  const reparto = repartirEnLaPuerta(prepa, leerDecisiones(a.memoria), marcadas);
  const preguntas = sinDescartes ? [] : reparto.preguntas;
  if (sinDescartes) {
    for (const g of reparto.grupos) g.preguntar = false;
    const conId = new Set(prepa.miembros.filter(m => m.conocido !== undefined).map(m => m.clave));
    reparto.porVariante = reparto.porVariante.filter(([x, y]) => !(conId.has(x) && conId.has(y)));
  }
  const { respuestas, cuentas: llamada, particiones } = await preguntarAlArbitro(preguntas, a.llamar);
  const decision = decidirConArbitro(prep, prepa, reparto, respuestas, a.nuevas, a.ahora, a.nuevoId ?? randomUUID);
  return {
    discrepancies: armar(decision.lineas, decision.nuevas),
    decision,
    preparado: prep,
    cuentas: {
      ...decision.cuentas, ...llamada, ...prepa.cuentas,
      tarjetasMiradas: prepa.miembros.length,
      gruposDeLaPuerta: reparto.cuentas.gruposDeLaPuerta,
      gruposPreguntados: preguntas.length,
      gruposSinRespuesta: preguntas.filter(g => !respuestas.get(g.clave)).length,
      gruposSinLanzarPorTope: reparto.cuentas.gruposSinLanzarPorTope,
      noJuntaPorDescarte: reparto.cuentas.noJuntaPorDescarte,
      sinDescartes,
      distintosAnulados: reparto.cuentas.distintosAnulados,
      variantePorCadena: reparto.cuentas.porCadena,
      varianteAmbigua: reparto.cuentas.varianteAmbigua,
      votos: votosDeLosPares(particiones, reparto.sinDecidir),
    },
  };
}
