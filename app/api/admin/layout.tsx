import { notFound } from 'next/navigation';
import { laSesionEsDeLaCasa } from '@/lib/admin/puerta-de-la-casa';

/**
 * LAS PÁGINAS DE LA CASA (`/api/admin/cleanup` y `/api/admin/medida-f130`), SÓLO PARA LA CASA (arquitecto, 17/12/2026).
 * A quien no es de la casa, la página no se pinta: 404, igual que sus rutas (`entrarComoCasa`). La decisión es la misma,
 * `decidirEntrada`, por `laSesionEsDeLaCasa`. Ninguna entrada de menú lleva a estas páginas.
 * Este layout sólo envuelve páginas: las rutas `route.ts` de esta carpeta no pasan por él y tienen su propia puerta.
 */
export const dynamic = 'force-dynamic';

export default async function LayoutDeLaCasa({ children }: { children: React.ReactNode }) {
  if (!(await laSesionEsDeLaCasa())) notFound();
  return <>{children}</>;
}
