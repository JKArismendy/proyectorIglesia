import { app, dialog, nativeImage, protocol, type BrowserWindow, type NativeImage } from 'electron'
import { randomUUID } from 'node:crypto'
import { mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { copyFile, readFile } from 'node:fs/promises'
import { basename, extname, join } from 'node:path'
import {
  analizarNombre,
  elegirArchivo,
  etiquetas,
  type ClaveArchivo
} from '../shared/nombresDeFondos'
import type {
  Fondo,
  Resultado,
  ResultadoImportacion,
  RevisionVideo,
  SeleccionFondos
} from '../shared/tipos'
import { guardarLista, leerLista } from './listas'
import { rutaDelLogo, rutaDelVideoDelLogo, tipoDelVideoDelLogo } from './logo'
import { archivoElegido } from './archivosParaMostrar'
import { servirVideo } from './servirVideo'

const carpetaIncluidos = (): string => join(app.getAppPath(), 'resources', 'fondos')
const carpetaPropios = (): string => join(app.getPath('userData'), 'fondos')
const indicePropios = (): string => join(carpetaPropios(), 'propios.json')

/** Un fondo agregado en este PC. Sus archivos se usan tal como se subieron. */
type FondoGuardado = Fondo & {
  base?: string
  /** Nombre del archivo copiado de cada versión. */
  archivos?: Partial<Record<ClaveArchivo, string>>
}

const versionesDeImagen = ['mini', '720', '1080', '1440', '2160']
const versionesDeVideo = ['previa', '720', '1080', '1440', '2160']

function fondosIncluidos(): Fondo[] {
  const leer = <T>(...ruta: string[]): T =>
    JSON.parse(readFileSync(join(carpetaIncluidos(), ...ruta), 'utf8')) as T
  try {
    // El catálogo describe toda la colección; la app solo trae los de incluidos.json.
    const incluidos = new Set(leer<string[]>('incluidos.json'))
    return leer<Fondo[]>('fijos', 'catalogo.json')
      .filter(({ id }) => incluidos.has(id))
      .map(({ id, color, tono }) => ({ id, color, tono, propio: false }))
  } catch {
    return []
  }
}

function fondosAnimados(): Fondo[] {
  try {
    const catalogo = readFileSync(join(carpetaIncluidos(), 'motion', 'catalogo.json'), 'utf8')
    return (JSON.parse(catalogo) as Fondo[]).map((f) => ({ ...f, propio: false, animado: true }))
  } catch {
    return []
  }
}

const indiceOcultos = (): string => join(carpetaPropios(), 'ocultos.json')

/** Fondos incluidos que la persona quitó. Sus archivos siguen en la app. */
function idsOcultos(): string[] {
  try {
    return leerLista<string>(indiceOcultos())
  } catch {
    return []
  }
}

let cache: Map<string, FondoGuardado> | null = null

function indice(): Map<string, FondoGuardado> {
  if (!cache) {
    const ocultos = new Set(idsOcultos())
    const incluidos = [...fondosAnimados(), ...fondosIncluidos()].filter((f) => !ocultos.has(f.id))
    cache = new Map(
      [...leerLista<FondoGuardado>(indicePropios()), ...incluidos].map((f) => [f.id, f])
    )
  }
  return cache
}

export const contarFondosOcultos = (): number => idsOcultos().length

export function restaurarFondos(): Resultado {
  try {
    rmSync(indiceOcultos(), { force: true })
    cache = null
    return { ok: true }
  } catch {
    return { ok: false, error: 'No se pudieron restaurar los fondos.' }
  }
}

export const obtenerFondos = (): Fondo[] =>
  [...indice().values()].map(({ base: _base, archivos, ...fondo }) =>
    archivos
      ? {
          ...fondo,
          versiones: (Object.keys(archivos) as ClaveArchivo[])
            .sort((a, b) => Number(a) - Number(b))
            .map((v) => etiquetas[v])
        }
      : fondo
  )

/* ---------- Agregar fondos ---------- */

interface Elegido {
  ruta: string
  version: ClaveArchivo
}

interface Grupo {
  base: string
  nombre: string
  animado: boolean
  elegidos: Elegido[]
}

let grupos: Grupo[] = []
/** Videos que esperan la comprobación de la interfaz; la ficha es su posición. */
let videosPendientes: string[] = []

/** Reúne las versiones de un mismo fondo según la regla de nombres. */
function agrupar(rutas: string[]): Grupo[] {
  const porClave = new Map<string, Grupo>()
  for (const ruta of rutas) {
    const { base, nombre, resolucion } = analizarNombre(basename(ruta))
    const animado = extname(ruta).toLowerCase() === '.mp4'
    // Sin resolución en el nombre, cada archivo es un fondo distinto.
    const clave = resolucion ? `${animado}|${base}` : ruta
    const grupo = porClave.get(clave) ?? { base, nombre, animado, elegidos: [] }
    grupo.elegidos.push({ ruta, version: resolucion ?? 'unica' })
    porClave.set(clave, grupo)
  }
  return [...porClave.values()]
}

export async function elegirFondos(ventana: BrowserWindow): Promise<SeleccionFondos> {
  const { filePaths } = await dialog.showOpenDialog(ventana, {
    title: 'Agregar fondos (imágenes o videos)',
    properties: ['openFile', 'multiSelections'],
    filters: [{ name: 'Imágenes y videos', extensions: ['jpg', 'jpeg', 'png', 'mp4'] }]
  })
  grupos = agrupar(filePaths)
  videosPendientes = grupos.filter((g) => g.animado).flatMap((g) => g.elegidos.map((e) => e.ruta))
  return {
    total: filePaths.length,
    videos: videosPendientes.map((ruta, ficha) => ({ ficha, archivo: basename(ruta) }))
  }
}

/** Ajusta la imagen para llenar el tamaño pedido, recortando lo que sobre. */
function cubrir(imagen: NativeImage, ancho: number, alto: number): NativeImage {
  const original = imagen.getSize()
  const escala = Math.max(ancho / original.width, alto / original.height)
  const nuevo = {
    width: Math.ceil(original.width * escala),
    height: Math.ceil(original.height * escala)
  }
  return imagen.resize({ ...nuevo, quality: 'best' }).crop({
    x: Math.floor((nuevo.width - ancho) / 2),
    y: Math.floor((nuevo.height - alto) / 2),
    width: ancho,
    height: alto
  })
}

function medirTono(imagen: NativeImage): Fondo['tono'] {
  const pixeles = cubrir(imagen, 32, 18).toBitmap() // orden BGRA
  let suma = 0
  for (let i = 0; i < pixeles.length; i += 4) {
    suma += 0.0722 * pixeles[i] + 0.7152 * pixeles[i + 1] + 0.2126 * pixeles[i + 2]
  }
  const brillo = suma / (pixeles.length / 4) / 255
  return brillo < 0.28 ? 'oscuro' : brillo < 0.52 ? 'medio' : 'claro'
}

/** Advierte si un video puede costarle a un equipo modesto. No lo modifica. */
function avisoDeRendimiento(
  nombre: string,
  validos: { ruta: string; datos: NonNullable<RevisionVideo['datos']> }[]
): string | null {
  const ligeros = validos.filter((v) => v.datos.alto <= 1080)
  if (ligeros.length === 0) {
    return `«${nombre}» solo tiene alta resolución. En un PC modesto puede ir lento; si puedes, agrega una versión -1080p.`
  }
  const pesado = ligeros.every(
    (v) => (statSync(v.ruta).size * 8) / Math.max(v.datos.duracion, 1) / 1e6 > 30
  )
  return pesado ? `«${nombre}» es muy pesado. Comprueba que se vea fluido.` : null
}

async function importarGrupo(
  grupo: Grupo,
  revisiones: Map<string, RevisionVideo['datos']>,
  resultado: ResultadoImportacion
): Promise<void> {
  // Se descartan los archivos que no se pueden mostrar.
  const validos = grupo.elegidos.filter((elegido) => {
    const sirve = grupo.animado
      ? Boolean(revisiones.get(elegido.ruta))
      : !nativeImage.createFromPath(elegido.ruta).isEmpty()
    if (!sirve) resultado.fallidos.push(basename(elegido.ruta))
    return sirve
  })
  if (validos.length === 0) return

  const propios = leerLista<FondoGuardado>(indicePropios())
  // Solo se unen versiones cuyo nombre indica la resolución.
  const existente = validos.every((v) => v.version !== 'unica')
    ? propios.find(
        (f) =>
          f.base === grupo.base &&
          Boolean(f.animado) === grupo.animado &&
          f.archivos &&
          !f.archivos.unica
      )
    : undefined
  const id = existente?.id ?? `${grupo.animado ? 'video-' : ''}propio-${randomUUID()}`
  const archivos = { ...existente?.archivos }
  const carpeta = join(carpetaPropios(), 'archivos')
  mkdirSync(carpeta, { recursive: true })

  const reemplazados: string[] = []
  for (const { ruta, version } of validos) {
    // El nombre cambia en cada copia para que no se muestre una versión antigua.
    const nombre = `${id}-${version}-${randomUUID().slice(0, 8)}${extname(ruta).toLowerCase()}`
    await copyFile(ruta, join(carpeta, nombre))
    if (archivos[version]) reemplazados.push(archivos[version]!)
    archivos[version] = nombre
  }

  // La miniatura es lo único que crea la app: evita abrir archivos grandes en las listas.
  const primero = validos[0]
  const origen = grupo.animado
    ? nativeImage.createFromDataURL(revisiones.get(primero.ruta)!.miniatura)
    : nativeImage.createFromPath(primero.ruta)
  mkdirSync(join(carpetaPropios(), 'mini'), { recursive: true })
  writeFileSync(join(carpetaPropios(), 'mini', `${id}.jpg`), cubrir(origen, 320, 180).toJPEG(85))

  const fondo: FondoGuardado = {
    id,
    color: 'agregados',
    tono: medirTono(origen),
    propio: true,
    animado: grupo.animado,
    nombre: existente?.nombre ?? grupo.nombre,
    base: grupo.base,
    archivos
  }
  guardarLista(
    indicePropios(),
    existente ? propios.map((f) => (f.id === id ? fondo : f)) : [fondo, ...propios]
  )
  cache = null
  for (const viejo of reemplazados) rmSync(join(carpeta, viejo), { force: true })

  if (existente) resultado.actualizados++
  else resultado.agregados++

  if (grupo.animado) {
    // El aviso considera todas las versiones que tiene ahora el fondo.
    const aviso =
      !existente &&
      avisoDeRendimiento(
        fondo.nombre!,
        validos.map((v) => ({ ruta: v.ruta, datos: revisiones.get(v.ruta)! }))
      )
    if (aviso) resultado.avisos.push(aviso)
  }
}

export async function confirmarFondos(revisiones: RevisionVideo[]): Promise<ResultadoImportacion> {
  const porRuta = new Map(revisiones.map((r) => [videosPendientes[r.ficha], r.datos]))
  const resultado: ResultadoImportacion = {
    agregados: 0,
    actualizados: 0,
    fallidos: [],
    avisos: []
  }
  const pendientes = grupos
  grupos = []
  for (const grupo of pendientes) {
    try {
      await importarGrupo(grupo, porRuta, resultado)
    } catch {
      resultado.fallidos.push(...grupo.elegidos.map((e) => basename(e.ruta)))
    }
  }
  videosPendientes = []
  return resultado
}

/**
 * Los fondos agregados se borran. Los incluidos solo se ocultan, porque sus
 * archivos forman parte de la instalación y así se pueden restaurar.
 */
export function eliminarFondo(id: string): Resultado {
  try {
    const propios = leerLista<FondoGuardado>(indicePropios())
    const fondo = propios.find((f) => f.id === id)
    if (!fondo) {
      if (!indice().has(id)) return { ok: false, error: 'Ese fondo ya no existe.' }
      mkdirSync(carpetaPropios(), { recursive: true })
      guardarLista(indiceOcultos(), [...idsOcultos(), id])
      cache = null
      return { ok: true }
    }
    guardarLista(
      indicePropios(),
      propios.filter((f) => f.id !== id)
    )
    cache = null

    // Se borran las copias de la app; los archivos originales no se tocan.
    const copias = [
      join('mini', `${id}.jpg`),
      ...Object.values(fondo.archivos ?? {}).map((nombre) => join('archivos', nombre)),
      // Copias de los fondos agregados con una versión anterior de la app.
      ...(fondo.archivos
        ? []
        : ['720', '1080', '2160'].map((v) => join(v, `${id}.jpg`)).concat(
            ['.jpg', '.jpeg', '.png'].map((e) => join('originales', `${id}${e}`))
          ))
    ]
    for (const copia of copias) {
      try {
        rmSync(join(carpetaPropios(), copia), { force: true })
      } catch {
        // Un archivo ocupado no impide quitar el fondo de la app.
      }
    }
    return { ok: true }
  } catch {
    return { ok: false, error: 'No se pudo eliminar el fondo.' }
  }
}

/* ---------- Entrega de imágenes y videos a las ventanas ---------- */

/** Debe llamarse antes de que la aplicación esté lista. */
export const declararProtocoloMedios = (): void =>
  protocol.registerSchemesAsPrivileged([
    // «stream» permite reproducir video; «corsEnabled», sacarle una miniatura.
    {
      scheme: 'medios',
      privileges: { standard: true, secure: true, stream: true, corsEnabled: true }
    }
  ])

const noEncontrado = (): Response => new Response(null, { status: 404 })

const tipos: Record<string, string> = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp'
}

async function imagen(ruta: string): Promise<Response> {
  return new Response(new Uint8Array(await readFile(ruta)), {
    headers: { 'content-type': tipos[extname(ruta).toLowerCase()] }
  })
}

function archivoPropio(fondo: FondoGuardado, pedida: string): string {
  const version = elegirArchivo(Object.keys(fondo.archivos!) as ClaveArchivo[], pedida)
  return join(carpetaPropios(), 'archivos', fondo.archivos![version]!)
}

function entregarImagen(fondo: FondoGuardado, version: string): Promise<Response> {
  if (fondo.propio) {
    // Fondos agregados con una versión anterior de la app.
    if (!fondo.archivos) {
      const anterior = version === '1440' ? '2160' : version
      return imagen(join(carpetaPropios(), anterior, `${fondo.id}.jpg`))
    }
    return imagen(
      version === 'mini'
        ? join(carpetaPropios(), 'mini', `${fondo.id}.jpg`)
        : archivoPropio(fondo, version)
    )
  }
  // Los videos incluidos solo tienen imagen en miniatura. Las imágenes
  // incluidas no tienen versión de 1440: se usa la de 2160.
  const incluida = version === '1440' ? '2160' : version
  return imagen(join(carpetaIncluidos(), 'optimizados', incluida, `${fondo.id}.webp`))
}

/**
 * Atiende medios://fondo/<version>/<id>, medios://video/<version>/<id>,
 * medios://logo/<actual|video|previa> y medios://pendiente/<ficha>.
 */
export const atenderProtocoloMedios = (): void =>
  protocol.handle('medios', async (peticion) => {
    try {
      const url = new URL(peticion.url)
      const rango = peticion.headers.get('range')
      if (url.host === 'logo') {
        if (url.pathname === '/video' || url.pathname === '/previa') {
          return await servirVideo(
            rutaDelVideoDelLogo(url.pathname === '/previa'),
            rango,
            tipoDelVideoDelLogo()
          )
        }
        return await imagen(rutaDelLogo())
      }
      if (url.host === 'archivo') {
        const elegido = archivoElegido(url.pathname.slice(1))
        if (!elegido) return noEncontrado()
        if (elegido.esVideo) return await servirVideo(elegido.ruta, rango, elegido.contenido)
        return new Response(new Uint8Array(await readFile(elegido.ruta)), {
          headers: { 'content-type': elegido.contenido }
        })
      }
      if (url.host === 'pendiente') {
        // Solo los videos que la persona acaba de elegir.
        const ruta = videosPendientes[Number(url.pathname.slice(1))]
        return ruta ? await servirVideo(ruta, rango) : noEncontrado()
      }

      // Solo se entregan versiones conocidas de fondos registrados.
      const [version, id] = url.pathname.split('/').filter(Boolean)
      const fondo = indice().get(id)
      if (!fondo) return noEncontrado()

      if (url.host === 'video') {
        if (!fondo.animado || !versionesDeVideo.includes(version)) return noEncontrado()
        return await servirVideo(
          fondo.propio
            ? archivoPropio(fondo, version)
            : join(carpetaIncluidos(), 'optimizados', 'video', version, `${id}.mp4`),
          rango
        )
      }

      const esMiniatura = version === 'mini'
      if (!versionesDeImagen.includes(version) || (fondo.animado && !esMiniatura)) {
        return noEncontrado()
      }
      return await entregarImagen(fondo, version)
    } catch {
      return noEncontrado()
    }
  })
