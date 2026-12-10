import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/**
 * LOS DOS FICHEROS DE SQL_CHG_13 SON GEMELOS (arquitecto, 10/12/2026): el director copia cada uno de GitHub tal cual, sin
 * editar nada a mano, así que el de NOR-10 y el de NOR-11 sólo pueden diferir en el documento de `parametros` y en su
 * cabecera (comentarios). Y los casos están copiados sin cambios de SQL_34_06 y de SQL_CHG_01. Va aparte del arnés de la
 * consulta porque allí mataría a cualquier mutante del fichero de NOR-10 sin probar nada.
 */
const lineas = (f: string) => readFileSync(f, 'utf8').replace(/\r\n/g, '\n').split('\n');
const sinComentarios = (doc: string) => lineas(`SQL_CHG_13_por_problema_${doc}.sql`).filter(l => !l.trimStart().startsWith('--'));

describe('SQL_CHG_13, los dos ficheros', () => {
  it('sólo difieren en el documento de `parametros` (y en su cabecera, que son comentarios)', () => {
    const a = sinComentarios('NOR-10');
    const b = sinComentarios('NOR-11');
    expect(b).toHaveLength(a.length);
    expect(a.map((l, i) => [l, b[i]]).filter(([x, y]) => x !== y)).toEqual([[
      "         'NOR-10'::text AS analizado,                                                      -- ← EL DOCUMENTO (lo único que cambia)",
      "         'NOR-11'::text AS analizado,                                                      -- ← EL DOCUMENTO (lo único que cambia)",
    ]]);
  });

  it('los casos, copiados sin cambios de SQL_34_06 (96-101) y de SQL_CHG_01 (136-159), seguidos, en los dos', () => {
    const de06 = lineas('SQL_34_06_hallazgos_por_pasada.sql').slice(95, 101);
    const de01 = lineas('SQL_CHG_01_inventario_de_la_siembra.sql').slice(135, 159);
    expect(de06[0]).toMatch(/^ {4}\('NOR-10', 'A', 1,/);
    expect(de01[0]).toMatch(/^ {4}\(1, 'A', /);
    for (const doc of ['NOR-10', 'NOR-11']) {
      const t = lineas(`SQL_CHG_13_por_problema_${doc}.sql`).join('\n');
      expect(t.split(de06.join('\n')).length).toBe(2);
      expect(t.split(de01.join('\n')).length).toBe(2);
    }
  });
});
