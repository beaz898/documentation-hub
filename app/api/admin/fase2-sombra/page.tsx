'use client';
import { useState } from 'react';
import { NOMBRES_DE_VARIANTE, VARIANTES, type NombreDeVariante } from '@/lib/fase2-sombra/variantes';
import { resumenDeLasPasadas, type SalidaDeLaPasada } from '@/lib/fase2-sombra/pasadas';

/**
 * LA PÁGINA DE LA FASE 2 EN SOMBRA (versión mínima para medir, 20/12/2026). Los botones y el JSON de vuelta, para
 * copiarlo y pegarlo a Code. La envuelve el layout de la casa (`app/api/admin/layout.tsx`): a quien no es de la casa,
 * 404. Lee la organización del ENSAYO, de la lista cerrada de `lib/fase2-sombra/organizaciones.ts`; caduca el 31/01/2027.
 * Los botones de las variantes (arquitecto, 22:05, punto 2b) piden TRES pasadas, una detrás de otra, y enseñan su resumen.
 */
const PASADAS = 3;
const ROTULO: Record<NombreDeVariante, string> = {
  'lote-bajo': 'lotes de 8.000 · esfuerzo bajo (la de la pulsación 1)',
  'lote-medio': 'lotes de 8.000 · esfuerzo medio',
  'consulta-bajo': 'una consulta por llamada · esfuerzo bajo',
  'consulta-medio': 'una consulta por llamada · esfuerzo medio',
};

async function pedir(ruta: string): Promise<SalidaDeLaPasada & Record<string, unknown>> {
  try {
    const res = await fetch(`/api/admin/fase2-sombra/${ruta}`, { method: 'POST', credentials: 'include' });
    const cuerpo = await res.json().catch(() => ({ error: 'la respuesta no es JSON' }));
    return { estadoHttp: res.status, ...cuerpo };
  } catch (err) {
    return { estadoHttp: 0, error: `error de red: ${err instanceof Error ? err.message : String(err)}` };
  }
}

export default function Fase2EnSombra() {
  const [salida, setSalida] = useState('');
  const [ocupado, setOcupado] = useState(false);

  async function medir(ruta: 'lectura?leer=ensayo&ensayo=1' | 'lectura?leer=ensayo' | 'profundidad?leer=ensayo') {
    setOcupado(true);
    setSalida(`Midiendo ${ruta}…`);
    setSalida(JSON.stringify(await pedir(ruta), null, 2));
    setOcupado(false);
  }

  async function tresPasadas(variante: NombreDeVariante) {
    setOcupado(true);
    const salidas: SalidaDeLaPasada[] = [];
    for (let i = 1; i <= PASADAS; i++) {
      setSalida(`Variante ${variante}: pasada ${i} de ${PASADAS}… (no cierres la página)`);
      salidas.push(await pedir(`lectura?leer=ensayo&variante=${variante}`));
    }
    setSalida(JSON.stringify({ medida: `TRES PASADAS DE LA VARIANTE ${variante}`, cuando: new Date().toISOString(),
      ...resumenDeLasPasadas(variante, salidas) }, null, 2));
    setOcupado(false);
  }

  return (
    <main style={{ maxWidth: 900, margin: '2rem auto', padding: '0 1rem', fontFamily: 'sans-serif' }}>
      <h1>Fase 2 en sombra</h1>
      <p>Herramienta de medida, no producto. No cobra créditos y no escribe en la base. Lee la organización del ensayo.</p>
      <p>La lectura barata: relee los últimos rápidos de NOR-11 y NOR-10. El ensayo no llama al modelo:</p>
      <p>
        <button disabled={ocupado} onClick={() => medir('lectura?leer=ensayo&ensayo=1')}>Lectura · ensayo: los lotes y el primer prompt (sin modelo, no gasta)</button>{' '}
        <button disabled={ocupado} onClick={() => medir('lectura?leer=ensayo')}>Lectura · una pulsación (gasta en la API, unos 0,03 $)</button>
      </p>
      <p>Las cuatro variantes (mismo enunciado). Cada botón hace TRES pasadas seguidas y enseña su resumen; gasta en la API:</p>
      {NOMBRES_DE_VARIANTE.map(v => (
        <p key={v}>
          <button disabled={ocupado} onClick={() => tresPasadas(v)}>
            Variante {v} · {ROTULO[v]} · tres pasadas ({VARIANTES[v].esfuerzo})
          </button>
        </p>
      ))}
      <p>La profundidad de TIC-01 desde NOR-10: repite la búsqueda con los vectores guardados, sin modelo y sin embeber:</p>
      <p>
        <button disabled={ocupado} onClick={() => medir('profundidad?leer=ensayo')}>Profundidad · una pulsación (sólo Pinecone, sin modelo)</button>
      </p>
      <pre style={{ whiteSpace: 'pre-wrap', background: '#f4f4f4', padding: '1rem', fontSize: 12 }}>{salida}</pre>
    </main>
  );
}
