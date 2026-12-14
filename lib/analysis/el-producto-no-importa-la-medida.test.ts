import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * EL PRODUCTO NO IMPORTA NADA DE LA MEDIDA (fase 2 del identificador, director, 14/12/2026, 16:45). El enunciado, el
 * lector y la puerta viven en `lib/analysis`; la carpeta de medida (`app/api/admin/medida-f130/`) los importa de allí,
 * nunca al revés. El censo es por capacidad: todo `import … from '…'`, `export … from '…'` e `import('…')` de cualquier
 * fichero de código de `app`, `lib`, `components` y `worker` fuera de esa carpeta, y su especificador no puede nombrar
 * `medida-f130`. Las pruebas no son el producto y no cuentan: `identidad-con-lo-real.test.ts` usa como datos las listas
 * archivadas de la medida.
 */
const MEDIDA = 'app/api/admin/medida-f130/';

function codigo(dir: string, fuera: string[] = []): string[] {
  for (const e of readdirSync(dir)) {
    if (e === 'node_modules' || e.startsWith('.')) continue;
    const ruta = join(dir, e);
    if (statSync(ruta).isDirectory()) codigo(ruta, fuera);
    else if (/\.tsx?$/.test(e) && !/\.test\.tsx?$/.test(e)) fuera.push(ruta.replace(/\\/g, '/'));
  }
  return fuera;
}
/** Los especificadores de los import, export … from e import() de un fichero. */
export const especificadores = (t: string): string[] =>
  [...t.matchAll(/(?:\bfrom\s*|\bimport\s*\(\s*|\bimport\s+)['"]([^'"]+)['"]/g)].map(m => m[1]);

describe('el producto no importa nada de la medida', () => {
  const todos = ['app', 'lib', 'components', 'worker'].flatMap(d => codigo(d)).map(f => ({ f, t: readFileSync(f, 'utf8') }));

  it('ningún fichero fuera de la carpeta de medida importa de ella', () => {
    const quienes = todos.filter(x => !x.f.startsWith(MEDIDA) && especificadores(x.t).some(s => s.includes('medida-f130'))).map(x => x.f);
    expect(quienes).toEqual([]);
  });

  it('control positivo: el censo ve los imports, y la medida importa del producto lo que se movió', () => {
    expect(todos.length).toBeGreaterThan(200);
    expect(especificadores("import { x } from '@/app/api/admin/medida-f130/la-puerta';\nexport { y } from \"../medida-f130/b\";\nconst z = await import('./medida-f130/c');"))
      .toEqual(['@/app/api/admin/medida-f130/la-puerta', '../medida-f130/b', './medida-f130/c']);
    const deLaMedida = todos.filter(x => x.f.startsWith(MEDIDA)).flatMap(x => especificadores(x.t));
    expect(deLaMedida).toContain('@/lib/analysis/enunciado-del-arbitro');
    expect(deLaMedida).toContain('@/lib/analysis/la-puerta');
  });
});
