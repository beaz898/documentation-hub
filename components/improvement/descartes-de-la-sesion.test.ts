import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { cuerpoDelModo } from './modo-del-reanalisis';
import { makeDiscrepancyFingerprint, marcarDescartes } from './descartes-de-la-sesion';
import type { Problem } from './problems';

/**
 * QUIÉN DICE QUÉ ESTÁ DESCARTADO tras un reanálisis (director, 07/12/2026). El caso es el de la prueba de las
 * 16:15-16:29: «No es error» sobre una cita de 83 de la frase del autoclave de NOR-10, reconocido después por tramo en
 * una cita de 134 de la misma frase, y «Restaurar» sobre ésta. La huella de sesión de la de 83 se quedaba.
 */
const DOC = 'aaaaaaaa-0000-0000-0000-000000000000';
const CLI = 'CLI-12_manual-calidad-clinica.docx';
const CITA_83 = 'la decisión de retirar del servicio un autoclave que no supere un control biológico';
const CITA_134 = 'incluida la firma de los registros de auditoría trimestral y la decisión de retirar del servicio un autoclave que no supere un control';

const problema = (id: string, textRef: string, dismissed?: boolean): Problem =>
  ({ id, type: 'contradiccion', title: id, description: '', textRef, relatedDoc: CLI, dismissed }) as Problem;

/** La memoria de sesión tras «No es error» en la de 83 y «Restaurar» en la de 134: la de 83 sigue dentro. */
const sesionVieja = () => {
  const s = new Set([makeDiscrepancyFingerprint(CITA_83, CLI)]);
  s.delete(makeDiscrepancyFingerprint(CITA_134, CLI));
  return s;
};

describe('marcarDescartes', () => {
  it('las citas del caso tienen huellas de sesión distintas (por eso «Restaurar» no borraba la vieja)', () => {
    expect(CITA_83.length).toBe(83);
    expect(CITA_134.length).toBe(134);
    expect(sesionVieja().size).toBe(1);
  });

  it('el rápido de la bandeja: manda el servidor; lo que da por activo sale activo aunque la sesión lo tache', () => {
    const r = marcarDescartes([problema('a', CITA_83, false)], { cuerpo: cuerpoDelModo('rapido', DOC), sesion: sesionVieja() });
    expect(r[0].dismissed).toBe(false);
  });

  it('el rápido de la bandeja: lo que el servidor tacha sale tachado, con la sesión vacía', () => {
    const r = marcarDescartes([problema('a', CITA_134, true)], { cuerpo: cuerpoDelModo('rapido', DOC), sesion: new Set() });
    expect(r[0].dismissed).toBe(true);
  });

  it('el rápido de la bandeja: el servidor tampoco se ve sustituido por la sesión cuando coinciden', () => {
    const problemas = [problema('a', CITA_83, false), problema('b', CITA_134, true)];
    expect(marcarDescartes(problemas, { cuerpo: cuerpoDelModo('rapido', DOC), sesion: sesionVieja() })).toBe(problemas);
  });

  it('la subida del chat (sin documento): la memoria de sesión, como siempre', () => {
    const r = marcarDescartes([problema('a', CITA_83)], { cuerpo: cuerpoDelModo('rapido', undefined), sesion: sesionVieja() });
    expect(r[0].dismissed).toBe(true);
  });

  it('el exhaustivo, también desde la bandeja: la memoria de sesión, como siempre', () => {
    const r = marcarDescartes([problema('a', CITA_83)], { cuerpo: cuerpoDelModo('exhaustivo', DOC), sesion: sesionVieja() });
    expect(r[0].dismissed).toBe(true);
  });
});

describe('el cableado (se lee el código)', () => {
  const hook = readFileSync('components/improvement/useCrossDocAnalysis.ts', 'utf8');

  it('el hook marca con el MISMO cuerpo que manda, y ya no aplica la sesión a ciegas', () => {
    expect(hook).toContain('const withDismissed = marcarDescartes(newProblems, { cuerpo, sesion: dismissedFingerprintsRef.current });');
    expect(hook).not.toContain('applyDismissedState(');
    expect(hook.indexOf('const cuerpo = cuerpoDelModo(')).toBeLessThan(hook.indexOf('...cuerpo,'));
  });
});
