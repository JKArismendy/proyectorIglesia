import { screen, type BrowserWindow, type Display } from 'electron'
import { contenidoVacio } from '../shared/contenido'
import type { ContenidoEnVivo, EstadoPantallas, Pantalla, Resultado } from '../shared/tipos'
import { crearVentana } from './ventanas'

/**
 * Controla la ventana de la segunda pantalla.
 * Con Windows en modo «Duplicar», el sistema informa una sola pantalla,
 * por lo que no aparece ninguna disponible. Hace falta el modo «Extender».
 */
export function crearControlEnVivo(panel: BrowserWindow) {
  let ventana: BrowserWindow | null = null
  let idProyectando: number | null = null
  let contenido: ContenidoEnVivo = contenidoVacio

  const pantallaDelPanel = (): Display => screen.getDisplayMatching(panel.getBounds())

  const describir = (pantalla: Display, indice: number): Pantalla => ({
    id: pantalla.id,
    nombre: pantalla.label || `Pantalla ${indice + 1}`,
    ancho: Math.round(pantalla.size.width * pantalla.scaleFactor),
    alto: Math.round(pantalla.size.height * pantalla.scaleFactor),
    principal: pantalla.id === screen.getPrimaryDisplay().id
  })

  function obtenerEstado(): EstadoPantallas {
    const idPanel = pantallaDelPanel().id
    const disponibles = screen
      .getAllDisplays()
      .map((pantalla, indice) => ({ pantalla, indice }))
      .filter(({ pantalla }) => pantalla.id !== idPanel || pantalla.id === idProyectando)
      .map(({ pantalla, indice }) => describir(pantalla, indice))
    return { disponibles, proyectandoEn: idProyectando }
  }

  function notificar(): void {
    if (!panel.isDestroyed()) panel.webContents.send('pantallas:cambio', obtenerEstado())
  }

  function cerrar(): void {
    const anterior = ventana
    ventana = null
    idProyectando = null
    if (anterior && !anterior.isDestroyed()) anterior.destroy()
    notificar()
  }

  function abrir(idPantalla: number): Resultado {
    if (idProyectando === idPantalla) return { ok: true }

    const destino = screen.getAllDisplays().find((pantalla) => pantalla.id === idPantalla)
    if (!destino) return { ok: false, error: 'Esa pantalla ya no está conectada.' }
    if (destino.id === pantallaDelPanel().id) {
      return { ok: false, error: 'No se puede proyectar sobre la pantalla del panel.' }
    }

    cerrar()
    const nueva = crearVentana('envivo', {
      ...destino.bounds,
      frame: false,
      thickFrame: false,
      roundedCorners: false,
      resizable: false,
      movable: false,
      minimizable: false,
      skipTaskbar: true,
      backgroundColor: '#000000',
      title: 'EnVivo'
    })
    ventana = nueva
    idProyectando = destino.id

    nueva.once('ready-to-show', () => {
      nueva.setBounds(destino.bounds)
      nueva.showInactive()
      nueva.setFullScreen(true)
      // El panel conserva el foco para seguir operando con el teclado.
      panel.focus()
    })
    nueva.webContents.on('before-input-event', (_evento, tecla) => {
      if (tecla.type === 'keyDown' && tecla.key === 'Escape') cerrar()
    })
    nueva.on('closed', () => {
      if (ventana === nueva) cerrar()
    })

    notificar()
    return { ok: true }
  }

  function proyectar(nuevoContenido: ContenidoEnVivo): void {
    contenido = nuevoContenido
    ventana?.webContents.send('contenido:cambio', contenido)
  }

  const alDesconectar = (_evento: unknown, pantalla: Display): void => {
    if (pantalla.id === idProyectando) cerrar()
    else notificar()
  }
  const alCambiarMedidas = (): void => {
    const actual = screen.getAllDisplays().find((pantalla) => pantalla.id === idProyectando)
    if (actual && ventana) ventana.setBounds(actual.bounds)
    notificar()
  }

  /**
   * EnVivo no aparece en Alt+Tab: si otra aplicación la tapó, vuelve al frente
   * al regresar al panel, sin quitarle el foco.
   */
  function traerAlFrente(): void {
    if (!ventana || ventana.isDestroyed()) return
    if (ventana.isMinimized() || !ventana.isVisible()) ventana.showInactive()
    ventana.moveTop()
  }
  panel.on('focus', traerAlFrente)

  screen.on('display-added', notificar)
  screen.on('display-removed', alDesconectar)
  screen.on('display-metrics-changed', alCambiarMedidas)
  // Si el panel se arrastra a otro monitor, cambia cuál es la «segunda» pantalla.
  panel.on('moved', notificar)

  return {
    obtenerEstado,
    abrir,
    cerrar,
    proyectar,
    obtenerContenido: (): ContenidoEnVivo => contenido
  }
}
