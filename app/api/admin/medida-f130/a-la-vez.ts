/**
 * N TRABAJOS A LA VEZ, SIN OLAS (11/12/2026), para la ruta del árbitro. `runInBatches` espera a que acabe la ola entera
 * antes de lanzar la siguiente, así que cada ola tarda lo que su llamada más lenta; aquí, en cuanto acaba una, sale la
 * siguiente. Lo que cuesta es el tiempo de la ruta, que no puede pasar de `maxDuration`. El orden del resultado es el de
 * la entrada.
 */
export async function aLaVez<T, R>(items: readonly T[], trabajo: (item: T, i: number) => Promise<R>, n: number): Promise<R[]> {
  const salida = new Array<R>(items.length);
  let siguiente = 0;
  const obrero = async () => {
    while (siguiente < items.length) {
      const i = siguiente++;
      salida[i] = await trabajo(items[i], i);
    }
  };
  await Promise.all(Array.from({ length: Math.max(1, Math.min(n, items.length)) }, obrero));
  return salida;
}
