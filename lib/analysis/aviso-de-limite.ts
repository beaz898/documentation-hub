/**
 * ¿SE ENSEÑA EL AVISO DE LÍMITE DE LONGITUD? (arquitecto, 16/12/2026, 23:50). Sí, si el análisis trae algún límite
 * (`limitesDeLongitud`) y NINGÚN fallo de etapa. Si coinciden, manda el aviso de incompleto: es el que explica la
 * devolución, y el servidor decide igual (`marcarLimiteDeLongitud` deja el resumen del fallo).
 * Función pura y sin importar nada del servidor, para que la pantalla la use sin arrastrar `async_hooks`.
 */
export function avisoDeLimite(analisis: { stageFailures?: unknown[]; limitesDeLongitud?: unknown[] }): boolean {
  return (analisis.limitesDeLongitud?.length ?? 0) > 0 && (analisis.stageFailures?.length ?? 0) === 0;
}
