import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { ENUNCIADO, HUELLA_DEL_ENUNCIADO, cuerpoDelLote, promptDelLote } from './enunciado';
import { repartirEnLotes } from './lotes';
import { readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

describe('el enunciado de la lectura barata', () => {
  it('dice «de una empresa» y no «clínica» (arquitecto, 20/12, 20:40, punto 2b)', () => {
    expect(ENUNCIADO.startsWith('Eres un lector de documentos de una empresa. ')).toBe(true);
    expect(ENUNCIADO.toLowerCase()).not.toContain('clínica');
  });

  it('lo demás es el borrador de §e del plan, letra a letra', () => {
    const plan = readFileSync('claude/Plan_Fase2_En_Sombra.md', 'utf8').replace(/\r\n/g, '\n');
    const borrador = /```\n(Eres un lector[\s\S]*?)\n```/.exec(plan)?.[1];
    expect(borrador).toBeDefined();
    expect(ENUNCIADO).toBe((borrador as string).replace('de una clínica.', 'de una empresa.'));
  });

  it('la huella es la de este enunciado y esta forma del cuerpo: cambiarlos la cambia', () => {
    expect(HUELLA_DEL_ENUNCIADO).toMatch(/^[0-9a-f]{16}$/);
    expect(HUELLA_DEL_ENUNCIADO).toBe('693eb84368405db5');
  });

  it('el cuerpo lleva cada consulta con su trozo, sus pasajes debajo, y el repetido sólo por su número', () => {
    const [lote] = repartirEnLotes([
      { consulta: 3, texto: 'TROZO-3', pasajes: [{ documentId: 'a', trozo: 1, score: 0.9, texto: 'PASAJE-A' }] },
      { consulta: 5, texto: 'TROZO-5', pasajes: [{ documentId: 'a', trozo: 1, score: 0.9, texto: 'PASAJE-A' }, { documentId: 'b', trozo: 0, score: 0.8, texto: 'PASAJE-B' }] },
    ]);
    expect(cuerpoDelLote(lote)).toBe([
      '=== CONSULTA 3 ===', 'Trozo del documento analizado:', 'TROZO-3', 'Pasajes de esta consulta:', '--- PASAJE 1 ---', 'PASAJE-A', '',
      '=== CONSULTA 5 ===', 'Trozo del documento analizado:', 'TROZO-5', 'Pasajes de esta consulta:', '--- PASAJE 1 (el mismo de arriba) ---',
      '--- PASAJE 2 ---', 'PASAJE-B', '',
    ].join('\n'));
    expect(promptDelLote(lote).startsWith(`${ENUNCIADO}\n\n=== CONSULTA 3 ===`)).toBe(true);
    expect(promptDelLote(lote)).not.toContain('a#1');
  });
});

describe('la lectura barata no entra en el producto', () => {
  const ficheros = (dir: string): string[] => readdirSync(dir).flatMap(n => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? ficheros(p) : /\.(ts|tsx)$/.test(n) ? [p] : [];
  });
  it('CONTROL POSITIVO: el recorrido encuentra el pipeline', () => {
    expect(ficheros('lib').some(f => f.endsWith(join('analysis', 'pipeline.ts')))).toBe(true);
  });
  it('nada fuera de lib/fase2-sombra y de app/api/admin/fase2-sombra importa lib/fase2-sombra', () => {
    const dentro = (f: string) => f.startsWith(join('lib', 'fase2-sombra')) || f.startsWith(join('app', 'api', 'admin', 'fase2-sombra'));
    const importan = [...ficheros('lib'), ...ficheros('app'), ...ficheros('components'), ...ficheros(join('worker', 'src'))]
      .filter(f => !dentro(f) && /(from|import)\s*\(?\s*['"][^'"]*fase2-sombra/.test(readFileSync(f, 'utf8')));
    expect(importan).toEqual([]);
  });
});
