// Regla de nombres para saber qué archivos son versiones de un mismo fondo:
//   nombre-720p · nombre-1080p · nombre-2k (o -1440p) · nombre-4k (o -2160p)
// Un archivo sin esa terminación es un fondo con una sola versión.

export type Resolucion = '720' | '1080' | '1440' | '2160'
/** «unica» = archivo cuyo nombre no indica resolución. */
export type ClaveArchivo = Resolucion | 'unica'

const terminaciones: Record<string, Resolucion> = {
  '720p': '720',
  '1080p': '1080',
  '1440p': '1440',
  '2k': '1440',
  '2160p': '2160',
  '4k': '2160'
}

export const etiquetas: Record<ClaveArchivo, string> = {
  '720': '720p',
  '1080': '1080p',
  '1440': '2K',
  '2160': '4K',
  unica: 'una versión'
}

export interface NombreAnalizado {
  /** Sirve para reconocer las versiones de un mismo fondo. */
  base: string
  /** Nombre para mostrar. */
  nombre: string
  resolucion: Resolucion | null
}

export function analizarNombre(archivo: string): NombreAnalizado {
  const sinExtension = archivo.replace(/\.[^.]+$/, '')
  const con = /^(.+?)[\s_-]+(720p|1080p|1440p|2160p|2k|4k)$/i.exec(sinExtension)
  // La proporción («16x9») no forma parte del nombre.
  const tronco = (con ? con[1] : sinExtension).replace(/[\s_-]+16x9$/i, '')
  const legible = tronco.replace(/[\s_-]+/g, ' ').trim() || sinExtension
  return {
    base: legible.toLowerCase(),
    nombre: legible.charAt(0).toUpperCase() + legible.slice(1),
    resolucion: con ? terminaciones[con[2].toLowerCase()] : null
  }
}

/**
 * La versión más pequeña que cubre la pedida; si ninguna alcanza, la mayor.
 * El Monitor («mini» o «previa») usa siempre la más pequeña.
 */
export function elegirArchivo(disponibles: ClaveArchivo[], pedida: string): ClaveArchivo {
  const ordenadas = disponibles
    .filter((v): v is Resolucion => v !== 'unica')
    .sort((a, b) => Number(a) - Number(b))
  if (ordenadas.length === 0) return 'unica'
  if (pedida === 'mini' || pedida === 'previa') return ordenadas[0]
  return ordenadas.find((v) => Number(v) >= Number(pedida)) ?? ordenadas.at(-1)!
}
