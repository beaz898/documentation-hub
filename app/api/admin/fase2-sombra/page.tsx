'use client';
import { useState } from 'react';

/**
 * LA PÁGINA DE LA FASE 2 EN SOMBRA (versión mínima para medir, 20/12/2026). Los botones y el JSON de vuelta, para
 * copiarlo y pegarlo a Code. La envuelve el layout de la casa (`app/api/admin/layout.tsx`): a quien no es de la casa,
 * 404. Lee la organización del ENSAYO, de la lista cerrada de `lib/fase2-sombra/organizaciones.ts`; caduca el 31/01/2027.
 */
export default function Fase2EnSombra() {
  const [salida, setSalida] = useState('');
  const [ocupado, setOcupado] = useState(false);

  async function medir(ruta: 'lectura?leer=ensayo&ensayo=1' | 'lectura?leer=ensayo' | 'profundidad?leer=ensayo') {
    setOcupado(true);
    setSalida(`Midiendo ${ruta}…`);
    try {
      const res = await fetch(`/api/admin/fase2-sombra/${ruta}`, { method: 'POST', credentials: 'include' });
      const cuerpo = await res.json().catch(() => ({ error: 'la respuesta no es JSON' }));
      setSalida(JSON.stringify({ estadoHttp: res.status, ...cuerpo }, null, 2));
    } catch (err) {
      setSalida(`Error de red: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setOcupado(false);
    }
  }

  return (
    <main style={{ maxWidth: 900, margin: '2rem auto', padding: '0 1rem', fontFamily: 'sans-serif' }}>
      <h1>Fase 2 en sombra</h1>
      <p>Herramienta de medida, no producto. No cobra créditos y no escribe en la base. Lee la organización del ensayo.</p>
      <p>La lectura barata: relee los últimos rápidos de NOR-11 y NOR-10. PRIMERO el ensayo; después, tres pulsaciones seguidas, pegando cada salida:</p>
      <p>
        <button disabled={ocupado} onClick={() => medir('lectura?leer=ensayo&ensayo=1')}>Lectura · ensayo: los lotes y el primer prompt (sin modelo, no gasta)</button>{' '}
        <button disabled={ocupado} onClick={() => medir('lectura?leer=ensayo')}>Lectura · una pulsación (gasta en la API, unos 0,03 $)</button>
      </p>
      <p>La profundidad de TIC-01 desde NOR-10: repite la búsqueda con los vectores guardados, sin modelo y sin embeber. Una pulsación:</p>
      <p>
        <button disabled={ocupado} onClick={() => medir('profundidad?leer=ensayo')}>Profundidad · una pulsación (sólo Pinecone, sin modelo)</button>
      </p>
      <pre style={{ whiteSpace: 'pre-wrap', background: '#f4f4f4', padding: '1rem', fontSize: 12 }}>{salida}</pre>
    </main>
  );
}
