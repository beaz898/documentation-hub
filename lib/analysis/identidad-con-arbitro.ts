import { absorber, cerrarAbsorbidas, lasDe, type CuentasDeLasAbsorbidas } from './absorbidas';
import { HUELLA_DE_LA_PREGUNTA } from './enunciado-del-arbitro';
import { huellaDeLaCita, TOPE_DE_ALIAS } from './identidad-de-hallazgos';
import type { IdentidadDelHallazgo, JuntadoAlHallazgo } from './identidad-del-hallazgo';
import type { PosicionDelHallazgo } from './posicion-de-las-citas';
import { largo, lineaDe, pegar, type Contradiccion, type Decision, type Linea, type Preparado } from './lo-recordado';
import type { Miembro, Preparacion } from './preparar-con-arbitro';
import { parDe, type Reparto } from './repartir-en-la-puerta';

/**
 * EL IDENTIFICADOR CON EL ÁRBITRO (fase 2, director, 14/12/2026, 16:45). Es el camino ENCENDIDO; el apagado es la fase 1
 * (`identidad-de-hallazgos.ts`) tras deshacer lo juntado (`deshacer-lo-juntado.ts`). Para las tarjetas de prosa:
 *   1. LOS CONOCIDOS, como en la fase 1: cada id enseña su tarjeta de la pasada más reciente.
 *   2. LA CITA EXACTA (b del director): una tarjeta cuya huella está en los alias de un id es de ese id, sin preguntar; y
 *      dos tarjetas desconocidas con la misma huella son una.
 *   3. LA PUERTA (a): por candidato, sobre las que enseñan los conocidos y las desconocidas (`la-puerta.ts`). Fuera de la
 *      puerta, errores distintos sin preguntar. EL 40 % Y LA OPCIÓN C YA NO DECIDEN AQUÍ (d): ni `elegir` entre
 *      desconocidas ni colocar con `esElMismo`. (`elegir` sólo escoge qué variante enseña un id editado, como hoy.)
 *   3′. LA VARIANTE, POR REGLA (a′, director, 14/12, 19:45; `variante-por-regla.ts`), antes del árbitro: lo que junta no
 *      se pregunta, manda sobre un «distintos» guardado y al árbitro le llega como una sola tarjeta (la cabeza de su
 *      pieza, la de citas más largas). D2 vale entre dos ids. El juntado lleva `regla: 'variante'`: apagar no lo deshace.
 *      Desde el 15/12 (a, director): entre dos ids, por TODAS sus tarjetas; una variante de dos que entre sí no se juntan
 *      no se junta por la regla con ninguna; sin cadena (`repartir-en-la-puerta.ts`, `piezasDeLaVariante`).
 *   4. EL ÁRBITRO (c), sólo en los grupos de la puerta con algún par SIN DECIDIR (`decisiones-del-arbitro.ts`). D2 DEL
 *      DIRECTOR: un par con una tarjeta descartada y otra que no NO SE PREGUNTA y no se junta (quedan dos líneas). Como
 *      mucho `TOPE_DE_GRUPOS` grupos por pasada; el resto, a la siguiente.
 *   5. LO QUE SE JUNTA: lo ya decidido igual, y lo que junta el árbitro en un grupo con respuesta. Nunca un par decidido
 *      distinto ni uno de D2. Sin respuesta válida (fallida, cortada o ilegible: `null`), de ese grupo no se junta nada
 *      nuevo y sus pares siguen sin decidir. Con respuesta, cada par sin decidir queda decidido: igual si acaba en el
 *      mismo id, distinto si no. UN PAR DECIDIDO NO CAMBIA NUNCA: no se vuelve a preguntar.
 *   6. AL JUNTAR DOS O MÁS IDS se enseña la tarjeta de citas más largas, y SOBREVIVE SU ID (así deshacer devuelve a cada
 *      tarjeta el suyo). Los demás pasan a `juntados` con su tarjeta entera (D1 (a)), y sus alias al superviviente. La
 *      línea conserva la fecha más antigua y el sitio y el grupo de la primera, como `pegar`. Una desconocida que se
 *      junta con un conocido es un alias suyo: la tarjeta que enseña el conocido no cambia. Desde el 15/12 (e), toda sin
 *      id que se junta (con un conocido o en un id nuevo) queda además ENTERA en `absorbidas` (`absorbidas.ts`).
 * Todo id que pasó por un reparto con respuesta queda `por: 'arbitro'`, con la huella de la pregunta; y lo que se vuelve
 * a juntar por una decisión suya o lleva juntados suyos, con la pregunta con que se juntaron (la marca de e), 19:17).
 * LOS TRES FICHEROS (15/12/2026): los pasos 1 y 2, en `preparar-con-arbitro.ts`; los 3, 3′ y 4, en
 * `repartir-en-la-puerta.ts`; los 5 y 6, aquí. Se reexportan desde aquí para quien los importaba de este fichero.
 */
export { TOPE_DE_GRUPOS, parDe, repartirEnLaPuerta, type GrupoAPreguntar, type GrupoDeLaPuerta, type Reparto } from './repartir-en-la-puerta';
export { prepararConArbitro, type Miembro, type Preparacion } from './preparar-con-arbitro';
export const TOPE_DE_JUNTADOS = 16;
export const TOPE_DE_DISTINTOS = 64;

export interface CuentasDelArbitro extends CuentasDeLasAbsorbidas {
  idsJuntados: number; aliasPorArbitro: number; idsNuevos: number; paresIguales: number; paresDistintos: number;
  contraLoRecordado: number; juntadosRecortados: number; distintosRecortados: number; aliasRecortados: number; enElTope: number;
  /** Tarjetas que juntó la regla de la variante (con id y sin él): las uniones que hizo. */
  juntadasPorVariante: number;
}

/** Pasos 5 y 6: con las respuestas (la intersección de las tres por grupo, o `null`), quién es quién. */
export function decidirConArbitro(
  prep: Preparado, prepa: Preparacion, reparto: Reparto, respuestas: ReadonlyMap<string, string[][] | null>,
  nuevas: readonly Contradiccion[], ahora: string, nuevoId: () => string,
): Decision & { cuentas: CuentasDelArbitro } {
  const c: CuentasDelArbitro = { idsJuntados: 0, aliasPorArbitro: 0, idsNuevos: 0, paresIguales: 0, paresDistintos: 0, contraLoRecordado: 0, juntadosRecortados: 0, distintosRecortados: 0, aliasRecortados: 0, enElTope: 0, juntadasPorVariante: 0, absorbidasRecortadas: 0, absorbidasMasAnchas: 0 };
  const raiz = new Map(prepa.miembros.map(m => [m.clave, m.clave]));
  const buscar = (x: string): string => (raiz.get(x) === x ? x : buscar(raiz.get(x)!));
  const unir = (a: string, b: string): boolean => {
    const [ra, rb] = [buscar(a), buscar(b)];
    if (ra === rb) return true;
    const xs = prepa.miembros.filter(m => buscar(m.clave) === ra);
    const ys = prepa.miembros.filter(m => buscar(m.clave) === rb);
    if (xs.some(x => ys.some(y => reparto.prohibidos.has(parDe(x.clave, y.clave))))) return false;
    raiz.set(rb, ra);
    return true;
  };
  // Primero la variante (por regla), con su propia cuenta de quién va con quién: lo que junte después el árbitro no lo es.
  const raizV = new Map(prepa.miembros.map(m => [m.clave, m.clave]));
  const buscarV = (x: string): string => (raizV.get(x) === x ? x : buscarV(raizV.get(x)!));
  for (const [a, b] of reparto.porVariante) {
    const antes = buscar(a) !== buscar(b);
    if (!unir(a, b)) continue;
    if (antes) c.juntadasPorVariante += 1;
    raizV.set(buscarV(b), buscarV(a));
  }
  // Lo ya decidido igual: al juntarlo, el que no se enseña queda en `juntados` sin la marca de la variante, y por eso
  // la línea sale por el árbitro, con su pregunta (abajo, `suyos`).
  for (const [a, b] of reparto.yaIguales) unir(a, b);
  const conRespuesta = new Set<string>();
  for (const g of reparto.grupos) {
    const errores = g.preguntar ? respuestas.get(g.clave) : undefined;
    if (!errores) continue;
    for (const m of g.miembros) conRespuesta.add(m);
    // Cada par del error, no sólo el primero con los demás: si el primero no puede juntarse con nadie (D2), los otros
    // sí pueden entre ellos.
    for (const e of errores) for (let x = 0; x < e.length; x++) for (let y = x + 1; y < e.length; y++) if (!unir(e[x], e[y])) c.contraLoRecordado += 1;
  }

  const finales = new Map<string, Miembro[]>();
  for (const m of prepa.miembros) finales.set(buscar(m.clave), [...(finales.get(buscar(m.clave)) ?? []), m]);
  const puentes = [...prepa.puentes];
  const lineas: Linea[] = [];
  const nuevaDe = new Map<Contradiccion, Contradiccion>();
  const idFinal = new Map<string, string>();
  const salidas: Array<{ hallazgo: IdentidadDelHallazgo; destino: { hallazgo?: IdentidadDelHallazgo }; distintos: Set<string> }> = [];
  const deLaVivo = (vivo: number) => prep.vivos[vivo];

  for (const ms of finales.values()) {
    const conocidosM = ms.filter(m => m.conocido !== undefined);
    const conocidos = conocidosM.map(m => prepa.bloques[m.conocido!]);
    const claveDe = (b: (typeof conocidos)[number]) => conocidosM[conocidos.indexOf(b)].clave;
    const desconocidos = ms.filter(m => m.conocido === undefined);
    const marcas = conocidos.map(b => b.marcas);
    let id: string;
    let destino: { hallazgo?: IdentidadDelHallazgo };
    let previos: string[];
    const nuevosAlias: string[] = [];
    const juntados: JuntadoAlHallazgo[] = marcas.flatMap(h => (Array.isArray(h.juntados) ? h.juntados : []));
    const distintos = new Set(marcas.flatMap(h => (Array.isArray(h.distintos) ? h.distintos : [])));
    const absorbidas = lasDe(marcas);
    let ensenada: { huella: string; d: Contradiccion; p: PosicionDelHallazgo };
    if (conocidos.length > 0) {
      const enseña = conocidos.reduce((a, b) => (largo(b.linea.d) > largo(a.linea.d) ? b : a));
      const linea = enseña.linea;
      id = enseña.id;
      const h0 = huellaDeLaCita(linea.d);
      previos = [h0, ...enseña.previos.filter(h => h !== h0)];
      const piezaDeLaQueSeEnseña = buscarV(claveDe(enseña));
      ensenada = { huella: h0, d: linea.d, p: linea.posicion };
      for (const o of conocidos) {
        if (o === enseña) continue;
        c.idsJuntados += 1;
        const { hallazgo: _h, memoria: _m, posicion: _p, ...tarjeta } = o.linea.d;
        const regla = buscarV(claveDe(o)) === piezaDeLaQueSeEnseña ? { regla: 'variante' as const } : {};
        juntados.push({ id: o.id, alias: [...o.previos], desde: o.linea.desde, cuando: ahora, tarjeta, ...regla });
        nuevosAlias.push(...o.previos);
        puentes.push(o.linea.d);
        if (o.linea.desde < linea.desde) linea.desde = o.linea.desde;
        if (o.linea.puesto < linea.puesto) { linea.puesto = o.linea.puesto; linea.grupo = o.linea.grupo; }
        if (o.linea.reencontrado) linea.reencontrado = true;
      }
      for (const u of desconocidos) {
        const porVariante = buscarV(u.clave) === piezaDeLaQueSeEnseña;
        if (!porVariante) c.aliasPorArbitro += 1;
        absorber(absorbidas, u.d, u.huella, ahora, porVariante);
        nuevosAlias.push(u.huella);
        puentes.push(u.d, ...u.iguales);
        if (u.vivo !== undefined) pegar(linea, deLaVivo(u.vivo));
        if (u.juez || u.iguales.length > 0) linea.reencontrado = true;
      }
      lineas.push(linea);
      destino = linea;
    } else {
      const enseña = desconocidos.reduce((a, b) => (largo(b.d) > largo(a.d) ? b : a));
      id = nuevoId();
      c.idsNuevos += 1;
      previos = [enseña.huella];
      ensenada = { huella: enseña.huella, d: enseña.d, p: enseña.p };
      const delJuez = desconocidos.some(u => u.juez || u.iguales.length > 0);
      if (enseña.vivo !== undefined) {
        const linea = lineaDe(prep, enseña.vivo);
        for (const u of desconocidos) if (u !== enseña && u.vivo !== undefined) pegar(linea, deLaVivo(u.vivo));
        if (delJuez) linea.reencontrado = true;
        ensenada = { huella: enseña.huella, d: linea.d, p: linea.posicion };
        lineas.push(linea);
        destino = linea;
      } else {
        const nueva: Contradiccion = { ...enseña.d, memoria: { encontradaPorElJuez: true, desde: ahora } };
        nuevaDe.set(enseña.d, nueva);
        destino = nueva;
      }
      for (const u of desconocidos) {
        if (u !== enseña) { nuevosAlias.push(u.huella); puentes.push(u.d); absorber(absorbidas, u.d, u.huella, ahora, buscarV(u.clave) === buscarV(enseña.clave)); }
        puentes.push(...u.iguales);
      }
    }
    for (const m of ms) idFinal.set(m.clave, id);
    const suyos = juntados.filter(j => j.regla !== 'variante');
    const porArbitro = ms.some(m => conRespuesta.has(m.clave)) || marcas.some(h => h.por === 'arbitro') || suyos.length > 0;
    const enunciado = ms.some(m => conRespuesta.has(m.clave))
      ? HUELLA_DE_LA_PREGUNTA
      : marcas.find(h => h.enunciado)?.enunciado ?? suyos.map(j => reparto.enunciadoDe(j.id)).find(e => e !== undefined);
    const sobranJ = Math.max(0, juntados.length - TOPE_DE_JUNTADOS);
    c.juntadosRecortados += sobranJ;
    const lasAbsorbidas = cerrarAbsorbidas(absorbidas, ensenada, prep.posicion, c);
    const hallazgo: IdentidadDelHallazgo = {
      id, alias: cerrar(previos, nuevosAlias, c), por: porArbitro ? 'arbitro' : 'reglas',
      ...(enunciado ? { enunciado } : {}),
      ...(juntados.length > 0 ? { juntados: juntados.slice(sobranJ) } : {}),
      ...(lasAbsorbidas.length > 0 ? { absorbidas: lasAbsorbidas } : {}),
    };
    for (const j of juntados) distintos.delete(j.id);
    salidas.push({ hallazgo, destino, distintos });
  }

  // Los pares sin decidir de los grupos con respuesta quedan decididos, en ids.
  const nuevosDistintos = new Map<string, Set<string>>();
  for (const [clave, pares] of reparto.sinDecidir) {
    if (!respuestas.get(clave)) continue;
    for (const [x, y] of pares) {
      const [ix, iy] = [idFinal.get(x)!, idFinal.get(y)!];
      if (ix === iy) { c.paresIguales += 1; continue; }
      c.paresDistintos += 1;
      for (const [a, b] of [[ix, iy], [iy, ix]]) nuevosDistintos.set(a, new Set([...(nuevosDistintos.get(a) ?? []), b]));
    }
  }
  for (const s of salidas) {
    const todos = [...s.distintos, ...(nuevosDistintos.get(s.hallazgo.id) ?? [])].filter((x, i, xs) => x !== s.hallazgo.id && xs.indexOf(x) === i);
    const sobran = Math.max(0, todos.length - TOPE_DE_DISTINTOS);
    c.distintosRecortados += sobran;
    s.destino.hallazgo = todos.length > 0 ? { ...s.hallazgo, distintos: todos.slice(sobran) } : s.hallazgo;
  }

  // Lo que trae el juez, en su orden: las de tabla tal cual (con la marca, como la fase 1) y las prosa que quedan nuevas.
  const lasNuevas: Contradiccion[] = [];
  for (const d of nuevas) {
    if (d.origen === 'diff_tabular') lasNuevas.push({ ...d, memoria: { encontradaPorElJuez: true, desde: ahora } });
    else if (nuevaDe.has(d)) lasNuevas.push(nuevaDe.get(d)!);
  }
  return { lineas, nuevas: lasNuevas, puentes, fundidosPorLaCorta: prepa.fundidosPorLaCorta, cuentas: c };
}

/** Los alias: los de antes (la que se enseña, primero) y detrás los de esta pasada; con el tope, fuera los que entraron antes. */
function cerrar(previos: readonly string[], nuevos: readonly string[], c: CuentasDelArbitro): string[] {
  const todos: string[] = [];
  for (const h of [...previos, ...nuevos]) if (!todos.includes(h)) todos.push(h);
  if (todos.length <= TOPE_DE_ALIAS) return todos;
  c.enElTope += 1;
  let sobran = todos.length - TOPE_DE_ALIAS;
  c.aliasRecortados += sobran;
  return todos.filter((_, i) => (sobran > 0 && i !== 0 ? (sobran -= 1, false) : true));
}
