import { app, BrowserWindow, ipcMain, Menu, type IpcMainInvokeEvent } from 'electron'
import { guardarVelocidad, obtenerVelocidad } from './ajustes'
import { eliminarAnuncio, guardarAnuncio, obtenerAnuncios } from './anuncios'
import { elegirArchivoParaMostrar } from './archivosParaMostrar'
import { guardarEstilos, obtenerEstilos } from './estilos'
import { contenidoVacio } from '../shared/contenido'
import type {
  ContenidoEnVivo,
  DatosAnuncio,
  DatosBiblia,
  DatosCancion,
  DatosIglesia,
  Pasaje,
  RevisionVideo
} from '../shared/tipos'
import {
  elegirBiblia,
  eliminarBiblia,
  guardarBiblia,
  obtenerBiblias,
  obtenerCapitulo,
  obtenerLibros
} from './biblias'
import { eliminarCancion, guardarCancion, obtenerCanciones } from './canciones'
import { crearControlEnVivo } from './envivo'
import {
  atenderProtocoloMedios,
  confirmarFondos,
  declararProtocoloMedios,
  elegirFondos,
  eliminarFondo,
  contarFondosOcultos,
  restaurarFondos,
  obtenerFondos
} from './fondos'
import { guardarIglesia, obtenerIglesia } from './iglesia'
import { elegirLogo, obtenerLogo, obtenerVideoDelLogo, quitarLogo } from './logo'
import {
  asignarFondo,
  quitarBibliaDeServicios,
  quitarFondoDeServicios,
  fijarLineas,
  renombrarServicio,
  guardarCancionesDeServicio,
  guardarFondosDeServicio,
  guardarPasajesDeServicio,
  crearServicio,
  eliminarServicio,
  obtenerServicios,
  seleccionarServicio
} from './servicios'
import { crearUsuario, existeUsuario, validarCredenciales } from './usuarios'
import { crearVentana } from './ventanas'

let panel: BrowserWindow | null = null

function iniciar(): void {
  const ventanaPanel = crearVentana('panel', {
    width: 1280,
    height: 800,
    minWidth: 960,
    minHeight: 600,
    backgroundColor: '#1c1c1c',
    title: 'ProyectorIglesia'
  })
  panel = ventanaPanel

  const actualizarTitulo = (): void =>
    ventanaPanel.setTitle(obtenerIglesia().nombre || 'ProyectorIglesia')
  // Evita que el <title> de la página reemplace el nombre de la iglesia.
  ventanaPanel.on('page-title-updated', (evento) => evento.preventDefault())
  actualizarTitulo()

  const envivo = crearControlEnVivo(ventanaPanel)
  let sesionIniciada = false

  ventanaPanel.once('ready-to-show', () => {
    ventanaPanel.maximize()
    ventanaPanel.show()
  })
  // Al cerrar el panel se cierra toda la aplicación, incluida EnVivo.
  ventanaPanel.on('closed', () => app.quit())

  const esDelPanel = (evento: IpcMainInvokeEvent): boolean =>
    evento.sender === ventanaPanel.webContents

  /** Solo el panel, y solo con la sesión iniciada. */
  const protegido = <A extends unknown[], R>(canal: string, accion: (...args: A) => R): void => {
    ipcMain.handle(canal, (evento, ...args) => {
      if (!esDelPanel(evento) || !sesionIniciada) throw new Error('Acción no permitida')
      return accion(...(args as A))
    })
  }

  ipcMain.handle('usuario:existe', () => existeUsuario())
  ipcMain.handle('usuario:crear', (evento, usuario: string, clave: string) => {
    if (!esDelPanel(evento)) throw new Error('Acción no permitida')
    const resultado = crearUsuario(String(usuario), String(clave))
    if (resultado.ok) sesionIniciada = true
    return resultado
  })
  ipcMain.handle('sesion:iniciar', (evento, usuario: string, clave: string) => {
    if (!esDelPanel(evento)) throw new Error('Acción no permitida')
    const resultado = validarCredenciales(String(usuario), String(clave))
    if (resultado.ok) sesionIniciada = true
    return resultado
  })

  protegido('sesion:cerrar', () => {
    envivo.proyectar(contenidoVacio)
    envivo.cerrar()
    sesionIniciada = false
  })
  protegido('iglesia:obtener', () => obtenerIglesia())
  protegido('iglesia:guardar', (datos: DatosIglesia) => {
    const resultado = guardarIglesia(datos)
    if (resultado.ok) actualizarTitulo()
    return resultado
  })
  protegido('servicios:obtener', () => obtenerServicios())
  protegido('servicios:crear', (nombre: string) => crearServicio(String(nombre)))
  protegido('servicios:seleccionar', (id: string | null) =>
    seleccionarServicio(id === null ? null : String(id))
  )
  protegido('servicios:eliminar', (id: string, nombreEscrito: string) =>
    eliminarServicio(String(id), String(nombreEscrito))
  )
  protegido('fondos:obtener', () => obtenerFondos())
  protegido('fondos:eliminar', (id: string) => {
    // Primero se quita de los servicios; si eso falla, no se borra nada.
    const enServicios = quitarFondoDeServicios(String(id))
    return enServicios.ok ? eliminarFondo(String(id)) : enServicios
  })
  protegido('biblias:eliminar', (id: string) => {
    if (String(id).startsWith('incluida:')) return eliminarBiblia(String(id))
    const enServicios = quitarBibliaDeServicios(String(id))
    return enServicios.ok ? eliminarBiblia(String(id)) : enServicios
  })
  protegido('fondos:ocultos', () => contarFondosOcultos())
  protegido('fondos:restaurar', () => restaurarFondos())
  protegido('fondos:elegir', () => elegirFondos(ventanaPanel))
  protegido('fondos:confirmar', (revisiones: RevisionVideo[]) => confirmarFondos(revisiones))
  protegido('servicios:fondos', (servicioId: string, fondoIds: string[]) =>
    guardarFondosDeServicio(String(servicioId), fondoIds.map(String))
  )
  protegido('servicios:canciones', (servicioId: string, cancionIds: string[]) =>
    guardarCancionesDeServicio(String(servicioId), cancionIds.map(String))
  )
  protegido('servicios:pasajes', (servicioId: string, pasajes: Pasaje[]) =>
    guardarPasajesDeServicio(String(servicioId), pasajes)
  )
  protegido('biblias:libros', (id: string) => obtenerLibros(String(id)))
  protegido('biblias:capitulo', (id: string, libro: number, capitulo: number) =>
    obtenerCapitulo(String(id), Number(libro), Number(capitulo))
  )
  protegido('medio:elegir', () => elegirArchivoParaMostrar(ventanaPanel))
  protegido('anuncios:obtener', () => obtenerAnuncios())
  protegido('anuncios:guardar', (datos: DatosAnuncio) => guardarAnuncio(datos))
  protegido('anuncios:eliminar', (id: string) => eliminarAnuncio(String(id)))
  protegido('canciones:obtener', () => obtenerCanciones())
  protegido('canciones:guardar', (datos: DatosCancion) => guardarCancion(datos))
  protegido('canciones:eliminar', (id: string) => eliminarCancion(String(id)))
  protegido('biblias:obtener', () => obtenerBiblias())
  protegido('biblias:elegir', () => elegirBiblia(ventanaPanel))
  protegido('biblias:guardar', (datos: DatosBiblia) => guardarBiblia(datos))
  protegido('pantallas:obtener', () => envivo.obtenerEstado())
  protegido('envivo:abrir', (id: number) => envivo.abrir(id))
  protegido('envivo:cerrar', () => envivo.cerrar())
  protegido('contenido:proyectar', (contenido: ContenidoEnVivo) =>
    envivo.proyectar({
      texto: String(contenido.texto),
      clase: ['portada', 'cancion', 'versiculo', 'anuncio'].includes(contenido.clase!)
        ? contenido.clase
        : 'libre',
      medio: contenido.medio
        ? {
            id: String(contenido.medio.id),
            tipo: contenido.medio.tipo === 'video' ? 'video' : 'imagen',
            nombre: String(contenido.medio.nombre),
            pausado: contenido.medio.pausado === true,
            volumen:
              typeof contenido.medio.volumen === 'number'
                ? Math.min(Math.max(contenido.medio.volumen, 0), 1)
                : 1,
            reinicio: Number(contenido.medio.reinicio) || 0
          }
        : undefined,
      anuncios: Array.isArray(contenido.anuncios)
        ? contenido.anuncios.map((a) => ({
            titulo: String(a.titulo),
            cuando: String(a.cuando),
            detalle: String(a.detalle)
          }))
        : undefined,
      pie: String(contenido.pie),
      fondoId: typeof contenido.fondoId === 'string' ? contenido.fondoId : null,
      sinTexto: contenido.sinTexto === true,
      negro: contenido.negro === true,
      logo: contenido.logo
        ? {
            version: typeof contenido.logo.version === 'number' ? contenido.logo.version : null,
            nombre: String(contenido.logo.nombre),
            video: {
              version:
                typeof contenido.logo.video?.version === 'number'
                  ? contenido.logo.video.version
                  : null,
              bucle: contenido.logo.video?.bucle !== false
            }
          }
        : null
    })
  )
  protegido('servicios:renombrar', (id: string, nombre: string) =>
    renombrarServicio(String(id), String(nombre))
  )
  protegido('servicios:asignar', (id: string, destino: string, fondoId: string | null) =>
    asignarFondo(String(id), String(destino), typeof fondoId === 'string' ? fondoId : null)
  )
  protegido('servicios:lineas', (id: string, cancionId: string, lineas: number | null) =>
    fijarLineas(String(id), String(cancionId), typeof lineas === 'number' ? lineas : null)
  )
  protegido('logo:obtener', () => obtenerLogo())
  protegido('logo:video', () => obtenerVideoDelLogo())
  protegido('logo:elegir', () => elegirLogo(ventanaPanel))
  protegido('logo:quitar', () => quitarLogo())

  protegido('velocidad:guardar', (velocidad: unknown) => {
    const resultado = guardarVelocidad(velocidad)
    if (resultado.ok) {
      // El Monitor y EnVivo aplican el cambio al momento.
      for (const ventana of BrowserWindow.getAllWindows()) {
        ventana.webContents.send('velocidad:cambio', obtenerVelocidad())
      }
    }
    return resultado
  })

  protegido('estilos:guardar', (estilos: unknown) => {
    const resultado = guardarEstilos(estilos)
    if (resultado.ok) {
      for (const ventana of BrowserWindow.getAllWindows()) {
        ventana.webContents.send('estilos:cambio', obtenerEstilos())
      }
    }
    return resultado
  })

  ipcMain.handle('velocidad:obtener', () => obtenerVelocidad())
  ipcMain.handle('estilos:obtener', () => obtenerEstilos())
  // La ventana EnVivo también lo consulta al abrirse.
  ipcMain.handle('contenido:obtener', () => envivo.obtenerContenido())
}

declararProtocoloMedios()

if (!app.requestSingleInstanceLock()) {
  app.quit()
} else {
  app.on('second-instance', () => {
    if (!panel) return
    if (panel.isMinimized()) panel.restore()
    panel.focus()
  })
  app.whenReady().then(() => {
    Menu.setApplicationMenu(null)
    atenderProtocoloMedios()
    iniciar()
  })
  app.on('window-all-closed', () => app.quit())
}
