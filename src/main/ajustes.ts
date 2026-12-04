import { app } from 'electron'
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { Resultado, Velocidad } from '../shared/tipos'

const archivo = (): string => join(app.getPath('userData'), 'ajustes.json')

const esVelocidad = (valor: unknown): valor is Velocidad =>
  valor === 'baja' || valor === 'media' || valor === 'alta'

export function obtenerVelocidad(): Velocidad {
  try {
    const { velocidad } = JSON.parse(readFileSync(archivo(), 'utf8'))
    return esVelocidad(velocidad) ? velocidad : 'media'
  } catch {
    // Todavía no se ha elegido ninguna.
    return 'media'
  }
}

export function guardarVelocidad(velocidad: unknown): Resultado {
  if (!esVelocidad(velocidad)) return { ok: false, error: 'Velocidad no válida.' }
  try {
    writeFileSync(archivo(), JSON.stringify({ velocidad }, null, 2), 'utf8')
    return { ok: true }
  } catch {
    return { ok: false, error: 'No se pudo guardar la velocidad.' }
  }
}
