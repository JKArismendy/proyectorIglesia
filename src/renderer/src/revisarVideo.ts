import type { RevisionVideo } from '../../shared/tipos'

/**
 * Comprueba con el propio reproductor de la app que un video elegido se puede
 * mostrar en este equipo y toma un cuadro para su miniatura.
 */
export function revisarVideo(ficha: number): Promise<RevisionVideo> {
  return new Promise((resolver) => {
    const video = document.createElement('video')

    const terminar = (datos: RevisionVideo['datos']): void => {
      clearTimeout(limite)
      video.onloadeddata = video.onseeked = video.onerror = null
      // Libera el archivo.
      video.removeAttribute('src')
      video.load()
      resolver({ ficha, datos })
    }
    const limite = setTimeout(() => terminar(null), 20000)

    video.onerror = () => terminar(null)
    video.onloadeddata = () => {
      if (!video.videoWidth) return terminar(null)
      // Se evita el primer cuadro, que a veces es negro.
      video.currentTime = Math.min(1, video.duration / 2)
    }
    video.onseeked = () => {
      try {
        const lienzo = document.createElement('canvas')
        lienzo.width = 320
        lienzo.height = 180
        const escala = Math.max(320 / video.videoWidth, 180 / video.videoHeight)
        const ancho = video.videoWidth * escala
        const alto = video.videoHeight * escala
        lienzo.getContext('2d')!.drawImage(video, (320 - ancho) / 2, (180 - alto) / 2, ancho, alto)
        terminar({
          miniatura: lienzo.toDataURL('image/jpeg', 0.9),
          ancho: video.videoWidth,
          alto: video.videoHeight,
          duracion: video.duration
        })
      } catch {
        terminar(null)
      }
    }

    video.crossOrigin = 'anonymous'
    video.muted = true
    video.preload = 'auto'
    video.src = `medios://pendiente/${ficha}`
  })
}
