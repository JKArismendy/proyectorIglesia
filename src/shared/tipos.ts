import type { Estilos } from './estilos'

export interface Pantalla {
  id: number
  nombre: string
  ancho: number
  alto: number
  principal: boolean
}

export interface EstadoPantallas {
  /** Pantallas donde se puede proyectar (todas menos la del panel). */
  disponibles: Pantalla[]
  /** Pantalla donde está abierta EnVivo, o null si está cerrada. */
  proyectandoEn: number | null
}

/** Un anuncio tal como se dibuja en pantalla. */
export interface BloqueAnuncio {
  titulo: string
  /** Día, fecha y hora en una sola línea; puede estar vacío. */
  cuando: string
  detalle: string
}

/** Video o imagen elegido del equipo para mostrarlo sin guardarlo en la app. */
export interface MedioEnPantalla {
  id: string
  tipo: 'imagen' | 'video'
  nombre: string
  /** Controles del video. */
  pausado?: boolean
  /** De 0 a 1; sin dato, al máximo. */
  volumen?: number
  /** Aumenta cada vez que se pide volver al inicio. */
  reinicio?: number
}

/** Qué es el texto proyectado; decide con qué estilo se dibuja. */
export type ClaseDeTexto = 'portada' | 'cancion' | 'versiculo' | 'anuncio' | 'libre'

/** El fondo y el texto son capas independientes. */
export interface ContenidoEnVivo {
  texto: string
  /** Sin dato se dibuja como texto libre. */
  clase?: ClaseDeTexto
  /** Si existe, se ve a pantalla completa por encima del fondo y el texto. */
  medio?: MedioEnPantalla
  /** Si existe, el texto son anuncios y se dibujan con este formato. */
  anuncios?: BloqueAnuncio[]
  /** Referencia que se muestra debajo, por ejemplo «Juan 3:16». */
  pie: string
  /** null = fondo negro. */
  fondoId: string | null
  /** Controles rápidos: ocultan algo sin perder lo que había. */
  sinTexto: boolean
  negro: boolean
  /** Si no es null, se muestra el logo en lugar del contenido. */
  logo: Logo | null
}

/** Velocidad de la aparición gradual: «baja» es la más lenta. */
export type Velocidad = 'baja' | 'media' | 'alta'

export interface Logo {
  /** Cambia cada vez que se elige otra imagen; null si no hay imagen. */
  version: number | null
  /** Se muestra cuando no hay imagen de logo. */
  nombre: string
  video: VideoDelLogo
}

/** Video del logo. «version» es null si es el que viene con la app. */
export interface VideoDelLogo {
  version: number | null
  /** Si se repite sin fin; si no, se reproduce una vez y queda en el último cuadro. */
  bucle: boolean
}

export interface DatosIglesia {
  nombre: string
  pastor: string
  direccion: string
  ciudad: string
  telefono: string
  correo: string
}

export interface Servicio {
  id: string
  nombre: string
  /** Fecha de creación en formato ISO. */
  creado: string
  /** Ids de los fondos disponibles para este servicio. */
  fondos: string[]
  /** Ids de las canciones de este servicio. */
  canciones: string[]
  /** Pasajes bíblicos preparados para este servicio. */
  pasajes: Pasaje[]
  /** Líneas por tarjeta de cada canción; sin dato se respetan las estrofas. */
  lineas: Record<string, number>
  /** Fondo asignado a cada canción (clave = id de la canción). */
  asignados: Record<string, string>
}

export interface Pasaje {
  id: string
  bibliaId: string
  libro: number
  libroNombre: string
  capitulo: number
  /** null = desde el primer versículo del capítulo. */
  desde: number | null
  /** null = hasta el último versículo del capítulo. */
  hasta: number | null
  /** Fondo de este pasaje; sin él se mantiene el que esté puesto. */
  fondoId?: string | null
}

export interface LibroBiblia {
  numero: number
  nombre: string
  capitulos: number[]
}

export interface Versiculo {
  numero: number
  texto: string
}

export interface Fondo {
  id: string
  color: string
  tono: 'oscuro' | 'medio' | 'claro'
  /** true si se agregó en este PC; false si viene con la app. */
  propio: boolean
  /** true si es un video en bucle. Sus ids empiezan por «video-». */
  animado?: boolean
  nombre?: string
  /** Resoluciones disponibles de un fondo agregado, ya legibles. */
  versiones?: string[]
}

export interface SeleccionFondos {
  total: number
  /** Videos que la interfaz debe comprobar antes de agregarlos. */
  videos: { ficha: number; archivo: string }[]
}

export interface RevisionVideo {
  ficha: number
  /** null si el video no se puede reproducir en este equipo. */
  datos: { miniatura: string; ancho: number; alto: number; duracion: number } | null
}

export interface ResultadoImportacion {
  agregados: number
  /** Fondos que ya existían y recibieron versiones nuevas o reemplazadas. */
  actualizados: number
  /** Nombres de los archivos que no se pudieron agregar. */
  fallidos: string[]
  avisos: string[]
}

/** Los anuncios son comunes a todos los servicios. */
export interface DatosAnuncio {
  /** Sin id se crea un anuncio nuevo. */
  id?: string
  titulo: string
  detalle: string
  /** Texto informativo, como «Viernes»; vacío = sin día. */
  dia: string
  /** AAAA-MM-DD o null. Se muestra, y al pasar ese día el anuncio se desactiva. */
  fecha: string | null
  /** HH:MM en 24 horas o null. Solo informa. */
  hora: string | null
  /** false = el usuario decidió no mostrarlo por ahora. */
  activo: boolean
  /** null = se mantiene el fondo que esté puesto. */
  fondoId: string | null
}

export type Anuncio = DatosAnuncio & { id: string }

export interface DatosCancion {
  /** Sin id se crea una canción nueva. */
  id?: string
  titulo: string
  /** Las diapositivas se separan con una línea en blanco. */
  letra: string
}

export type Cancion = Required<DatosCancion>

export interface DatosBiblia {
  nombre: string
  version: string
  idioma: string
}

/** consultable es false cuando no se pueden extraer versículos (PDF). */
export type Biblia = DatosBiblia & { id: string; consultable: boolean; propia: boolean }

export type SeleccionBiblia =
  | { estado: 'cancelada' }
  | { estado: 'error'; error: string }
  | { estado: 'lista'; propuesta: DatosBiblia; aviso: string }

export interface EstadoServicios {
  servicios: Servicio[]
  /** Servicio que se usa en vivo, o null si no se ha elegido ninguno. */
  activoId: string | null
}

export type Resultado = { ok: true } | { ok: false; error: string }

export interface Api {
  obtenerFondos(): Promise<Fondo[]>
  elegirFondos(): Promise<SeleccionFondos>
  confirmarFondos(revisiones: RevisionVideo[]): Promise<ResultadoImportacion>
  eliminarFondo(id: string): Promise<Resultado>
  contarFondosOcultos(): Promise<number>
  restaurarFondos(): Promise<Resultado>
  eliminarBiblia(id: string): Promise<Resultado>
  guardarFondosDeServicio(servicioId: string, fondoIds: string[]): Promise<Resultado>
  guardarCancionesDeServicio(servicioId: string, cancionIds: string[]): Promise<Resultado>

  obtenerEstilos(): Promise<Estilos>
  guardarEstilos(estilos: Estilos): Promise<Resultado>
  alCambiarEstilos(escucha: (estilos: Estilos) => void): () => void

  /** null si se cancela el explorador de archivos. */
  elegirArchivoParaMostrar(): Promise<MedioEnPantalla | null>

  obtenerAnuncios(): Promise<Anuncio[]>
  guardarAnuncio(datos: DatosAnuncio): Promise<Resultado>
  eliminarAnuncio(id: string): Promise<Resultado>

  obtenerCanciones(): Promise<Cancion[]>
  guardarCancion(datos: DatosCancion): Promise<Resultado>
  eliminarCancion(id: string): Promise<Resultado>

  obtenerBiblias(): Promise<Biblia[]>
  elegirBiblia(): Promise<SeleccionBiblia>
  guardarBiblia(datos: DatosBiblia): Promise<Resultado>
  obtenerLibros(bibliaId: string): Promise<LibroBiblia[]>
  obtenerCapitulo(bibliaId: string, libro: number, capitulo: number): Promise<Versiculo[]>
  guardarPasajesDeServicio(servicioId: string, pasajes: Pasaje[]): Promise<Resultado>

  obtenerServicios(): Promise<EstadoServicios>
  crearServicio(nombre: string): Promise<Resultado>
  /** null quita la selección. */
  seleccionarServicio(id: string | null): Promise<Resultado>
  renombrarServicio(id: string, nombre: string): Promise<Resultado>
  asignarFondo(servicioId: string, destino: string, fondoId: string | null): Promise<Resultado>
  fijarLineas(servicioId: string, cancionId: string, lineas: number | null): Promise<Resultado>

  obtenerVelocidad(): Promise<Velocidad>
  guardarVelocidad(velocidad: Velocidad): Promise<Resultado>
  alCambiarVelocidad(escucha: (velocidad: Velocidad) => void): () => void

  obtenerLogo(): Promise<number | null>
  obtenerVideoDelLogo(): Promise<VideoDelLogo>
  elegirLogo(): Promise<Resultado>
  quitarLogo(): Promise<Resultado>
  eliminarServicio(id: string, nombreEscrito: string): Promise<Resultado>

  obtenerIglesia(): Promise<DatosIglesia>
  guardarIglesia(datos: DatosIglesia): Promise<Resultado>

  existeUsuario(): Promise<boolean>
  crearUsuario(usuario: string, clave: string): Promise<Resultado>
  iniciarSesion(usuario: string, clave: string): Promise<Resultado>
  cerrarSesion(): Promise<void>

  obtenerPantallas(): Promise<EstadoPantallas>
  abrirEnVivo(idPantalla: number): Promise<Resultado>
  cerrarEnVivo(): Promise<void>
  alCambiarPantallas(escucha: (estado: EstadoPantallas) => void): () => void

  proyectar(contenido: ContenidoEnVivo): Promise<void>
  obtenerContenido(): Promise<ContenidoEnVivo>
  alCambiarContenido(escucha: (contenido: ContenidoEnVivo) => void): () => void
}
