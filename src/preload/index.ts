import { contextBridge, ipcRenderer, type IpcRendererEvent } from 'electron'
import type { Api } from '../shared/tipos'

function suscribir<T>(canal: string, escucha: (dato: T) => void): () => void {
  const manejador = (_evento: IpcRendererEvent, dato: T): void => escucha(dato)
  ipcRenderer.on(canal, manejador)
  return () => {
    ipcRenderer.removeListener(canal, manejador)
  }
}

const api: Api = {
  obtenerVelocidad: () => ipcRenderer.invoke('velocidad:obtener'),
  guardarVelocidad: (velocidad) => ipcRenderer.invoke('velocidad:guardar', velocidad),
  alCambiarVelocidad: (escucha) => suscribir('velocidad:cambio', escucha),

  renombrarServicio: (id, nombre) => ipcRenderer.invoke('servicios:renombrar', id, nombre),
  asignarFondo: (servicioId, destino, fondoId) =>
    ipcRenderer.invoke('servicios:asignar', servicioId, destino, fondoId),
  fijarLineas: (servicioId, cancionId, lineas) =>
    ipcRenderer.invoke('servicios:lineas', servicioId, cancionId, lineas),
  obtenerLogo: () => ipcRenderer.invoke('logo:obtener'),
  obtenerVideoDelLogo: () => ipcRenderer.invoke('logo:video'),
  elegirLogo: () => ipcRenderer.invoke('logo:elegir'),
  quitarLogo: () => ipcRenderer.invoke('logo:quitar'),

  obtenerFondos: () => ipcRenderer.invoke('fondos:obtener'),
  eliminarFondo: (id) => ipcRenderer.invoke('fondos:eliminar', id),
  eliminarBiblia: (id) => ipcRenderer.invoke('biblias:eliminar', id),
  contarFondosOcultos: () => ipcRenderer.invoke('fondos:ocultos'),
  restaurarFondos: () => ipcRenderer.invoke('fondos:restaurar'),
  elegirFondos: () => ipcRenderer.invoke('fondos:elegir'),
  confirmarFondos: (revisiones) => ipcRenderer.invoke('fondos:confirmar', revisiones),
  guardarFondosDeServicio: (servicioId, fondoIds) =>
    ipcRenderer.invoke('servicios:fondos', servicioId, fondoIds),
  guardarCancionesDeServicio: (servicioId, cancionIds) =>
    ipcRenderer.invoke('servicios:canciones', servicioId, cancionIds),

  obtenerEstilos: () => ipcRenderer.invoke('estilos:obtener'),
  guardarEstilos: (estilos) => ipcRenderer.invoke('estilos:guardar', estilos),
  alCambiarEstilos: (escucha) => suscribir('estilos:cambio', escucha),

  elegirArchivoParaMostrar: () => ipcRenderer.invoke('medio:elegir'),

  obtenerAnuncios: () => ipcRenderer.invoke('anuncios:obtener'),
  guardarAnuncio: (datos) => ipcRenderer.invoke('anuncios:guardar', datos),
  eliminarAnuncio: (id) => ipcRenderer.invoke('anuncios:eliminar', id),

  obtenerCanciones: () => ipcRenderer.invoke('canciones:obtener'),
  guardarCancion: (datos) => ipcRenderer.invoke('canciones:guardar', datos),
  eliminarCancion: (id) => ipcRenderer.invoke('canciones:eliminar', id),

  obtenerBiblias: () => ipcRenderer.invoke('biblias:obtener'),
  elegirBiblia: () => ipcRenderer.invoke('biblias:elegir'),
  guardarBiblia: (datos) => ipcRenderer.invoke('biblias:guardar', datos),
  obtenerLibros: (bibliaId) => ipcRenderer.invoke('biblias:libros', bibliaId),
  obtenerCapitulo: (bibliaId, libro, capitulo) =>
    ipcRenderer.invoke('biblias:capitulo', bibliaId, libro, capitulo),
  guardarPasajesDeServicio: (servicioId, pasajes) =>
    ipcRenderer.invoke('servicios:pasajes', servicioId, pasajes),

  obtenerServicios: () => ipcRenderer.invoke('servicios:obtener'),
  crearServicio: (nombre) => ipcRenderer.invoke('servicios:crear', nombre),
  seleccionarServicio: (id) => ipcRenderer.invoke('servicios:seleccionar', id),
  eliminarServicio: (id, nombreEscrito) =>
    ipcRenderer.invoke('servicios:eliminar', id, nombreEscrito),

  obtenerIglesia: () => ipcRenderer.invoke('iglesia:obtener'),
  guardarIglesia: (datos) => ipcRenderer.invoke('iglesia:guardar', datos),

  existeUsuario: () => ipcRenderer.invoke('usuario:existe'),
  crearUsuario: (usuario, clave) => ipcRenderer.invoke('usuario:crear', usuario, clave),
  iniciarSesion: (usuario, clave) => ipcRenderer.invoke('sesion:iniciar', usuario, clave),
  cerrarSesion: () => ipcRenderer.invoke('sesion:cerrar'),

  obtenerPantallas: () => ipcRenderer.invoke('pantallas:obtener'),
  abrirEnVivo: (id) => ipcRenderer.invoke('envivo:abrir', id),
  cerrarEnVivo: () => ipcRenderer.invoke('envivo:cerrar'),
  alCambiarPantallas: (escucha) => suscribir('pantallas:cambio', escucha),

  proyectar: (contenido) => ipcRenderer.invoke('contenido:proyectar', contenido),
  obtenerContenido: () => ipcRenderer.invoke('contenido:obtener'),
  alCambiarContenido: (escucha) => suscribir('contenido:cambio', escucha)
}

contextBridge.exposeInMainWorld('api', api)
