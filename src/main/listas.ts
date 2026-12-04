import { existsSync, readFileSync, writeFileSync } from 'node:fs'

/**
 * Lee una lista guardada en JSON. Si el archivo está dañado lanza un error en
 * lugar de devolver una lista vacía, para no sobrescribir lo guardado.
 */
export function leerLista<T>(ruta: string): T[] {
  if (!existsSync(ruta)) return []
  const datos: unknown = JSON.parse(readFileSync(ruta, 'utf8'))
  if (!Array.isArray(datos)) throw new Error(`Archivo no válido: ${ruta}`)
  return datos as T[]
}

export const guardarLista = <T>(ruta: string, lista: T[]): void =>
  writeFileSync(ruta, JSON.stringify(lista, null, 2), 'utf8')
