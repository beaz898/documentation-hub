import { NextRequest, NextResponse } from 'next/server';
import { callLLM } from '@/lib/analysis/llm-client';
import { HAIKU_55_MODEL } from '@/lib/llm/modelos';
import { conRegistroDeLlamadas } from '@/lib/observability/registro-de-llamadas';
import { aLaVez } from '../a-la-vez';
import { autorizar } from '../leer-de-la-base';
import { REPARTIR, type Tarjeta } from '../casos-del-arbitro';
import { REPARTIR_LA_LISTA } from '../casos-de-la-lista';
import { COLOCAR_TODOS, COLOCAR_TODOS_EN_LA_LISTA } from '../colocar-desde-las-etiquetas';
import {
  ENUNCIADOS, MOTIVOS_DE_LLAMADA, huellaDe, REPETICIONES, contar, leerColocacion, leerReparto, prepararColocar, prepararRepartir, veredicto,
  type Enunciado, type PreguntaPreparada, type Respuesta,
} from '../examen-del-arbitro';

/** Las dos formas, con botones aparte: juntas no caben en `maxDuration`. Colocar, con los casos generados desde las
 *  etiquetas (`../colocar-desde-las-etiquetas.ts`, 12/12). */
const FORMAS = {
  problema: { titulo: 'POR PROBLEMA', repartir: REPARTIR, colocar: COLOCAR_TODOS },
  lista: { titulo: 'LA LISTA ENTERA', repartir: REPARTIR_LA_LISTA, colocar: COLOCAR_TODOS_EN_LA_LISTA },
} as const;
const esEnunciado = (x: string | null): x is Enunciado => x === 'A' || x === 'B';
const [SIN_LANZAR, TOPE, FALLIDA] = MOTIVOS_DE_LLAMADA;

/**
 * POST /api/admin/medida-f130/arbitro — EL EXAMEN DEL ÁRBITRO (fase 0; director y arquitecto, 11/12/2026), TEMPORAL.
 * Qué mide y cómo, en `../examen-del-arbitro.ts`; los casos, en `../casos-del-arbitro.ts`, `../casos-de-la-lista.ts` y
 * `../colocar-desde-las-etiquetas.ts`. `?enunciado=A` o `?enunciado=B` es obligatorio (12/12: los dos candidatos, lado
 * a lado). Con `?ensayo=1`, el enunciado y los prompts de la primera repetición, sin modelo; sin él, las 10
 * repeticiones (el sondeo se retiró el 12/12). Con `?forma=lista`, LA LISTA ENTERA; sin ella, el examen por problema.
 * Cada enunciado y cada forma se pulsan y se cuentan aparte. Sólo administradores, caduca con la carpeta, NO COBRA
 * CRÉDITOS, NO ESCRIBE EN LA BASE, y el producto no lo usa. El modelo, Haiku 5.5 con esfuerzo bajo, por `llm-client`
 * (sus reintentos de red, 429 y 5xx, son los de siempre y salen contados en `peticiones`). Una respuesta ilegible no
 * se repite: es un fallo de su repetición.
 * EL TIEMPO, SIN TOCAR `maxDuration`: diez llamadas a la vez, sin olas (`aLaVez`); por problema son 30 por repetición
 * y la lista entera 36 (4 y 6 de repartir; 26 y 30 de colocar). Desde `NO_LANZAR_DESDE_MS` no se lanza ninguna más,
 * y una llamada que pase de `TOPE_POR_LLAMADA_MS` se da por fallida. Lo que no se lanza o se corta sale como llamada
 * fallida, con su motivo, y la pulsación no cuenta.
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
  const e = req.nextUrl.searchParams.get('enunciado');
  if (!esEnunciado(e)) return NextResponse.json({ error: 'falta ?enunciado=A o ?enunciado=B' }, { status: 400 });
  const enunciado = ENUNCIADOS[e];
  const huella = huellaDe(e);
  const forma = FORMAS[req.nextUrl.searchParams.get('forma') === 'lista' ? 'lista' : 'problema'];
  const veces = REPETICIONES;
  const preguntas: { vez: number; p: PreguntaPreparada }[] = [];
  for (let vez = 1; vez <= veces; vez++) {
    forma.repartir.forEach((c, i) => preguntas.push({ vez, p: prepararRepartir(c, vez, i, e) }));
    forma.colocar.forEach((c, i) => preguntas.push({ vez, p: prepararColocar(c, vez, i, e) }));
  }
  const medida = `EL EXAMEN DEL ÁRBITRO (fase 0), ENUNCIADO ${e} (${huella}), ${forma.titulo}: ${forma.repartir.length} consultas de repartir y ${forma.colocar.length} casos de colocar, ${veces} repeticiones; ${HAIKU_55_MODEL}, esfuerzo ${ESFUERZO}`;

  if (req.nextUrl.searchParams.get('ensayo') === '1') {
    return NextResponse.json({
      medida, ensayo: 'sin llamar al modelo', modelo: HAIKU_55_MODEL, esfuerzo: ESFUERZO, enunciado,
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

  const cuenta = contar([...forma.repartir], [...forma.colocar], respuestas);
  const v = veredicto(cuenta);
  const fuera = registro.fueraDelDetalle;
  const tokens = {
    entrada: registro.peticiones.reduce((s, x) => s + x.tokens.entrada + x.tokens.escrituraCache + x.tokens.lecturaCache, 0)
      + (fuera ? fuera.tokens.entrada + fuera.tokens.escrituraCache + fuera.tokens.lecturaCache : 0),
    salida: registro.peticiones.reduce((s, x) => s + x.tokens.salida, 0) + (fuera ? fuera.tokens.salida : 0),
  };
  const paradas: Record<string, number> = {};
  for (const x of registro.peticiones) if (x.motivoDeParada) paradas[x.motivoDeParada] = (paradas[x.motivoDeParada] ?? 0) + 1;
  const todas = new Map<string, Tarjeta>([...forma.repartir.flatMap(c => c.grupos.flatMap(g => g.tarjetas)), ...forma.colocar.flatMap(c => [...c.conocidos, c.llega])].map(t => [t.id, t]));
  const enFallos = [...new Set(cuenta.fallos.flatMap(f => f.tarjetas))].map(id => todas.get(id)!).filter(Boolean);
  const porcentaje = (x: { total: number; aciertos: number }) => (x.total ? `${((x.aciertos / x.total) * 100).toFixed(1)} %` : '—');

  console.log(`[arbitro] veces=${veces} | llamadas=${cuenta.llamadas.total} | fallidas=${cuenta.llamadas.fallidas} | ilegibles=${cuenta.llamadas.ilegibles} | fusiones=${cuenta.porForma.repartir.distintos.fusiones + cuenta.porForma.colocar.distintos.fusiones} | duracion_ms=${duracionMs} | enunciado=${e}`);
  return NextResponse.json({
    medida, cuando: new Date().toISOString(), duracionMs,
    veredicto: v.veredicto, motivos: v.motivos,
    cuenta: {
      repartir: { ...cuenta.porForma.repartir, porcentajeDeIguales: porcentaje(cuenta.porForma.repartir.iguales) },
      colocar: { ...cuenta.porForma.colocar, porcentajeDeIguales: porcentaje(cuenta.porForma.colocar.iguales) },
      llamadas: cuenta.llamadas,
    },
    /** Los casos «el mismo» de colocar con menos de 8 de 10: no cambian el veredicto. */
    mismosConMenosDeOcho: cuenta.mismosFlojos,
    porCaso: cuenta.porCaso,
    aparteElCasoCYLaEtiqueta: cuenta.aparte,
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
