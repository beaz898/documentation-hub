import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { PGlite } from '@electric-sql/pglite';
import { filaDelDescarte, guardarUnoAUno, type DescarteDeProsaAGuardar, type EscribirFila } from '../../../lib/analysis/guardar-descartes';
import { descarteDeProsa } from '../../../lib/analysis/descartes';

/**
 * EL PASO 5 CONTRA LAS REGLAS DE VERDAD (07/12/2026), en PGlite. `guardarUnoAUno` —la decisión de los dos escritores—
 * escribe en una `finding_dismissals` montada con el DDL de `supabase-f86-finding-dismissals.sql` y el del paso 3,
 * tal cual. La escritura es la misma forma que la de Supabase (`ON CONFLICT (org_id, fingerprint) DO NOTHING`), y
 * el código de error es el de Postgres. Lo que se prueba: que cada uno de los cinco motivos de rechazo acaba en una
 * fila con la huella sola, contada, y que una fila rechazada no tira las demás.
 */
const ORG = '68bf28c3-8352-4052-8eb4-3a7e31b74b53';
const MENOR = '00000001-0000-0000-0000-000000000000';
const MAYOR = 'f0000000-0000-0000-0000-000000000000';
const NO_EXISTE = '0000000e-0000-0000-0000-000000000000';
const h = (c: string) => c.repeat(64);

let db: PGlite;
beforeAll(async () => {
  db = new PGlite();
  await db.exec(`CREATE SCHEMA auth;
    CREATE TABLE auth.users (id uuid PRIMARY KEY);
    CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql AS 'SELECT NULL::uuid';
    CREATE TABLE public.memberships (user_id uuid, org_id uuid);
    CREATE TABLE public.documents (id uuid PRIMARY KEY);
    INSERT INTO public.documents VALUES ('${MENOR}'), ('${MAYOR}');
    INSERT INTO auth.users VALUES ('a9625e93-af2a-4416-a465-5c2fa2a25bdf');`);
  await db.exec(readFileSync('supabase-f86-finding-dismissals.sql', 'utf8'));
  await db.exec(readFileSync('supabase-descartes-por-tramo.sql', 'utf8'));
}, 120_000);
afterAll(async () => { await db.close(); });

const USUARIO = 'a9625e93-af2a-4416-a465-5c2fa2a25bdf';
/** Escribe la fila que construye el producto (`filaDelDescarte`), columna a columna. */
const escribir: EscribirFila = async ({ huella, citas }) => {
  const fila: Record<string, unknown> = filaDelDescarte(ORG, USUARIO, huella, citas);
  const columnas = Object.keys(fila);
  try {
    await db.query(
      `INSERT INTO finding_dismissals (${columnas.join(', ')}) VALUES (${columnas.map((_, i) => `$${i + 1}`).join(', ')})
       ON CONFLICT (org_id, fingerprint) DO NOTHING`,
      columnas.map(c => fila[c] ?? null),
    );
    return { codigo: null };
  } catch (e) {
    return { codigo: (e as { code?: string }).code ?? 'sin_codigo' };
  }
};
const filas = async () => (await db.query<{ fingerprint: string; doc_a: string | null; cita_a: string | null }>(
  'SELECT fingerprint, doc_a, cita_a FROM finding_dismissals ORDER BY fingerprint')).rows;

const BUENO = descarteDeProsa({
  documentoEnRevision: MAYOR,
  coordenadas: { existingDocumentId: MENOR, newDocSays: 'La Dirección de Calidad firma.', existingDocSays: 'El Director Clínico firma.' },
})!;
const citas = BUENO.citas;

describe('el paso 5 contra las reglas del paso 3', () => {
  it('descarteDeProsa pone el id menor en «a», con su cita, aunque el analizado sea el mayor', () => {
    expect(citas).toEqual({ doc_a: MENOR, cita_a: 'El Director Clínico firma.', doc_b: MAYOR, cita_b: 'La Dirección de Calidad firma.' });
  });

  it('cuatro de los cinco motivos de rechazo (el quinto, abajo), cada uno acaba con la huella sola y contado; la buena entra con sus citas; nada se pierde', async () => {
    const lote: DescarteDeProsaAGuardar[] = [
      { huella: h('1'), citas: { ...citas, doc_b: NO_EXISTE } },          // clave ajena
      { huella: h('2'), citas: { ...citas, cita_a: '' } },                // ninguna cita vacía
      { huella: h('3'), citas: { ...citas, doc_a: MAYOR, doc_b: MENOR } }, // orden canónico
      { huella: h('4'), citas: { ...citas, cita_b: null as unknown as string } }, // las cuatro juntas
      { huella: BUENO.huella, citas },
    ];
    const r = await guardarUnoAUno(lote, escribir);
    expect(r).toEqual({ conCitas: 1, soloHuellaPorRechazo: 4, sinCitas: 0, fallidos: 0, rechazos: ['23503', '23514', '23514', '23514'] });
    const f = await filas();
    expect(f.map(x => x.fingerprint).sort()).toEqual([h('1'), h('2'), h('3'), h('4'), BUENO.huella].sort());
    expect(f.filter(x => x.doc_a !== null)).toEqual([{ fingerprint: BUENO.huella, doc_a: MENOR, cita_a: 'El Director Clínico firma.' }]);
  });

  it('el quinto motivo, sólo en prosa, no lo puede producir el escritor: su fila es siempre de prosa', () => {
    // `finding_dismissals_citas_solo_en_prosa` no puede rechazar nada suyo; lo rompe el arnés del paso 3.
    expect(filaDelDescarte(ORG, USUARIO, h('9'), citas).kind).toBe('prosa');
    expect(filaDelDescarte(ORG, USUARIO, h('9'), null).kind).toBe('prosa');
  });

  it('volver a guardar lo mismo no duplica ni falla (idempotente)', async () => {
    const r = await guardarUnoAUno([{ huella: BUENO.huella, citas }], escribir);
    expect(r).toEqual({ conCitas: 1, soloHuellaPorRechazo: 0, sinCitas: 0, fallidos: 0, rechazos: [] });
    expect((await filas()).length).toBe(5);
  });
});
