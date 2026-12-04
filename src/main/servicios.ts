import { app } from 'electron'
import { randomUUID } from 'node:crypto'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { EstadoServicios, Pasaje, Resultado } from '../shared/tipos'

const archivo = (): string => join(app.getPath('userData'), 'servicios.json')

/**
 * Si el archivo existe pero está dañado, lanza un error en lugar de devolver
 * una lista vacía, para no sobrescribir los servicios guardados.
 */
export function obtenerServicios(): EstadoServicios {
  if (!existsSync(archivo())) return { servicios: [], activoId: null }
  const datos = JSON.parse(readFileSync(archivo(), 'utf8')) as EstadoServicios
  if (!Array.isArray(datos.servicios)) throw new Error('Archivo de servicios no válido')
  // Los servicios creados con versiones anteriores no tienen estas listas.
  datos.servicios.forEach((servicio) => {
    servicio.fondos ??= []
    servicio.canciones ??= []
    servicio.pasajes ??= []
    servicio.asignados ??= {}
    servicio.lineas ??= {}
  })
  return datos
}

function modificar(cambio: (estado: EstadoServicios) => Resultado): Resultado {
  try {
    const estado = obtenerServicios()
    const resultado = cambio(estado)
    if (resultado.ok) writeFileSync(archivo(), JSON.stringify(estado, null, 2), 'utf8')
    return resultado
  } catch {
    return { ok: false, error: 'No se pudieron guardar los servicios.' }
  }
}

export const crearServicio = (nombre: string): Resultado =>
  modificar((estado) => {
    const limpio = nombre.trim()
    if (!limpio) return { ok: false, error: 'Escribe el nombre del servicio.' }
    estado.servicios.unshift({
      id: randomUUID(),
      nombre: limpio,
      creado: new Date().toISOString(),
      fondos: [],
      canciones: [],
      pasajes: [],
      asignados: {},
      lineas: {}
    })
    return { ok: true }
  })

export const renombrarServicio = (id: string, nombre: string): Resultado =>
  modificar((estado) => {
    const servicio = estado.servicios.find((s) => s.id === id)
    if (!servicio) return { ok: false, error: 'Ese servicio ya no existe.' }
    const limpio = nombre.trim()
    if (!limpio) return { ok: false, error: 'Escribe el nombre del servicio.' }
    servicio.nombre = limpio
    return { ok: true }
  })

export const fijarLineas = (
  servicioId: string,
  cancionId: string,
  lineas: number | null
): Resultado =>
  modificar((estado) => {
    const servicio = estado.servicios.find((s) => s.id === servicioId)
    if (!servicio) return { ok: false, error: 'Ese servicio ya no existe.' }
    if (lineas !== null && Number.isInteger(lineas) && lineas > 0) {
      servicio.lineas[cancionId] = lineas
    } else delete servicio.lineas[cancionId]
    return { ok: true }
  })

/** Al eliminar un fondo, deja de figurar en todos los servicios. */
export const quitarFondoDeServicios = (fondoId: string): Resultado =>
  modificar((estado) => {
    for (const servicio of estado.servicios) {
      servicio.fondos = servicio.fondos.filter((id) => id !== fondoId)
      for (const [destino, id] of Object.entries(servicio.asignados)) {
        if (id === fondoId) delete servicio.asignados[destino]
      }
      for (const pasaje of servicio.pasajes) {
        if (pasaje.fondoId === fondoId) pasaje.fondoId = null
      }
    }
    return { ok: true }
  })

/** Al eliminar una Biblia, se quitan los pasajes que dependían de ella. */
export const quitarBibliaDeServicios = (bibliaId: string): Resultado =>
  modificar((estado) => {
    for (const servicio of estado.servicios) {
      servicio.pasajes = servicio.pasajes.filter((p) => p.bibliaId !== bibliaId)
    }
    return { ok: true }
  })

export const asignarFondo = (
  servicioId: string,
  destino: string,
  fondoId: string | null
): Resultado =>
  modificar((estado) => {
    const servicio = estado.servicios.find((s) => s.id === servicioId)
    if (!servicio) return { ok: false, error: 'Ese servicio ya no existe.' }
    if (fondoId) servicio.asignados[destino] = fondoId
    else delete servicio.asignados[destino]
    return { ok: true }
  })

export const eliminarServicio = (id: string, nombreEscrito: string): Resultado =>
  modificar((estado) => {
    const elegido = estado.servicios.find((servicio) => servicio.id === id)
    if (!elegido) return { ok: false, error: 'Ese servicio ya no existe.' }
    if (nombreEscrito !== elegido.nombre) {
      return { ok: false, error: 'El nombre no coincide.' }
    }
    estado.servicios = estado.servicios.filter((servicio) => servicio.id !== id)
    if (estado.activoId === id) estado.activoId = null
    return { ok: true }
  })

const guardarSeleccion = (
  servicioId: string,
  lista: 'fondos' | 'canciones',
  ids: string[]
): Resultado =>
  modificar((estado) => {
    const servicio = estado.servicios.find((s) => s.id === servicioId)
    if (!servicio) return { ok: false, error: 'Ese servicio ya no existe.' }
    servicio[lista] = [...new Set(ids)]
    return { ok: true }
  })

export const guardarPasajesDeServicio = (servicioId: string, pasajes: Pasaje[]): Resultado =>
  modificar((estado) => {
    const servicio = estado.servicios.find((s) => s.id === servicioId)
    if (!servicio) return { ok: false, error: 'Ese servicio ya no existe.' }
    servicio.pasajes = pasajes
    return { ok: true }
  })

export const guardarFondosDeServicio = (servicioId: string, ids: string[]): Resultado =>
  guardarSeleccion(servicioId, 'fondos', ids)

export const guardarCancionesDeServicio = (servicioId: string, ids: string[]): Resultado =>
  guardarSeleccion(servicioId, 'canciones', ids)

/** null deja la app sin servicio seleccionado. */
export const seleccionarServicio = (id: string | null): Resultado =>
  modificar((estado) => {
    if (id !== null && !estado.servicios.some((servicio) => servicio.id === id)) {
      return { ok: false, error: 'Ese servicio ya no existe.' }
    }
    estado.activoId = id
    return { ok: true }
  })
