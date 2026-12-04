import { app } from 'electron'
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { DatosIglesia, Resultado } from '../shared/tipos'

const archivo = (): string => join(app.getPath('userData'), 'iglesia.json')

/** Deja solo los campos conocidos, como texto sin espacios sobrantes. */
function limpiar(datos: Partial<DatosIglesia> | null | undefined): DatosIglesia {
  const texto = (valor: unknown): string => (typeof valor === 'string' ? valor.trim() : '')
  return {
    nombre: texto(datos?.nombre),
    pastor: texto(datos?.pastor),
    direccion: texto(datos?.direccion),
    ciudad: texto(datos?.ciudad),
    telefono: texto(datos?.telefono),
    correo: texto(datos?.correo)
  }
}

export function obtenerIglesia(): DatosIglesia {
  try {
    return limpiar(JSON.parse(readFileSync(archivo(), 'utf8')))
  } catch {
    // Todavía no se ha guardado nada o el archivo no se puede leer.
    return limpiar(null)
  }
}

export function guardarIglesia(datos: DatosIglesia): Resultado {
  const limpios = limpiar(datos)
  if (!limpios.nombre) return { ok: false, error: 'Escribe el nombre de la iglesia.' }

  try {
    writeFileSync(archivo(), JSON.stringify(limpios, null, 2), 'utf8')
    return { ok: true }
  } catch {
    return { ok: false, error: 'No se pudieron guardar los datos.' }
  }
}
