import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * LOS SQL DEL REPO NO DEJAN TABLAS SIN RLS NI POLÍTICAS SIN ROL (arquitecto, 09/12/2026).
 *
 * El incidente del 09/12 (claude/Incidente_Seguridad_09-12-2026.md) tuvo dos formas, y las dos
 * estaban escritas en el repo: `feedback` y `llm_rate_limit_windows` se creaban sin activar RLS,
 * y cinco políticas `USING (true)` sin `TO` valían también para anon. Este censo recorre todos
 * los .sql del árbol y falla si:
 *   1. un fichero crea una tabla de `public` (con esquema o sin él; no las temporales) y no
 *      activa RLS sobre ella EN EL MISMO FICHERO;
 *   2. un `CREATE POLICY` no dice `TO` — salvo las de la lista de abajo.
 *
 * ⚠️ LA LISTA DE EXCEPCIONES ES LA DE HOY Y SÓLO PUEDE ENCOGER. Son 21 políticas sin `TO` que
 * existían el 09/12; todas miran auth.uid(), así que sin sesión no dan filas, pero valen para
 * `public` y no dicen para quién son. Una política nueva sin `TO` no entra en la lista: se le
 * pone `TO`. Si se le pone `TO` a una de la lista, o se borra, la prueba también falla, para
 * que la lista se quite a la vez.
 *
 * Los finales de línea se normalizan al leer (regla de las pruebas que leen disco,
 * vitest.config.mts). Va en el proyecto `censos` porque recorre el árbol.
 */
const FUERA = new Set(['node_modules', '.next', '.git', '.vercel', 'dist', 'build', 'coverage']);

export function sinComentarios(sql: string): string {
  return sql.replace(/\r\n/g, '\n').replace(/\/\*[\s\S]*?\*\//g, '').replace(/--[^\n]*/g, '');
}

/** Tablas de public que el texto crea y sobre las que no activa RLS. */
export function tablasSinRls(sql: string): string[] {
  const t = sinComentarios(sql);
  const fuera: string[] = [];
  for (const m of t.matchAll(/CREATE\s+(TEMP\s+|TEMPORARY\s+|UNLOGGED\s+)?TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?((?:"?\w+"?\.)?"?(\w+)"?)/gi)) {
    if (m[1] && /TEMP/i.test(m[1])) continue;
    if (/^"?\w+"?\./.test(m[2]) && !/^"?public"?\./i.test(m[2])) continue;
    const nombre = m[3];
    const activa = new RegExp(
      `ALTER\\s+TABLE\\s+(?:IF\\s+EXISTS\\s+)?(?:ONLY\\s+)?(?:"?public"?\\.)?"?${nombre}"?\\s+ENABLE\\s+ROW\\s+LEVEL\\s+SECURITY`, 'i');
    if (!activa.test(t)) fuera.push(nombre);
  }
  return fuera;
}

/** Políticas que el texto crea sin `TO`, como «tabla · nombre». */
export function politicasSinTo(sql: string): string[] {
  const t = sinComentarios(sql);
  const fuera: string[] = [];
  for (const m of t.matchAll(/CREATE\s+POLICY\s+("[^"]+"|\w+)\s+ON\s+([\w."]+)([\s\S]*?);/gi)) {
    if (!/\bTO\s+[\w"]/i.test(m[3])) fuera.push(`${m[2]} · ${m[1]}`);
  }
  return fuera;
}

const EXCEPCIONES = [
  'supabase-f86-finding-dismissals.sql · public.finding_dismissals · "finding_dismissals_select_own_org"',
  'supabase-learned-rules.sql · public.learned_rules · "learned_rules_select_own_org"',
  'supabase-llm-usage.sql · public.llm_usage · "llm_usage: admin read"',
  'supabase-owner-and-elevations.sql · public.temporary_elevations · "Users can view own org temporary elevations"',
  'supabase-setup.sql · public.agent_conversations · "agent_conversations: insert own"',
  'supabase-setup.sql · public.agent_conversations · "agent_conversations: select own"',
  'supabase-setup.sql · public.agent_conversations · "agent_conversations: update own"',
  'supabase-setup.sql · public.agent_messages · "agent_messages: insert via conversation"',
  'supabase-setup.sql · public.agent_messages · "agent_messages: select via conversation"',
  'supabase-setup.sql · public.agent_messages · "agent_messages: update via conversation"',
  'supabase-setup.sql · public.agent_tasks · "Usuarios actualizan sus tareas"',
  'supabase-setup.sql · public.agent_tasks · "Usuarios crean tareas en su org"',
  'supabase-setup.sql · public.agent_tasks · "Usuarios ven solo sus propias tareas"',
  'supabase-setup.sql · public.analysis_jobs · "Users can create jobs in their org"',
  'supabase-setup.sql · public.analysis_jobs · "Users can view their org jobs"',
  'supabase-setup.sql · public.billing_events · "Users can view own org billing events"',
  'supabase-setup.sql · public.credit_purchases · "Users can view own org credit purchases"',
  'supabase-setup.sql · public.invitations · "Users can view own org invitations"',
  'supabase-setup.sql · public.memberships · "Users can view own org memberships"',
  'supabase-setup.sql · public.organizations · "Users can view own org"',
  'supabase-setup.sql · public.usage_logs · "Users can view own usage logs"',
];

function sqlDelArbol(dir: string, fuera: string[] = []): string[] {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    if (FUERA.has(e.name)) continue;
    const ruta = join(dir, e.name);
    if (e.isDirectory()) sqlDelArbol(ruta, fuera);
    else if (e.name.endsWith('.sql')) fuera.push(ruta.replaceAll('\\', '/'));
  }
  return fuera;
}

describe('los detectores, contra texto conocido', () => {
  it('ven una tabla sin RLS y no confunden las que sí lo tienen, las temporales ni las de otro esquema', () => {
    const sql = `
      CREATE TABLE public.sin_rls (id int);
      CREATE TABLE IF NOT EXISTS con_rls (id int);
      ALTER TABLE con_rls ENABLE ROW LEVEL SECURITY;
      CREATE TEMP TABLE temporal (id int);
      CREATE TABLE storage.ajena (id int);
      -- CREATE TABLE public.comentada (id int);
      CREATE TABLE "public"."entrecomillada" (id int);
      ALTER TABLE ONLY public.entrecomillada ENABLE ROW LEVEL SECURITY;`;
    expect(tablasSinRls(sql)).toEqual(['sin_rls']);
  });
  it('ven una política sin TO y no las que lo dicen', () => {
    const sql = `
      CREATE POLICY "abierta" ON public.t FOR ALL USING (true);
      CREATE POLICY "cerrada" ON public.t FOR ALL TO service_role USING (true);
      CREATE POLICY "otra cerrada" ON public.t FOR SELECT
        TO authenticated USING (auth.uid() = user_id);
      /* CREATE POLICY "comentada" ON public.t USING (true); */`;
    expect(politicasSinTo(sql)).toEqual(['public.t · "abierta"']);
  });
});

describe('los SQL del repo', () => {
  it('ninguna tabla de public sin RLS en su fichero, y ninguna política sin TO fuera de la lista', () => {
    const todos = sqlDelArbol('.');
    const tablas: string[] = [];
    const politicas: string[] = [];
    let conTo = 0;
    for (const f of todos) {
      const sql = readFileSync(f, 'utf8');
      for (const t of tablasSinRls(sql)) tablas.push(`${f} · ${t}`);
      for (const p of politicasSinTo(sql)) politicas.push(`${f} · ${p}`);
      conTo += (sinComentarios(sql).match(/CREATE\s+POLICY[^;]*?\bTO\s+service_role\b[^;]*;/gi) ?? []).length;
    }
    // control positivo: el censo ve los .sql y ve las políticas que llevan TO (las cinco del 09/12, al menos)
    expect(todos.length).toBeGreaterThan(50);
    expect(conTo).toBeGreaterThanOrEqual(5);
    expect(tablas).toEqual([]);
    expect(politicas.sort()).toEqual([...EXCEPCIONES].sort());
  }, 60_000);
});
