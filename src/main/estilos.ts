import { app } from 'electron'
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { normalizarEstilos, type Estilos } from '../shared/estilos'
import type { Resultado } from '../shared/tipos'

const archivo = (): string => join(app.getPath('userData'), 'estilos.json')

export function obtenerEstilos(): Estilos {
  try {
    return normalizarEstilos(JSON.parse(readFileSync(archivo(), 'utf8')))
  } catch {
    // Todavía no se han cambiado.
    return normalizarEstilos(null)
  }
}

export function guardarEstilos(estilos: unknown): Resultado {
  try {
    writeFileSync(archivo(), JSON.stringify(normalizarEstilos(estilos), null, 2), 'utf8')
    return { ok: true }
  } catch {
    return { ok: false, error: 'No se pudieron guardar los estilos.' }
  }
}
