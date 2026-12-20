import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { PGlite } from '@electric-sql/pglite';

/**
 * EL ARNÉS DE SQL_F2S_01_la_cola_por_parecido_con_y_sin_el_preambulo.sql (21/12/2026), en PGlite. Escenas:
 *   · NOR-11 con preámbulo de 1 consulta: CLI-12 primero gracias a la consulta 0 y 7.º sin ella; un documento que sólo
 *     encuentra el preámbulo; dos empatados a score que desempata el número de consultas; un sin pasajes; un rápido
 *     viejo con otra cola; el mismo nombre en otra organización y un NOR-110 que no debe casar;
 *   · NOR-10 con preámbulo de 2 consultas (la 1 también es preámbulo; la 2 ya no); WEB-01 aparte, TIC-01 y OPE-01
 *     fuera de la cola;
 *   · el control: un puesto guardado que no es el del orden rehecho; y un usuario con dos pertenencias.
 */
const USUARIO = 'b109fa08-c443-46e0-b5a1-eb8f784a6b26';
const ORG = '11111111-1111-1111-1111-111111111111';
const OTRA = '99999999-9999-9999-9999-999999999999';
const id = (n: number) => `000000${String(n).padStart(2, '0')}-0000-0000-0000-000000000000`;
const SQL = readFileSync('SQL_F2S_01_la_cola_por_parecido_con_y_sin_el_preambulo.sql', 'utf8');
type Fila = { analizado: string; o: number; texto: string };

const N11 = id(11), N10 = id(10), N110 = id(12), AJ = id(99);
const C13 = id(13), C12 = id(14), O17 = id(17), C21 = id(21), C01 = id(1), O18 = id(18), F01 = id(31), R09 = id(9),
  R10 = id(20), O16 = id(16), W01 = id(41), SOLO = id(50), SINP = id(51);

const pa = (consulta: number, trozo: number, score: number) => ({ consulta, trozo, score });
const doc = (documentId: string, puesto: number, pasajes: ReturnType<typeof pa>[] | null) => ({
  documentId, puesto, trozos: pasajes?.length ?? 3, mejorScore: pasajes ? Math.max(...pasajes.map(p => p.score)) : 0.8,
  afin: true, alJuez: false, parejas: [], ...(pasajes ? { pasajes } : {}),
});

// NOR-11, preámbulo 1. Con: CLI-12 .97 (q0) · CLI-13 .95 · C21 .93 (2 consultas: gana el empate aunque por el id
// perdería) · O17 .93 (1 consulta) · C01 .92 · SOLO .915 (sólo q0) · O18 .90 · F01 .89 · R09 .88 · R10 .87 · SINP sin pasajes.
// Sin: CLI-13 .95 · C21 .93 · O17 .93 · C01 .92 · O18 .90 · F01 .89 · CLI-12 .885 · R09 .88 · R10 .87.
const cola11 = [
  doc(C12, 1, [pa(0, 0, 0.97), pa(3, 5, 0.885)]),
  doc(C13, 2, [pa(0, 0, 0.9), pa(2, 6, 0.95)]),
  doc(C21, 3, [pa(1, 2, 0.93), pa(4, 2, 0.8)]),
  doc(O17, 4, [pa(2, 1, 0.93)]),
  doc(C01, 5, [pa(3, 3, 0.92)]),
  doc(SOLO, 6, [pa(0, 0, 0.915)]),
  doc(O18, 7, [pa(1, 1, 0.9)]),
  doc(F01, 8, [pa(9, 2, 0.89)]),
  doc(R09, 9, [pa(2, 2, 0.88)]),
  doc(R10, 10, [pa(8, 2, 0.87)]),
  doc(SINP, 11, null),
];
// NOR-10, preámbulo 2: la consulta 1 tampoco cuenta sin él; la 2 sí.
const cola10 = [
  doc(O18, 1, [pa(1, 0, 0.96), pa(2, 4, 0.9)]),
  doc(C01, 2, [pa(5, 4, 0.95)]),
  doc(C12, 3, [pa(4, 4, 0.94)]),
  doc(O16, 4, [pa(0, 0, 0.93), pa(36, 1, 0.88)]),
  doc(W01, 5, [pa(15, 1, 0.884)]),
];

let db: PGlite;
async function correr(sql = SQL): Promise<Fila[]> {
  if (sql.split(`'${USUARIO}'::uuid`).length !== 2) throw new Error('el SQL ya no trae el usuario');
  return (await db.query<Fila>(sql)).rows;
}
const de = (filas: Fila[], a: string) => filas.filter(f => f.analizado === a).map(f => f.texto);
const linea = (filas: Fila[], a: string, codigo: string) => {
  const l = de(filas, a).filter(t => t.includes(` · ${codigo}`));
  if (l.length !== 1) throw new Error(`${a} ${codigo}: ${l.length} líneas`);
  return l[0];
};

beforeAll(async () => {
  db = new PGlite();
  await db.exec(`SET TIME ZONE 'UTC';
    CREATE TABLE memberships (user_id uuid, org_id uuid);
    CREATE TABLE documents (id uuid, org_id uuid, name text);
    CREATE TABLE analysis_results (id uuid DEFAULT gen_random_uuid(), org_id uuid, created_at timestamptz, analysis_type text,
                                   document_id uuid, analysis jsonb);`);
  await db.query('INSERT INTO memberships VALUES ($1, $2)', [USUARIO, ORG]);
  const docs: Array<[string, string, string]> = [
    [N11, ORG, 'NOR-11_gestion.docx'], [N10, ORG, 'NOR-10_protocolo.docx'], [N110, ORG, 'NOR-110_otro.docx'],
    [AJ, OTRA, 'NOR-11_gestion.docx'], [C13, ORG, 'CLI-13_x.docx'], [C12, ORG, 'CLI-12_x.docx'], [O17, ORG, 'OPE-17_x.md'],
    [C21, ORG, 'CLI-21_x.md'], [C01, ORG, 'CLI-01_x.docx'], [O18, ORG, 'OPE-18_x.md'], [F01, ORG, 'FIN-01_x.md'],
    [R09, ORG, 'RRHH-09_x.md'], [R10, ORG, 'RRHH-10_x.md'], [O16, ORG, 'OPE-16_x.md'], [W01, ORG, 'WEB-01_x.md'],
    [SOLO, ORG, 'RRHH-05_x.md'], [SINP, ORG, 'OPE-02_x.md'],
  ];
  for (const [i, o, n] of docs) await db.query('INSERT INTO documents VALUES ($1, $2, $3)', [i, o, n]);
  const an = (org: string, cuando: string, tipo: string, d: string, analysis: object) =>
    db.query('INSERT INTO analysis_results (org_id, created_at, analysis_type, document_id, analysis) VALUES ($1,$2,$3,$4,$5)',
      [org, cuando, tipo, d, JSON.stringify(analysis)]);
  const criba = (preambulo: number, cola: object[]) => ({ criba: { version: 2, consultasDelPreambulo: preambulo, cola } });
  await an(ORG, '2026-12-20T10:00:00Z', 'quick', N11, criba(1, [doc(C13, 1, [pa(0, 0, 0.99)])]));   // viejo
  await an(ORG, '2026-12-20T17:42:00Z', 'quick', N11, criba(1, cola11));
  await an(ORG, '2026-12-20T18:00:00Z', 'exhaustive', N11, criba(1, [doc(C13, 1, [pa(0, 0, 0.99)])]));   // otro tipo
  await an(ORG, '2026-12-20T17:44:00Z', 'quick', N10, criba(2, cola10));
  await an(ORG, '2026-12-20T19:00:00Z', 'quick', N110, criba(1, [doc(C13, 1, [pa(0, 0, 0.99)])]));
  await an(OTRA, '2026-12-20T19:00:00Z', 'quick', AJ, criba(1, [doc(C13, 1, [pa(0, 0, 0.99)])]));
}, 60_000);
afterAll(async () => { await db.close(); });

describe('SQL_F2S_01 · la cola por parecido, con y sin el preámbulo', () => {
  it('lee el último rápido de cada NOR, con el control del orden en OK', async () => {
    const f = await correr();
    expect(de(f, 'NOR-11')[0]).toBe('NOR-11_gestion.docx · el último rápido, 20/12/2026 18:42 · criba de la versión 2 · preámbulo: 1 consultas · '
      + 'en la cola 11, con pasajes 10 (⚠️ 1 sin pasajes: su puesto sin el preámbulo no se calcula) · CONTROL: el orden rehecho con el '
      + 'preámbulo coincide con el guardado en 10 de 10 (OK)');
    expect(de(f, 'NOR-10')[0]).toContain('NOR-10_protocolo.docx · el último rápido, 20/12/2026 18:44 · criba de la versión 2 · preámbulo: 2 consultas · en la cola 5, con pasajes 5 · CONTROL');
    expect(de(f, 'NOR-10')[0]).toContain('en 5 de 5 (OK)');
  });

  it('NOR-11: CLI-12 primero por el preámbulo y 7.º sin él; el desempate por consultas; el que sólo encuentra el preámbulo sale', async () => {
    const f = await correr();
    expect(linea(f, 'NOR-11', 'CLI-12')).toBe('puesto 1 (tanda 1) · CLI-12 · EXIGIDO · con el preámbulo 0.9700 (consulta 0, 2 consultas) · '
      + 'SIN EL PREÁMBULO 0.8850 (consulta 3, 1 consultas), puesto 7 (tanda 2)');
    expect(linea(f, 'NOR-11', 'CLI-13')).toContain('SIN EL PREÁMBULO 0.9500 (consulta 2, 1 consultas), puesto 1 (tanda 1)');
    expect(linea(f, 'NOR-11', 'CLI-21')).toBe('puesto 3 (tanda 1) · CLI-21 · falso amigo · con el preámbulo 0.9300 (consulta 1, 2 consultas) · '
      + 'SIN EL PREÁMBULO 0.9300 (consulta 1, 2 consultas), puesto 2 (tanda 1)');
    expect(linea(f, 'NOR-11', 'OPE-17')).toBe('puesto 4 (tanda 1) · OPE-17 · falso amigo · con el preámbulo 0.9300 (consulta 2, 1 consultas) · '
      + 'SIN EL PREÁMBULO 0.9300 (consulta 2, 1 consultas), puesto 3 (tanda 1)');
    expect(linea(f, 'NOR-11', 'RRHH-05')).toBe('puesto 6 (tanda 2) · RRHH-05 · con el preámbulo 0.9150 (consulta 0, 1 consultas) · '
      + 'SIN EL PREÁMBULO SALE DE LA COLA (sólo lo encuentra el preámbulo)');
    expect(linea(f, 'NOR-11', 'FIN-01')).toContain('puesto 8 (tanda 2) · FIN-01 · EXIGIDO');
    expect(linea(f, 'NOR-11', 'FIN-01')).toContain('puesto 6 (tanda 2)');
    expect(linea(f, 'NOR-11', 'RRHH-10')).toContain('puesto 10 (tanda 2) · RRHH-10 · EXIGIDO');
    expect(linea(f, 'NOR-11', 'RRHH-10')).toContain('puesto 9 (tanda 2)');
    expect(linea(f, 'NOR-11', 'OPE-02')).toBe('puesto 11 (tanda 3) · OPE-02 · sin pasajes guardados');
    expect(de(f, 'NOR-11').some(t => t.includes('NO ESTÁ EN LA COLA'))).toBe(false);
  });

  it('NOR-10: el preámbulo de dos consultas quita la 0 y la 1, no la 2; WEB-01 aparte; TIC-01 y OPE-01 fuera', async () => {
    const f = await correr();
    expect(linea(f, 'NOR-10', 'OPE-18')).toContain('con el preámbulo 0.9600 (consulta 1, 2 consultas) · SIN EL PREÁMBULO 0.9000 (consulta 2, 1 consultas), puesto 3 (tanda 1)');
    expect(linea(f, 'NOR-10', 'OPE-16')).toContain('puesto 4 (tanda 1) · OPE-16 · EXIGIDO');
    expect(linea(f, 'NOR-10', 'OPE-16')).toContain('SIN EL PREÁMBULO 0.8800 (consulta 36, 1 consultas), puesto 5 (tanda 1)');
    expect(linea(f, 'NOR-10', 'WEB-01')).toContain('puesto 4 (tanda 1)');
    expect(linea(f, 'NOR-10', 'WEB-01')).toContain('WEB-01 · aparte ·');
    const fuera = de(f, 'NOR-10').filter(t => t.includes('NO ESTÁ EN LA COLA'));
    expect(fuera).toEqual(['OPE-01 · EXIGIDO · NO ESTÁ EN LA COLA', 'TIC-01 · aparte · NO ESTÁ EN LA COLA']);
  });

  it('el control: si el puesto guardado no es el del orden rehecho, lo dice', async () => {
    await db.exec(`UPDATE analysis_results SET analysis = jsonb_set(analysis, '{criba,cola,1,puesto}', '9')
                   WHERE document_id = '${N10}'`);
    try {
      expect(de(await correr(), 'NOR-10')[0]).toContain('en 4 de 5 (⚠️ NO COINCIDE: no leas lo de abajo)');
    } finally {
      await db.exec(`UPDATE analysis_results SET analysis = jsonb_set(analysis, '{criba,cola,1,puesto}', '2')
                     WHERE document_id = '${N10}'`);
    }
  });

  it('con dos pertenencias no lee nada', async () => {
    await db.query('INSERT INTO memberships VALUES ($1, $2)', [USUARIO, OTRA]);
    try {
      const f = await correr();
      expect(f.map(x => x.texto)).toEqual([
        '⚠️⚠️ NO SE HA PODIDO RESOLVER LA ORGANIZACIÓN: el usuario tiene 2 pertenencias y tiene que tener UNA. NO SE LEE NADA.',
        '⚠️⚠️ NO SE HA PODIDO RESOLVER LA ORGANIZACIÓN: el usuario tiene 2 pertenencias y tiene que tener UNA. NO SE LEE NADA.',
      ]);
    } finally {
      await db.query('DELETE FROM memberships WHERE org_id = $1', [OTRA]);
    }
  });
});
