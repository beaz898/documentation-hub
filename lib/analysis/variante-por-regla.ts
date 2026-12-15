import { pasanLaPuerta, type LadoUbicado, type LadosDeLaTarjeta } from './la-puerta';

/**
 * LA VARIANTE, POR REGLA (a′; director, 14/12/2026, 19:45, sobre la medida en seco de Code). Sólo en el camino ENCENDIDO
 * y antes del árbitro (`identidad-con-arbitro.ts`): dos tarjetas del mismo candidato son EL MISMO ERROR, sin preguntar,
 * si en un lado la cita es LA MISMA y en el otro la de una está DENTRO de la de la otra (o también es la misma). Todo
 * por posición, sobre el texto normalizado, con las apariciones que usa la puerta. Y tienen que pasar la puerta, salvo
 * que las dos citas sean las mismas en los dos lados.
 * Lo decidió el director con su coste delante: dos datos distintos citados así (la frase entera en un lado; en el otro,
 * un trozo y la frase entera) quedan en una línea, que enseña las dos frases y cuyo título nombra uno solo.
 * Sin el requisito de «la misma en un lado» (la a) ancha), la medida dio seis fusiones malas: el ejemplo de la reunión
 * del enunciado A5 y cinco cadenas de una tarjeta ancha. Con él, ninguna.
 * TODO PAR DE LA VARIANTE QUE PASA LA PUERTA ES «EL MISMO» PARA LA REGLA DEL TRAMO (`esElMismo`): en un lado se comparte
 * el 100 % de la cita (la misma), y en el otro la más corta está entera dentro de la otra, con 20 o más caracteres por la
 * puerta. Por eso apagar no deshace lo que junta (`deshacer-lo-juntado.ts`): la fase 1 lo juntaría igual. Lo vigila
 * `variante-por-regla.test.ts`.
 */
type Tramo = { inicio: number; fin: number };
const tramos = (l: LadoUbicado): Tramo[] => l.apariciones.map(a => a.normalizado);

/** La misma cita, en el mismo sitio. */
export function laMisma(x: LadoUbicado, y: LadoUbicado): boolean {
  return tramos(x).some(a => tramos(y).some(b => a.inicio === b.inicio && a.fin === b.fin));
}

/** La de `x` está dentro de la de `y`, en el mismo sitio. */
export function dentroDe(x: LadoUbicado, y: LadoUbicado): boolean {
  return tramos(x).some(a => tramos(y).some(b => b.inicio <= a.inicio && a.fin <= b.fin));
}

const unaEnOtra = (x: LadoUbicado, y: LadoUbicado) => dentroDe(x, y) || dentroDe(y, x);

/** ¿Son variantes la una de la otra? */
export function esVariante(x: LadosDeLaTarjeta, y: LadosDeLaTarjeta): boolean {
  if (!x.analizado || !x.candidato || !y.analizado || !y.candidato) return false;
  const [ia, ic] = [laMisma(x.analizado, y.analizado), laMisma(x.candidato, y.candidato)];
  if (ia && ic) return true;
  if (!pasanLaPuerta(x, y)) return false;
  return (ia && unaEnOtra(x.candidato, y.candidato)) || (ic && unaEnOtra(x.analizado, y.analizado));
}

/** ¿La ancha CONTIENE a la estrecha? En los dos lados, la de la estrecha dentro de la de la ancha, y no la misma en los
 *  dos (15/12/2026: `arbitro.absorbidas_mas_anchas`, lo que haría el paso 2). */
export function contiene(ancha: LadosDeLaTarjeta, estrecha: LadosDeLaTarjeta): boolean {
  if (!ancha.analizado || !ancha.candidato || !estrecha.analizado || !estrecha.candidato) return false;
  if (laMisma(ancha.analizado, estrecha.analizado) && laMisma(ancha.candidato, estrecha.candidato)) return false;
  return dentroDe(estrecha.analizado, ancha.analizado) && dentroDe(estrecha.candidato, ancha.candidato);
}

/**
 * LAS PIEZAS DE LA VARIANTE (15/12/2026, decisión del director de la tarde: dos líneas que ya existen no se juntan nunca
 * por la regla a través de una tercera que las abarca). `variantes`: los pares que la regla puede juntar (entre dos ids,
 * por TODAS sus tarjetas y sin D2; con una sin id, por la que enseña: `repartir-en-la-puerta.ts`).
 *   · UNA AMBIGUA no se junta por la regla con ninguna: es variante de dos que entre sí no lo son. Va a la puerta con el
 *     grupo y la decide el árbitro, como antes de a′.
 *   · Las demás se juntan con sus variantes. Así cada pieza es de tarjetas que son variante todas de todas: si b no es
 *     ambigua, dos variantes suyas lo son entre sí. La variante no es transitiva (la ancha del comité es «la misma» que
 *     las dos frases y las dos no lo son entre sí), y por eso no hay cadena.
 * La cabeza de cada pieza es la de citas más largas. `porCadena` cuenta las que van en una pieza sin ser variante directa
 * de su cabeza: con esta regla es 0 siempre, y es el vigilante de esa propiedad. `pares`: los que unen, en orden.
 */
export function piezasDeLaVariante(
  claves: readonly string[], variantes: ReadonlyArray<readonly [string, string]>, largo: (clave: string) => number,
) {
  const de = (a: string, b: string) => `${a}|${b}`;
  const directo = new Set(variantes.filter(([a, b]) => a !== b).flatMap(([a, b]) => [de(a, b), de(b, a)]));
  const vecinos = (k: string) => claves.filter(j => directo.has(de(k, j)));
  const ambiguas = new Set(claves.filter(k => { const n = vecinos(k); return n.some((a, x) => n.slice(x + 1).some(b => !directo.has(de(a, b)))); }));
  const raiz = new Map(claves.map(k => [k, k]));
  const buscar = (k: string): string => (raiz.get(k) === k ? k : buscar(raiz.get(k)!));
  const pares: Array<[string, string]> = [];
  for (const [a, b] of variantes) {
    if (!raiz.has(a) || !raiz.has(b) || ambiguas.has(a) || ambiguas.has(b)) continue;
    const [ra, rb] = [buscar(a), buscar(b)];
    if (ra !== rb) raiz.set(rb, ra);
    pares.push([a, b]);
  }
  const cabeza = new Map<string, string>();
  for (const k of claves) {
    const r = buscar(k);
    const c = cabeza.get(r);
    if (c === undefined || largo(k) > largo(c)) cabeza.set(r, k);
  }
  const porCadena = claves.filter(k => { const c = cabeza.get(buscar(k))!; return k !== c && !directo.has(de(k, c)); }).length;
  return { pieza: buscar, cabezaDe: (k: string) => cabeza.get(buscar(k))!, porCadena, pares, ambiguas: ambiguas.size };
}
