import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/**
 * LOS DOS FICHEROS DE SQL_CHG_14 SON GEMELOS, como los de SQL_CHG_13: el director copia cada uno de GitHub tal cual, así que
 * el de NOR-11 y el de NOR-10 sólo pueden diferir en el documento de `parametros` y en su cabecera (comentarios). Va aparte
 * del arnés de la consulta porque allí mataría a cualquier mutante del fichero de NOR-11 sin probar nada.
 */
const lineas = (f: string) => readFileSync(f, 'utf8').replace(/\r\n/g, '\n').split('\n');
const sinComentarios = (doc: string) => lineas(`SQL_CHG_14_la_opcion_C_${doc}.sql`).filter(l => !l.trimStart().startsWith('--'));

describe('SQL_CHG_14, los dos ficheros', () => {
  it('sólo difieren en el documento de `parametros` (y en su cabecera, que son comentarios)', () => {
    const a = sinComentarios('NOR-11');
    const b = sinComentarios('NOR-10');
    expect(b).toHaveLength(a.length);
    expect(a.map((l, i) => [l, b[i]]).filter(([x, y]) => x !== y)).toEqual([[
      "         'NOR-11'::text AS analizado,                                                      -- ← EL DOCUMENTO (lo único que cambia)",
      "         'NOR-10'::text AS analizado,                                                      -- ← EL DOCUMENTO (lo único que cambia)",
    ]]);
  });
});
