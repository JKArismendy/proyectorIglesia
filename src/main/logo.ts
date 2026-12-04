import { app, dialog, nativeImage, type BrowserWindow } from 'electron'
import { copyFileSync, existsSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { extname, join } from 'node:path'
import type { Resultado, VideoDelLogo } from '../shared/tipos'

export const rutaDelLogo = (): string => join(app.getPath('userData'), 'logo.png')

const extensionesDeVideo = ['mp4', 'webm', 'mov', 'm4v']
const rutaDelAjusteDelVideo = (): string => join(app.getPath('userData'), 'logo-video.json')

/** Video que subió el usuario: su archivo y si se repite sin fin. */
function videoPropio(): { ruta: string; bucle: boolean } | null {
  try {
    const { archivo, bucle } = JSON.parse(readFileSync(rutaDelAjusteDelVideo(), 'utf8'))
    const ruta = join(app.getPath('userData'), String(archivo))
    return existsSync(ruta) ? { ruta, bucle: bucle !== false } : null
  } catch {
    return null
  }
}

/** Video del logo: el del usuario si lo hay; si no, el que viene con la app. */
export const obtenerVideoDelLogo = (): VideoDelLogo => {
  const propio = videoPropio()
  return propio
    ? { version: Math.round(statSync(propio.ruta).mtimeMs), bucle: propio.bucle }
    : { version: null, bucle: true }
}

/** Ruta del video a mostrar; «previa» es la copia ligera del Monitor (solo en el incluido). */
export const rutaDelVideoDelLogo = (previa: boolean): string =>
  videoPropio()?.ruta ??
  join(
    app.getAppPath(),
    'resources',
    'logo',
    previa ? 'logo-tabernaculo-previa.mp4' : 'logo-tabernaculo-bucle.mp4'
  )

/** Tipo de contenido del video del logo, para entregarlo al reproductor. */
export const tipoDelVideoDelLogo = (): string => {
  const propio = videoPropio()
  if (!propio) return 'video/mp4'
  const extension = extname(propio.ruta).slice(1).toLowerCase()
  return extension === 'webm' ? 'video/webm' : extension === 'mov' ? 'video/quicktime' : 'video/mp4'
}

function quitarVideoPropio(): void {
  const propio = videoPropio()
  if (propio) rmSync(propio.ruta, { force: true })
  rmSync(rutaDelAjusteDelVideo(), { force: true })
}

/** Fecha del archivo, para que las ventanas noten cuando cambia; null si no hay. */
export const obtenerLogo = (): number | null =>
  existsSync(rutaDelLogo()) ? Math.round(statSync(rutaDelLogo()).mtimeMs) : null

export async function elegirLogo(ventana: BrowserWindow): Promise<Resultado> {
  const { filePaths } = await dialog.showOpenDialog(ventana, {
    title: 'Elegir logo',
    properties: ['openFile'],
    filters: [
      { name: 'Imágenes y videos', extensions: ['png', 'jpg', 'jpeg', ...extensionesDeVideo] },
      { name: 'Imágenes', extensions: ['png', 'jpg', 'jpeg'] },
      { name: 'Videos', extensions: extensionesDeVideo }
    ]
  })
  if (!filePaths[0]) return { ok: true }

  const extension = extname(filePaths[0]).slice(1).toLowerCase()
  if (extensionesDeVideo.includes(extension)) {
    const { response } = await dialog.showMessageBox(ventana, {
      type: 'question',
      title: 'Video del logo',
      message: '¿Este video es un bucle?',
      detail:
        'Si es un bucle, se repite sin fin mientras el logo esté en pantalla. ' +
        'Si no, se reproduce una sola vez y se queda en el último cuadro.',
      buttons: ['Sí, es un bucle', 'No, una sola vez', 'Cancelar'],
      defaultId: 0,
      cancelId: 2
    })
    if (response === 2) return { ok: true }
    try {
      quitarVideoPropio()
      const archivo = `logo-video.${extension}`
      copyFileSync(filePaths[0], join(app.getPath('userData'), archivo))
      writeFileSync(rutaDelAjusteDelVideo(), JSON.stringify({ archivo, bucle: response === 0 }))
      return { ok: true }
    } catch {
      return { ok: false, error: 'No se pudo guardar el video del logo.' }
    }
  }

  try {
    let imagen = nativeImage.createFromPath(filePaths[0])
    if (imagen.isEmpty()) return { ok: false, error: 'Ese archivo no es una imagen válida.' }
    // PNG conserva la transparencia. Se reduce si es mayor de lo necesario.
    if (imagen.getSize().width > 1920) imagen = imagen.resize({ width: 1920, quality: 'best' })
    writeFileSync(rutaDelLogo(), imagen.toPNG())
    return { ok: true }
  } catch {
    return { ok: false, error: 'No se pudo guardar el logo.' }
  }
}

export function quitarLogo(): Resultado {
  try {
    rmSync(rutaDelLogo(), { force: true })
    quitarVideoPropio()
    return { ok: true }
  } catch {
    return { ok: false, error: 'No se pudo quitar el logo.' }
  }
}
