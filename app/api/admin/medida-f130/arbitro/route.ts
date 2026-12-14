import { NextRequest, NextResponse } from 'next/server';
import { callLLM } from '@/lib/analysis/llm-client';
import { HAIKU_55_MODEL } from '@/lib/llm/modelos';
import { conRegistroDeLlamadas } from '@/lib/observability/registro-de-llamadas';
import { aLaVez } from '../a-la-vez';
import { autorizar } from '../leer-de-la-base';
import type { Tarjeta } from '../casos-del-arbitro';
import { COLOCAR_POR_GRUPO, REPARTIR_POR_GRUPO } from '../casos-de-la-puerta';
import {
  ENUNCIADO, HUELLA, MOTIVOS_DE_LLAMADA, REPETICIONES, contar, leerColocacion, leerReparto, prepararColocar, prepararRepartir, semillaDelReloj, veredicto,
  type PreguntaPreparada, type Respuesta,
} from '../examen-del-arbitro';

const [SIN_LANZAR, TOPE, FALLIDA] = MOTIVOS_DE_LLAMADA;

/**
 * POST /api/admin/medida-f130/arbitro — EL EXAMEN DEL ÁRBITRO CON LA PUERTA (director, 14/12/2026, 12:54), TEMPORAL.
 * Qué mide y cómo, en `../examen-del-arbitro.ts`; los casos, en `../casos-de-la-puerta.ts`. Con `?ensayo=1`, el enunciado
 * y los prompts de la primera repetición, sin modelo; sin él, las 10 repeticiones. Un solo enunciado (A5, desde el 14/12
 * a las 14:25) y una sola forma: los enunciados A, B, A3 y A4 y las formas «por problema» y «la lista entera» se retiraron el 14/12. Cada pulsación
 * baraja con una SEMILLA DISTINTA, sacada del reloj, y la salida dice cuál (también el ensayo). Sólo administradores,
 * caduca con la carpeta, NO COBRA CRÉDITOS, NO ESCRIBE EN LA BASE, y el producto no lo usa. El modelo, Haiku 5.5 con
 * esfuerzo bajo, por `llm-client` (sus reintentos de red, 429 y 5xx, son los de siempre y salen contados en
 * `peticiones`). Una respuesta ilegible no se repite: es un fallo de su repetición.
 * EL TIEMPO, SIN TOCAR `maxDuration`: diez llamadas a la vez, sin olas (`aLaVez`); una llamada por grupo y una por caso
 * de colocar en cada repetición. Desde `NO_LANZAR_DESDE_MS` no se lanza ninguna más, y una llamada que pase de
 * `TOPE_POR_LLAMADA_MS` se da por fallida. Lo que no se lanza o se corta sale como llamada fallida, con su motivo, y la
 * pulsación no cuenta.
 * En el registro de Vercel, sólo cuentas.
 */
export const maxDuration = 300;

const A_LA_VEZ = 10;
const NO_LANZAR_DESDE_MS = 200_000;
const TOPE_POR_LLAMADA_MS = 80_000;
/** Dólares por millón de tokens, Haiku 5.5 con prompts de hasta 100.000 (referencia de la API, consultada el 11/12/2026). */
const PRECIO = { entrada: 0.1, salida: 0.5 };
const ESFUERZO = 'low' as const;

const conTope = <T,>(p: Promise<T>, ms: number) =>
  Promise.race([p, new Promise<never>((_, no) => setTimeout(() => no(new Error(TOPE)), ms))]);

export async function POST(req: NextRequest) {
  const a = await autorizar(req);
  if (!a.ok) return a.respuesta;
  const semilla = semillaDelReloj(Date.now());
  const veces = REPETICIONES;
  const preguntas: { vez: number; p: PreguntaPreparada }[] = [];
  for (let vez = 1; vez <= veces; vez++) {
    REPARTIR_POR_GRUPO.forEach((c, i) => preguntas.push({ vez, p: prepararRepartir(c, vez, i, semilla) }));
    COLOCAR_POR_GRUPO.forEach((c, i) => preguntas.push({ vez, p: prepararColocar(c, vez, i, semilla) }));
  }
  const medida = `EL EXAMEN DEL ÁRBITRO CON LA PUERTA, ENUNCIADO A5 (${HUELLA}), SEMILLA ${semilla}: ${REPARTIR_POR_GRUPO.length} grupos de repartir y ${COLOCAR_POR_GRUPO.length} casos de colocar, ${veces} repeticiones; ${HAIKU_55_MODEL}, esfuerzo ${ESFUERZO}`;

  if (req.nextUrl.searchParams.get('ensayo') === '1') {
    return NextResponse.json({
      medida, ensayo: 'sin llamar al modelo', semilla, modelo: HAIKU_55_MODEL, esfuerzo: ESFUERZO, enunciado: ENUNCIADO,
      prompts: preguntas.filter(q => q.vez === 1).map(q => ({ forma: q.p.forma, caso: q.p.nombre, prompt: q.p.prompt })),
    });
  }
  const inicio = Date.now();
  const invalidas: { vez: number; caso: string; motivo: string; texto: string }[] = [];
  const { resultado: respuestas, registro } = await conRegistroDeLlamadas(() =>
    aLaVez(preguntas, async ({ vez, p }): Promise<Respuesta> => {
      const base = { vez, forma: p.forma, nombre: p.nombre };
      if (Date.now() - inicio > NO_LANZAR_DESDE_MS) return { ...base, ok: false, motivo: SIN_LANZAR };
      let texto: string;
      try {
        texto = await conTope(callLLM(p.prompt, {
          maxOutputTokens: 16000, sinTemperatura: true, modeloExacto: HAIKU_55_MODEL, outputConfig: { effort: ESFUERZO },
          etiqueta: { etapa: 'sin_etapa' },
        }), TOPE_POR_LLAMADA_MS);
      } catch (err) {
        const m = err instanceof Error ? err.message : String(err);
        return { ...base, ok: false, motivo: m === TOPE ? TOPE : FALLIDA };
      }
      if (p.forma === 'repartir') {
        const l = leerReparto(texto, p);
        if (l.ok) return { vez, forma: 'repartir', nombre: p.nombre, ok: true, reparto: l.valor };
        invalidas.push({ vez, caso: p.nombre, motivo: l.motivo, texto: texto.slice(0, 1500) });
        return { ...base, ok: false, motivo: l.motivo };
      }
      const l = leerColocacion(texto, p);
      if (l.ok) return { vez, forma: 'colocar', nombre: p.nombre, ok: true, colocada: l.valor };
      invalidas.push({ vez, caso: p.nombre, motivo: l.motivo, texto: texto.slice(0, 1500) });
      return { ...base, ok: false, motivo: l.motivo };
    }, A_LA_VEZ),
  );
  const duracionMs = Date.now() - inicio;

  const cuenta = contar(REPARTIR_POR_GRUPO, COLOCAR_POR_GRUPO, respuestas);
  const v = veredicto(cuenta);
  const fuera = registro.fueraDelDetalle;
  const tokens = {
    entrada: registro.peticiones.reduce((s, x) => s + x.tokens.entrada + x.tokens.escrituraCache + x.tokens.lecturaCache, 0)
      + (fuera ? fuera.tokens.entrada + fuera.tokens.escrituraCache + fuera.tokens.lecturaCache : 0),
    salida: registro.peticiones.reduce((s, x) => s + x.tokens.salida, 0) + (fuera ? fuera.tokens.salida : 0),
  };
  const paradas: Record<string, number> = {};
  for (const x of registro.peticiones) if (x.motivoDeParada) paradas[x.motivoDeParada] = (paradas[x.motivoDeParada] ?? 0) + 1;
  const todas = new Map<string, Tarjeta>([...REPARTIR_POR_GRUPO.flatMap(c => c.grupos.flatMap(g => g.tarjetas)), ...COLOCAR_POR_GRUPO.flatMap(c => [...c.conocidos, c.llega])].map(t => [t.id, t]));
  const enFallos = [...new Set(cuenta.fallos.flatMap(f => f.tarjetas))].map(id => todas.get(id)!).filter(Boolean);
  const porcentaje = (x: { total: number; aciertos: number }) => (x.total ? `${((x.aciertos / x.total) * 100).toFixed(1)} %` : '—');

  console.log(`[arbitro] veces=${veces} | llamadas=${cuenta.llamadas.total} | fallidas=${cuenta.llamadas.fallidas} | ilegibles=${cuenta.llamadas.ilegibles} | fusiones=${cuenta.porForma.repartir.distintos.fusiones + cuenta.porForma.colocar.distintos.fusiones} | duracion_ms=${duracionMs} | semilla=${semilla}`);
  return NextResponse.json({
    medida, semilla, cuando: new Date().toISOString(), duracionMs,
    veredicto: v.veredicto, motivos: v.motivos,
    cuenta: {
      repartir: { ...cuenta.porForma.repartir, porcentajeDeIguales: porcentaje(cuenta.porForma.repartir.iguales) },
      colocar: { ...cuenta.porForma.colocar, porcentajeDeIguales: porcentaje(cuenta.porForma.colocar.iguales) },
      llamadas: cuenta.llamadas,
    },
    /** Los casos «el mismo» de colocar con menos de 8 de 10: no cambian el veredicto. */
    mismosConMenosDeOcho: cuenta.mismosFlojos,
    porCaso: cuenta.porCaso,
    aparte: cuenta.aparte,
    noPuntuan: cuenta.noPuntuan,
    fallos: cuenta.fallos,
    tarjetasDeLosFallos: enFallos,
    respuestasInvalidas: invalidas,
    coste: {
      tokens, precioPorMillon: PRECIO,
      dolares: Number(((tokens.entrada * PRECIO.entrada + tokens.salida * PRECIO.salida) / 1e6).toFixed(4)),
    },
    peticiones: {
      total: registro.peticiones.length + (fuera ? fuera.peticiones : 0),
      reintentos: registro.peticiones.filter(x => x.intento > 1).length,
      noOk: registro.peticiones.filter(x => x.resultado !== 'ok').length,
      motivosDeParada: paradas,
    },
  });
}
