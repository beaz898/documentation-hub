/**
 * N TRABAJOS A LA VEZ, SIN OLAS: en cuanto acaba uno, sale el siguiente. El orden del resultado es el de la entrada.
 *
 * ⚠️ Copia a propósito de `app/api/admin/medida-f130/a-la-vez.ts` (11/12/2026), no un import: aquella carpeta es temporal
 * y nada de fuera puede importarla (`lib/analysis/el-producto-no-importa-la-medida.test.ts`). Muere con la sombra.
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
