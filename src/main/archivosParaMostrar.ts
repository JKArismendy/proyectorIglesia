// Videos e imágenes que se muestran una vez, sin agregarlos a los fondos. No se
// copian: se leen desde donde están.
import { dialog, type BrowserWindow } from 'electron'
import { randomUUID } from 'node:crypto'
import { extname, basename } from 'node:path'
import type { MedioEnPantalla } from '../shared/tipos'

const tiposDeImagen: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  gif: 'image/gif',
  bmp: 'image/bmp'
}

const tiposDeVideo: Record<string, string> = {
  mp4: 'video/mp4',
  m4v: 'video/mp4',
  mov: 'video/mp4',
  webm: 'video/webm',
  mkv: 'video/x-matroska'
}

/** Solo se pueden leer los archivos que la persona eligió en esta sesión. */
const elegidos = new Map<string, { ruta: string; contenido: string; esVideo: boolean }>()

export const archivoElegido = (id: string) => elegidos.get(id)

export async function elegirArchivoParaMostrar(
  ventana: BrowserWindow
): Promise<MedioEnPantalla | null> {
  const { canceled, filePaths } = await dialog.showOpenDialog(ventana, {
    title: 'Elegir un video o una imagen para mostrar',
    properties: ['openFile'],
    filters: [
      {
        name: 'Videos e imágenes',
        extensions: [...Object.keys(tiposDeVideo), ...Object.keys(tiposDeImagen)]
      }
    ]
  })
  const ruta = filePaths[0]
  if (canceled || !ruta) return null

  const extension = extname(ruta).slice(1).toLowerCase()
  const esVideo = extension in tiposDeVideo
  const contenido = tiposDeVideo[extension] ?? tiposDeImagen[extension]
  if (!contenido) return null

  const id = randomUUID()
  elegidos.set(id, { ruta, contenido, esVideo })
  return { id, tipo: esVideo ? 'video' : 'imagen', nombre: basename(ruta) }
}
