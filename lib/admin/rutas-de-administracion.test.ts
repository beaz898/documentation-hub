import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { DE_LA_CASA, DE_PRODUCTO, EXCEPCIONES, ENVOLTORIOS_DE_LA_PUERTA, LEEN_OTRA_ORGANIZACION } from './rutas-de-administracion';

/**
 * TEST DE ARQUITECTURA DE `app/api/admin` (arquitecto, 17/12/2026, 08:50). Recorre las carpetas con `route.ts` y falla si
 * una no está en ninguna lista, si está en dos, si una lista nombra una que no existe, o si una de la casa no pasa por
 * `entrarComoCasa` en cada uno de sus manejadores. Lee código, no lo ejecuta.
 */

const RAIZ = join('app', 'api', 'admin');

function rutas(dir: string = RAIZ): string[] {
  const fuera: string[] = [];
  for (const n of readdirSync(dir)) {
    const p = join(dir, n);
    if (statSync(p).isDirectory()) fuera.push(...rutas(p));
    else if (n === 'route.ts') fuera.push(relative(RAIZ, dir).split(sep).join('/'));
  }
  return fuera.sort();
}

const texto = (carpeta: string) => readFileSync(join(RAIZ, ...carpeta.split('/'), 'route.ts'), 'utf8');
const manejadores = (t: string) => (t.match(/export\s+async\s+function\s+(GET|POST|PUT|PATCH|DELETE)\b/g) ?? []).length;
const llamadas = (t: string, nombre: string) => (t.match(new RegExp(`\\b${nombre}\\(`, 'g')) ?? []).length;

/** Un envoltorio vale si su fichero llama a la puerta, o a otro envoltorio que la llama. */
function envoltorioValido(nombre: string, vistos: Set<string> = new Set()): boolean {
  if (vistos.has(nombre)) return false;
  vistos.add(nombre);
  const t = readFileSync(ENVOLTORIOS_DE_LA_PUERTA[nombre], 'utf8');
  if (llamadas(t, 'entrarComoCasa') > 0 && t.includes("from '@/lib/admin/puerta-de-la-casa'")) return true;
  return Object.keys(ENVOLTORIOS_DE_LA_PUERTA).some(o => o !== nombre && llamadas(t, o) > 0 && envoltorioValido(o, vistos));
}

/** Cuántas veces pasa por la puerta un fichero de ruta: directa, o por un envoltorio válido importado. */
function pasosPorLaPuerta(t: string): number {
  let n = t.includes("from '@/lib/admin/puerta-de-la-casa'") ? llamadas(t, 'entrarComoCasa') : 0;
  for (const nombre of Object.keys(ENVOLTORIOS_DE_LA_PUERTA)) {
    if (llamadas(t, nombre) > 0 && new RegExp(`import\\s*\\{[^}]*\\b${nombre}\\b`).test(t) && envoltorioValido(nombre)) {
      n += llamadas(t, nombre);
    }
  }
  return n;
}

describe('las rutas de app/api/admin, cada una en su lista', () => {
  const todas = rutas();
  const listadas = [...DE_LA_CASA, ...DE_PRODUCTO, ...Object.keys(EXCEPCIONES)];

  it('CONTROL POSITIVO: el recorrido encuentra las 27 de hoy', () => {
    expect(todas.length).toBe(27);
    expect(todas).toContain('medida-f130/arbitro');
    expect(todas).toContain('purge-expired');
  });

  it('ninguna ruta sin lista', () => {
    const sin = todas.filter(r => !listadas.includes(r));
    expect(sin, `rutas sin lista: ${sin.join(', ')}`).toEqual([]);
  });

  it('ninguna ruta en dos listas', () => {
    const dobles = listadas.filter((r, i) => listadas.indexOf(r) !== i);
    expect(dobles).toEqual([]);
  });

  it('ninguna lista nombra una ruta que no existe', () => {
    const fantasmas = listadas.filter(r => !todas.includes(r));
    expect(fantasmas).toEqual([]);
  });

  it('cada manejador de una ruta de la casa pasa por la puerta', () => {
    const malas = DE_LA_CASA.filter(r => {
      const t = texto(r);
      return manejadores(t) === 0 || pasosPorLaPuerta(t) < manejadores(t);
    });
    expect(malas, `rutas de la casa sin puerta: ${malas.join(', ')}`).toEqual([]);
  });

  it('CONTROL NEGATIVO: las de producto y la excepción no pasan por la puerta (el detector sabe decir que no)', () => {
    for (const r of [...DE_PRODUCTO, ...Object.keys(EXCEPCIONES)]) expect(pasosPorLaPuerta(texto(r)), r).toBe(0);
  });

  it('cada envoltorio llama de verdad a la puerta', () => {
    for (const nombre of Object.keys(ENVOLTORIOS_DE_LA_PUERTA)) expect(envoltorioValido(nombre), nombre).toBe(true);
  });

  it('la excepción conserva su secreto', () => {
    const t = texto('purge-expired');
    expect(t).toContain('process.env.ADMIN_SECRET');
    expect(t).toContain("req.headers.get('authorization')");
  });
});

describe('las páginas de la casa', () => {
  const paginas = (dir: string = RAIZ): string[] => readdirSync(dir).flatMap(n => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? paginas(p) : n === 'page.tsx' ? [p] : [];
  });
  it('CONTROL POSITIVO: hay páginas debajo de app/api/admin (hoy, la de limpieza y la de medida)', () => {
    expect(paginas().length).toBeGreaterThanOrEqual(2);
  });
  it('el layout que las envuelve da 404 a quien no es de la casa', () => {
    const t = readFileSync(join(RAIZ, 'layout.tsx'), 'utf8');
    expect(t).toMatch(/if \(!\(await laSesionEsDeLaCasa\(\)\)\) notFound\(\);/);
    expect(t).toContain("from '@/lib/admin/puerta-de-la-casa'");
  });
});

describe('la puerta, cableada como dice', () => {
  const t = readFileSync(join('lib', 'admin', 'puerta-de-la-casa.ts'), 'utf8');
  it('saca la organización de memberships por resolverOrg, nunca de user_metadata', () => {
    expect(t).toMatch(/resolverOrg\(supabase, user\.id\)/);
    expect(t).not.toMatch(/user_metadata/);
  });
  it('decide con decidirEntrada y la variable de la casa, en la ruta y en la página', () => {
    expect(t.match(/decidirEntrada\(user !== null, org, process\.env\[VARIABLE_DE_LA_CASA\]\)/g)?.length).toBe(2);
  });
  it('a quien no pasa, 404 sin cuerpo', () => {
    expect(t).toMatch(/new NextResponse\(null, \{ status: 404 \}\)/);
    expect(t).not.toMatch(/status: 40[13]/);
  });
});

/**
 * LAS QUE LEEN OTRA ORGANIZACIÓN (arquitecto, 20/12/2026, 20:40, punto 2a). La capacidad es importar la lista cerrada
 * de `lib/fase2-sombra/organizaciones.ts`: el censo busca quién la importa en todo el código, no quién se llama así.
 */
describe('las rutas de la casa que leen otra organización', () => {
  const ficheros = (dir: string): string[] => readdirSync(dir).flatMap(n => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? ficheros(p) : /\.(ts|tsx)$/.test(n) && !n.includes('.test.') ? [p] : [];
  });
  const importanLaLista = [...ficheros('app'), ...ficheros('lib'), ...ficheros('components'), ...ficheros(join('worker', 'src'))]
    .filter(f => /(from|import)\s*\(?\s*['"][^'"]*fase2-sombra\/organizaciones['"]/.test(readFileSync(f, 'utf8')))
    .map(f => f.split(sep).join('/'));

  it('CONTROL POSITIVO: el censo encuentra la de la lectura', () => {
    expect(importanLaLista).toContain('app/api/admin/fase2-sombra/lectura/route.ts');
  });
  it('sólo las de LEEN_OTRA_ORGANIZACION importan la lista, y todas son de la casa', () => {
    expect(importanLaLista.sort()).toEqual(LEEN_OTRA_ORGANIZACION.map(r => `app/api/admin/${r}/route.ts`).sort());
    for (const r of LEEN_OTRA_ORGANIZACION) expect(DE_LA_CASA as readonly string[]).toContain(r);
  });
  it('cada una lo dice en su cabecera, y pasa por la puerta ANTES de elegir la organización', () => {
    for (const r of LEEN_OTRA_ORGANIZACION) {
      const t = texto(r);
      expect(t, r).toContain('ES LA ÚNICA RUTA DE LA CASA QUE LEE OTRA ORGANIZACIÓN');
      const puerta = t.indexOf('await entrarComoCasa(req)');
      expect(puerta, r).toBeGreaterThan(0);
      expect(t.indexOf('organizacionQueSeLee('), r).toBeGreaterThan(puerta);
    }
  });
});
