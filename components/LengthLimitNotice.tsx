'use client';

import { useTranslations } from 'next-intl';

/**
 * Aviso de LÍMITE DE LONGITUD (director, 16/12/2026, 22:29; arquitecto, 23:50).
 *
 * Una etapa llegó a su límite (`limitesDeLongitud`, `lib/analysis/limite-de-longitud.ts`): lo que aparece está
 * comprobado, pero puede faltar algo. SE COBRA: un límite no es un fallo nuestro.
 *
 * ⚠️ NO ES EL AVISO DE INCOMPLETO, Y POR ESO ES OTRO COMPONENTE: aquél es rojo y promete «no costó créditos». Éste es
 * neutro, en azul de información, y no promete que volver a analizar lo arregle. Quién lo enseña lo decide
 * `avisoDeLimite` (`lib/analysis/aviso-de-limite.ts`), no el pintado.
 */
export default function LengthLimitNotice({ visible }: { visible: boolean }) {
  const t = useTranslations('analysis');

  if (!visible) return null;

  return (
    <div
      role="status"
      style={{
        padding: '10px 12px',
        borderRadius: 8,
        marginBottom: 10,
        background: 'var(--info-light)',
        border: '0.5px solid var(--info)',
      }}
    >
      <p style={{ fontSize: 12, fontWeight: 600, color: 'var(--info-text)', margin: '0 0 3px 0' }}>
        {t('lengthLimitTitle')}
      </p>
      <p style={{ fontSize: 11, color: 'var(--info-text)', margin: 0, lineHeight: 1.45 }}>
        {t('lengthLimitBody')}
      </p>
    </div>
  );
}
