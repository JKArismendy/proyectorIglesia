import { useEffect, useState } from 'react'
import { contenidoVacio } from '../../shared/contenido'
import type { ContenidoEnVivo } from '../../shared/tipos'
import { Escena, type VersionFondo } from './Escena'

/** La versión más pequeña que cubre la pantalla, admitiendo ampliarla un 15 %. */
function versionParaLaPantalla(): VersionFondo {
  const ancho = window.innerWidth * window.devicePixelRatio
  const alto = window.innerHeight * window.devicePixelRatio
  const cubre = (a: number, h: number): boolean => ancho <= a * 1.15 && alto <= h * 1.15
  if (cubre(1280, 720)) return '720'
  if (cubre(1920, 1080)) return '1080'
  if (cubre(2560, 1440)) return '1440'
  return '2160'
}

export function EnVivo() {
  const [contenido, setContenido] = useState<ContenidoEnVivo>(contenidoVacio)
  const [version, setVersion] = useState(versionParaLaPantalla)

  useEffect(() => {
    const cancelar = window.api.alCambiarContenido(setContenido)
    window.api.obtenerContenido().then(setContenido)
    return cancelar
  }, [])

  useEffect(() => {
    // La ventana alcanza su tamaño final al pasar a pantalla completa.
    const ajustar = (): void => setVersion(versionParaLaPantalla())
    window.addEventListener('resize', ajustar)
    return () => window.removeEventListener('resize', ajustar)
  }, [])

  return (
    <main className="salida">
      <Escena contenido={contenido} version={version} />
    </main>
  )
}
