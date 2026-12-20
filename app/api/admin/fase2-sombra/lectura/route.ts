import { NextRequest, NextResponse } from 'next/server';
import { callLLM } from '@/lib/analysis/llm-client';
import { HAIKU_55_MODEL } from '@/lib/llm/modelos';
import { conRegistroDeLlamadas } from '@/lib/observability/registro-de-llamadas';
import { entrarComoCasa } from '@/lib/admin/puerta-de-la-casa';
import { aLaVez } from '@/lib/fase2-sombra/a-la-vez';
import { organizacionQueSeLee, CADUCA_EL } from '@/lib/fase2-sombra/organizaciones';
import { leerLosDocumentos, leerUnRapido } from '@/lib/fase2-sombra/leer-de-la-base';
import type { Lote } from '@/lib/fase2-sombra/lotes';
import { variantePedida, lotesDeLaVariante, NOMBRES_DE_VARIANTE } from '@/lib/fase2-sombra/variantes';
import { listaDeMarcadas, listaDeInvalidas } from '@/lib/fase2-sombra/pasadas';
import { promptDelLote, ENUNCIADO, HUELLA_DEL_ENUNCIADO } from '@/lib/fase2-sombra/enunciado';
import { leerRespuestaDelLote } from '@/lib/fase2-sombra/lectura';
import { estadosDeLosLotes, type ResultadoDelLote } from '@/lib/fase2-sombra/estados';
import { contarLaPulsacion } from '@/lib/fase2-sombra/cuenta';
import { ANALIZADOS, type CodigoDelAnalizado } from '@/lib/fase2-sombra/exigencias';

/**
 * POST /api/admin/fase2-sombra/lectura?leer=ensayo — LA LECTURA BARATA DE LA FASE 2, EN SOMBRA Y FUERA DEL ANÁLISIS
 * (versión mínima para medir, `claude/Plan_Fase2_En_Sombra.md`; aprobada por el arquitecto el 20/12/2026, 20:40).
 *
 * ⚠️ ES LA ÚNICA RUTA DE LA CASA QUE LEE OTRA ORGANIZACIÓN QUE LA DE SU SESIÓN, con la de la profundidad.
 * Quien llama pasa por `entrarComoCasa`, con su sesión de siempre; la organización que se lee sale de la lista cerrada de
 * `lib/fase2-sombra/organizaciones.ts` (la casa y el ensayo, por id), que caduca el 31/01/2027. Primero la puerta (a
 * quien no es de la casa, 404) y después la caducidad (410), para que el 410 no le diga a nadie de fuera que existe.
 *
 * Relee los últimos rápidos de NOR-11 y NOR-10 ya guardados: no lanza ningún análisis. Por cada consulta, su trozo y el
 * mejor pasaje de cada documento que encontró (todas las parejas de la cola guardada, sin tope); Haiku 5.5 con esfuerzo
 * bajo marca las que hablan de lo mismo con un dato que podría chocar. Con `?ensayo=1`, los lotes y el primer prompt de
 * cada NOR, sin modelo. NO COBRA CRÉDITOS, NO ESCRIBE EN LA BASE, y el análisis no la usa (prueba de arquitectura en
 * `lib/fase2-sombra/enunciado.test.ts`). El pensamiento va con su defecto, como en el árbitro: el cliente de la API no
 * tiene la opción de apagarlo, y no se toca por una medida.
 *
 * `?variante=` (arquitecto, 22:05, punto 2): lote-bajo (la de siempre, sin el parámetro), lote-medio, consulta-bajo o
 * consulta-medio (`lib/fase2-sombra/variantes.ts`). Cada petición es UNA pasada; las tres de un botón las pide la página
 * una detrás de otra. Cada pasada devuelve además sus parejas marcadas y sus marcas inválidas, sin texto.
 */

export const maxDuration = 300;

const A_LA_VEZ = 10;
const NO_LANZAR_DESDE_MS = 200_000;
const TOPE_POR_LLAMADA_MS = 80_000;
const INTENTOS = 2;
const PRECIO = { entrada: 0.1, salida: 0.5 };
const [SIN_LANZAR, TOPE, FALLIDA] = ['sin_lanzar_por_tiempo', 'tope_por_llamada', 'llamada_fallida'] as const;

const conTope = <T,>(p: Promise<T>, ms: number) =>
  Promise.race([p, new Promise<never>((_, no) => setTimeout(() => no(new Error(TOPE)), ms))]);

export async function POST(req: NextRequest) {
  const entrada = await entrarComoCasa(req);
  if (!entrada.ok) return entrada.respuesta;
  const org = organizacionQueSeLee(req.nextUrl.searchParams.get('leer'), new Date());
  if (!org.ok) {
    return org.motivo === 'caducada'
      ? NextResponse.json({ error: `La lectura en sombra caducó el ${CADUCA_EL}: hay que borrarla.` }, { status: 410 })
      : NextResponse.json({ error: 'leer tiene que ser casa o ensayo' }, { status: 400 });
  }
  const variante = variantePedida(req.nextUrl.searchParams.get('variante'));
  if (!variante.ok) return NextResponse.json({ error: `variante tiene que ser ${NOMBRES_DE_VARIANTE.join(', ')}` }, { status: 400 });
  const supabase = entrada.supabase;
  const docs = await leerLosDocumentos(supabase, org.orgId);
  if (!docs.ok) return NextResponse.json({ error: docs.error }, { status: 500 });

  const porNor: { analizado: CodigoDelAnalizado; armada: Extract<Awaited<ReturnType<typeof leerUnRapido>>, { ok: true }>; lotes: Lote[] }[] = [];
  for (const analizado of ANALIZADOS) {
    const armada = await leerUnRapido(supabase, org.orgId, analizado, docs.docs);
    if (!armada.ok) return NextResponse.json({ error: armada.error }, { status: 409 });
    porNor.push({ analizado, armada, lotes: lotesDeLaVariante(armada.consultas, variante.reparto) });
  }
  const medida = `LA LECTURA BARATA EN SOMBRA (${HUELLA_DEL_ENUNCIADO}) sobre los últimos rápidos de ${ANALIZADOS.join(' y ')}, organización ${org.nombre}; variante ${variante.nombre}: ${HAIKU_55_MODEL}, esfuerzo ${variante.esfuerzo}, ${variante.reparto === 'lote' ? 'lotes de unos 8.000 tokens' : 'una consulta por llamada'}`;
  const preparacion = porNor.map(n => ({
    analizado: n.analizado, rapido: n.armada.rapidoCreado, consultas: n.armada.consultas.length,
    parejasParaLeer: n.lotes.reduce((s, l) => s + l.consultas.reduce((t, c) => t + c.pasajes.length, 0), 0),
    noLeibles: n.armada.noLeibles.length, lotes: n.lotes.length,
    tokensEstimados: n.lotes.reduce((s, l) => s + l.tokensEstimados, 0), controlDeLasFrases: n.armada.controlDeLasFrases,
  }));

  if (req.nextUrl.searchParams.get('ensayo') === '1') {
    return NextResponse.json({
      medida, variante: variante.nombre, ensayo: 'sin llamar al modelo', huella: HUELLA_DEL_ENUNCIADO, enunciado: ENUNCIADO, preparacion,
      primerPrompt: porNor.map(n => ({ analizado: n.analizado, prompt: n.lotes[0] ? promptDelLote(n.lotes[0]) : null })),
    });
  }

  const inicio = Date.now();
  const trabajos = porNor.flatMap(n => n.lotes.map(lote => ({ analizado: n.analizado, lote })));
  const ilegibles: { analizado: CodigoDelAnalizado; motivo: string; texto: string }[] = [];
  const { resultado, registro } = await conRegistroDeLlamadas(() =>
    aLaVez(trabajos, async ({ analizado, lote }): Promise<ResultadoDelLote> => {
      if (Date.now() - inicio > NO_LANZAR_DESDE_MS) return { lote, fallo: SIN_LANZAR };
      let texto: string;
      try {
        texto = await conTope(callLLM(promptDelLote(lote), {
          maxOutputTokens: 16000, sinTemperatura: true, modeloExacto: HAIKU_55_MODEL, outputConfig: { effort: variante.esfuerzo },
          etiqueta: { etapa: 'sin_etapa' }, intentos: INTENTOS,
        }), TOPE_POR_LLAMADA_MS);
      } catch (err) {
        return { lote, fallo: err instanceof Error && err.message === TOPE ? TOPE : FALLIDA };
      }
      const lectura = leerRespuestaDelLote(texto, lote);
      if (!lectura.ok) ilegibles.push({ analizado, motivo: lectura.motivo, texto: texto.slice(0, 500) });
      return { lote, lectura };
    }, A_LA_VEZ),
  );
  const duracionMs = Date.now() - inicio;

  const porAnalizado = porNor.map(n => {
    const deEste = resultado.filter((_, i) => trabajos[i].analizado === n.analizado);
    const e = estadosDeLosLotes(deEste);
    const cuenta = contarLaPulsacion(n.analizado, n.armada.cola, [...e.estados, ...n.armada.noLeibles]);
    const noLeiblesPorMotivo: Record<string, number> = {};
    for (const x of n.armada.noLeibles) noLeiblesPorMotivo[x.motivo] = (noLeiblesPorMotivo[x.motivo] ?? 0) + 1;
    return {
      ...cuenta, rapido: n.armada.rapidoCreado, controlDeLasFrases: n.armada.controlDeLasFrases, noLeiblesPorMotivo,
      lotes: { total: e.lotes, fallidos: e.lotesFallidos, consultasSinRespuesta: e.consultasSinRespuesta, marcasInvalidas: e.marcasInvalidas },
      marcadas: listaDeMarcadas(e.estados, cuenta.cola),
      invalidas: listaDeInvalidas(e.invalidas, cuenta.cola),
    };
  });

  const fuera = registro.fueraDelDetalle;
  const tokens = {
    entrada: registro.peticiones.reduce((s, x) => s + x.tokens.entrada + x.tokens.escrituraCache + x.tokens.lecturaCache, 0)
      + (fuera ? fuera.tokens.entrada + fuera.tokens.escrituraCache + fuera.tokens.lecturaCache : 0),
    salida: registro.peticiones.reduce((s, x) => s + x.tokens.salida, 0) + (fuera ? fuera.tokens.salida : 0),
  };
  const paradas: Record<string, number> = {};
  for (const x of registro.peticiones) if (x.motivoDeParada) paradas[x.motivoDeParada] = (paradas[x.motivoDeParada] ?? 0) + 1;

  console.log(`[fase2-sombra] variante=${variante.nombre} | lotes=${trabajos.length} | peticiones=${registro.peticiones.length} | duracion_ms=${duracionMs} | ` +
    porAnalizado.map(a => `leidas=${a.resumen.parejasLeidas} marcadas=${a.resumen.parejasMarcadas} encontrar=${a.encontrar.cumple} cribar=${a.cribar.cumple}`).join(' | '));
  return NextResponse.json({
    medida, variante: variante.nombre, huella: HUELLA_DEL_ENUNCIADO, cuando: new Date().toISOString(), duracionMs,
    resumen: porAnalizado.map(a => ({
      analizado: a.analizado, encontrar: a.encontrar.cumple, cribar: a.cribar.cumple,
      todosLosMarcados: a.reglas.todosLosMarcados.cumple, seisPrimeros: a.reglas.seisPrimeros.cumple,
      documentos: `${a.resumen.documentosConAlgunaMarca} con alguna marca de ${a.resumen.documentosConPasajes} leídos (${a.resumen.documentosEnLaCola} en la cola)`,
      parejas: `${a.resumen.parejasMarcadas} marcadas de ${a.resumen.parejasLeidas} leídas (${a.resumen.parejasGuardadas} guardadas)`,
    })),
    porAnalizado,
    respuestasIlegibles: ilegibles,
    coste: { tokens, precioPorMillon: PRECIO, dolares: Number(((tokens.entrada * PRECIO.entrada + tokens.salida * PRECIO.salida) / 1e6).toFixed(4)) },
    peticiones: {
      total: registro.peticiones.length + (fuera ? fuera.peticiones : 0),
      reintentos: registro.peticiones.filter(x => x.intento > 1).length,
      noOk: registro.peticiones.filter(x => x.resultado !== 'ok').length,
      motivosDeParada: paradas,
    },
  });
}
