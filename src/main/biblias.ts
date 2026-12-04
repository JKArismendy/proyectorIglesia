import { app, dialog, type BrowserWindow } from 'electron'
import { randomUUID } from 'node:crypto'
import { copyFileSync, mkdirSync, readdirSync, rmSync } from 'node:fs'
import { extname, join } from 'node:path'
import type {
  Biblia,
  DatosBiblia,
  LibroBiblia,
  Resultado,
  SeleccionBiblia,
  Versiculo
} from '../shared/tipos'
import {
  analizarBiblia,
  extensionesDeBiblia,
  leerVersiculos,
  type VersiculoLeido
} from './lectorBiblias'
import { guardarLista, leerLista } from './listas'

const carpetaIncluidas = (): string => join(app.getAppPath(), 'resources', 'biblias')
const carpetaPropias = (): string => join(app.getPath('userData'), 'biblias')
const indicePropias = (): string => join(carpetaPropias(), 'biblias.json')

type BibliaGuardada = Biblia & { archivo: string }

/** Archivo elegido que espera a que se confirmen sus datos. */
let pendiente: string | null = null
let incluidas: Biblia[] | null = null

/** Cada carpeta se llama «código-Idioma», por ejemplo «ES-Español». */
function leerIncluidas(): Biblia[] {
  const lista: Biblia[] = []
  try {
    for (const carpeta of readdirSync(carpetaIncluidas(), { withFileTypes: true })) {
      if (!carpeta.isDirectory()) continue
      const idioma = carpeta.name.split('-').slice(1).join('-') || carpeta.name
      for (const archivo of readdirSync(join(carpetaIncluidas(), carpeta.name))) {
        try {
          const info = analizarBiblia(join(carpetaIncluidas(), carpeta.name, archivo))
          lista.push({
            id: `incluida:${carpeta.name}/${archivo}`,
            nombre: info.nombre,
            version: info.version,
            idioma,
            consultable: info.formato !== 'pdf',
            propia: false
          })
        } catch {
          // Un archivo que no sea una Biblia no impide mostrar las demás.
        }
      }
    }
  } catch {
    // La app puede funcionar sin Biblias incluidas.
  }
  return lista
}

export function obtenerBiblias(): Biblia[] {
  incluidas ??= leerIncluidas()
  const propias = leerLista<BibliaGuardada>(indicePropias()).map(
    ({ id, nombre, version, idioma, archivo }) => ({
      id,
      nombre,
      version,
      idioma,
      consultable: !archivo.endsWith('.pdf'),
      propia: true
    })
  )
  return [...incluidas, ...propias].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'))
}

/** Solo se abren archivos de Biblias registradas. */
function rutaDeBiblia(id: string): string {
  if (!obtenerBiblias().some((b) => b.id === id)) throw new Error('Esa Biblia ya no existe.')
  if (id.startsWith('incluida:')) return join(carpetaIncluidas(), id.slice('incluida:'.length))
  const guardada = leerLista<BibliaGuardada>(indicePropias()).find((b) => b.id === id)!
  return join(carpetaPropias(), guardada.archivo)
}

/** Para ahorrar memoria, solo se mantiene cargada la última Biblia usada. */
let cargada: { id: string; versiculos: VersiculoLeido[] } | null = null

function versiculosDe(id: string): VersiculoLeido[] {
  if (cargada?.id !== id) cargada = { id, versiculos: leerVersiculos(rutaDeBiblia(id)) }
  return cargada.versiculos
}

export function obtenerLibros(id: string): LibroBiblia[] {
  const libros = new Map<number, { nombre: string; capitulos: Set<number> }>()
  for (const v of versiculosDe(id)) {
    let libro = libros.get(v.libro)
    if (!libro) libros.set(v.libro, (libro = { nombre: v.libroNombre, capitulos: new Set() }))
    libro.capitulos.add(v.capitulo)
  }
  return [...libros].map(([numero, { nombre, capitulos }]) => ({
    numero,
    nombre,
    capitulos: [...capitulos]
  }))
}

export const obtenerCapitulo = (id: string, libro: number, capitulo: number): Versiculo[] =>
  versiculosDe(id)
    .filter((v) => v.libro === libro && v.capitulo === capitulo)
    .map((v) => ({ numero: v.versiculo, texto: v.texto }))

export async function elegirBiblia(ventana: BrowserWindow): Promise<SeleccionBiblia> {
  pendiente = null
  const { filePaths } = await dialog.showOpenDialog(ventana, {
    title: 'Agregar Biblia',
    properties: ['openFile'],
    filters: [{ name: 'Biblias', extensions: extensionesDeBiblia }]
  })
  const ruta = filePaths[0]
  if (!ruta) return { estado: 'cancelada' }

  try {
    const { nombre, version, idioma, formato } = analizarBiblia(ruta)
    pendiente = ruta
    return {
      estado: 'lista',
      propuesta: { nombre, version, idioma },
      aviso:
        formato === 'pdf'
          ? 'Un PDF se puede guardar, pero todavía no permite buscar ni proyectar versículos.'
          : ''
    }
  } catch (error) {
    return { estado: 'error', error: (error as Error).message }
  }
}

export function eliminarBiblia(id: string): Resultado {
  try {
    const guardadas = leerLista<BibliaGuardada>(indicePropias())
    const biblia = guardadas.find((b) => b.id === id)
    if (!biblia) return { ok: false, error: 'Solo se pueden eliminar las Biblias agregadas.' }
    guardarLista(
      indicePropias(),
      guardadas.filter((b) => b.id !== id)
    )
    if (cargada?.id === id) cargada = null
    rmSync(join(carpetaPropias(), biblia.archivo), { force: true })
    return { ok: true }
  } catch {
    return { ok: false, error: 'No se pudo eliminar la Biblia.' }
  }
}

export function guardarBiblia(datos: DatosBiblia): Resultado {
  if (!pendiente) return { ok: false, error: 'Vuelve a elegir el archivo.' }
  const limpios = {
    nombre: String(datos.nombre ?? '').trim(),
    version: String(datos.version ?? '').trim(),
    idioma: String(datos.idioma ?? '').trim()
  }
  if (!limpios.nombre || !limpios.version || !limpios.idioma) {
    return { ok: false, error: 'Completa el nombre, la versión y el idioma.' }
  }

  try {
    const guardadas = leerLista<BibliaGuardada>(indicePropias())
    const id = randomUUID()
    const archivo = `${id}${extname(pendiente).toLowerCase()}`
    mkdirSync(carpetaPropias(), { recursive: true })
    copyFileSync(pendiente, join(carpetaPropias(), archivo))
    guardarLista(indicePropias(), [...guardadas, { id, ...limpios, archivo }])
    pendiente = null
    return { ok: true }
  } catch {
    return { ok: false, error: 'No se pudo agregar la Biblia.' }
  }
}
