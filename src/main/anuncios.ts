import { app } from 'electron'
import { randomUUID } from 'node:crypto'
import { join } from 'node:path'
import type { Anuncio, DatosAnuncio, Resultado } from '../shared/tipos'
import { guardarLista, leerLista } from './listas'

const archivo = (): string => join(app.getPath('userData'), 'anuncios.json')

/** «Todos los sábados», de una versión anterior, queda como «Sábado». */
function soloElDia(dia: string): string {
  const semanal = /^Todos los (.+)$/.exec(dia)?.[1]
  if (!semanal) return dia
  const nombre = semanal.replace(/^(sábado|domingo)s$/, '$1')
  return nombre.charAt(0).toLocaleUpperCase('es') + nombre.slice(1)
}

/** En el orden en que se crearon. */
export const obtenerAnuncios = (): Anuncio[] =>
  leerLista<Anuncio>(archivo()).map((a) => ({
    ...a,
    // Los guardados con versiones anteriores no tienen estos datos con esta forma.
    dia: typeof a.dia === 'string' ? soloElDia(a.dia) : '',
    hora: a.hora ?? null,
    activo: a.activo !== false
  }))

export function eliminarAnuncio(id: string): Resultado {
  try {
    guardarLista(
      archivo(),
      obtenerAnuncios().filter((a) => a.id !== id)
    )
    return { ok: true }
  } catch {
    return { ok: false, error: 'No se pudo eliminar el anuncio.' }
  }
}

export function guardarAnuncio(datos: DatosAnuncio): Resultado {
  const titulo = String(datos.titulo ?? '').trim()
  const detalle = String(datos.detalle ?? '')
    .replace(/\r\n/g, '\n')
    .trim()
  const fecha =
    typeof datos.fecha === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(datos.fecha) ? datos.fecha : null
  if (!titulo) return { ok: false, error: 'Escribe el título del anuncio.' }

  try {
    const anuncios = obtenerAnuncios()
    const anuncio: Anuncio = {
      id: datos.id || randomUUID(),
      titulo,
      detalle,
      dia: String(datos.dia ?? '')
        .trim()
        .slice(0, 40),
      fecha,
      hora:
        typeof datos.hora === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(datos.hora)
          ? datos.hora
          : null,
      activo: datos.activo !== false,
      fondoId: typeof datos.fondoId === 'string' ? datos.fondoId : null
    }
    const posicion = anuncios.findIndex((a) => a.id === anuncio.id)
    if (posicion >= 0) anuncios[posicion] = anuncio
    else anuncios.push(anuncio)
    guardarLista(archivo(), anuncios)
    return { ok: true }
  } catch {
    return { ok: false, error: 'No se pudo guardar el anuncio.' }
  }
}
