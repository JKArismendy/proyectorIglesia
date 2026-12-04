import { app } from 'electron'
import { randomUUID } from 'node:crypto'
import { join } from 'node:path'
import type { Cancion, DatosCancion, Resultado } from '../shared/tipos'
import { guardarLista, leerLista } from './listas'

const archivo = (): string => join(app.getPath('userData'), 'canciones.json')

export const obtenerCanciones = (): Cancion[] =>
  leerLista<Cancion>(archivo()).sort((a, b) => a.titulo.localeCompare(b.titulo, 'es'))

export function eliminarCancion(id: string): Resultado {
  try {
    const restantes = leerLista<Cancion>(archivo()).filter((c) => c.id !== id)
    guardarLista(archivo(), restantes)
    return { ok: true }
  } catch {
    return { ok: false, error: 'No se pudo eliminar la canción.' }
  }
}

export function guardarCancion(datos: DatosCancion): Resultado {
  const titulo = String(datos.titulo ?? '').trim()
  const letra = String(datos.letra ?? '')
    .replace(/\r\n/g, '\n')
    .trim()
  if (!titulo) return { ok: false, error: 'Escribe el título de la canción.' }
  if (!letra) return { ok: false, error: 'Escribe o pega la letra.' }

  try {
    const canciones = leerLista<Cancion>(archivo())
    const cancion: Cancion = { id: datos.id || randomUUID(), titulo, letra }
    const posicion = canciones.findIndex((c) => c.id === cancion.id)
    if (posicion >= 0) canciones[posicion] = cancion
    else canciones.push(cancion)
    guardarLista(archivo(), canciones)
    return { ok: true }
  } catch {
    return { ok: false, error: 'No se pudo guardar la canción.' }
  }
}
