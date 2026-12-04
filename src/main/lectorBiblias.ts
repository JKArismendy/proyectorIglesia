// Comprueba que un archivo se puede importar como Biblia y extrae sus datos
// básicos. No depende de Electron, para poder probarlo por separado.
import { closeSync, openSync, readFileSync, readSync } from 'node:fs'
import { basename, extname } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { leerEscritura } from './lectorEscrituras'

export interface InfoBiblia {
  nombre: string
  version: string
  idioma: string
  formato: 'json' | 'sqlite' | 'sql' | 'pdf' | 'escritura'
}

/** Nombres admitidos para cada dato de un versículo. */
const campos = [
  ['book', 'book_number', 'book_id', 'bookid', 'b', 'libro'],
  ['chapter', 'chapter_number', 'c', 'capitulo'],
  ['verse', 'verse_number', 'v', 'versiculo'],
  ['text', 'verse_text', 'scripture', 't', 'texto', 'content']
]

const tieneVersiculos = (columnas: string[]): boolean => {
  const presentes = new Set(columnas.map((c) => c.toLowerCase()))
  return campos.every((opciones) => opciones.some((opcion) => presentes.has(opcion)))
}

const idiomas: Record<string, string> = {
  es: 'Español',
  spa: 'Español',
  eng: 'Inglés',
  por: 'Portugués',
  spanish: 'Español',
  en: 'Inglés',
  english: 'Inglés',
  pt: 'Portugués',
  portuguese: 'Portugués'
}

const texto = (valor: unknown): string => (typeof valor === 'string' ? valor.trim() : '')
const idiomaLegible = (valor: unknown): string => idiomas[texto(valor).toLowerCase()] ?? texto(valor)

const sinFormato = (mensaje: string): Error => new Error(mensaje)
const SIN_VERSICULOS = 'No encontré versículos con libro, capítulo, número y texto.'

type Datos = Omit<InfoBiblia, 'formato'>

function leerJson(ruta: string): Partial<Datos> {
  let datos: any
  try {
    datos = JSON.parse(readFileSync(ruta, 'utf8').replace(/^﻿/, ''))
  } catch {
    throw sinFormato('El archivo no es un JSON válido.')
  }
  const versiculos = Array.isArray(datos) ? datos : (datos?.verses ?? datos?.versiculos)
  const validos =
    Array.isArray(versiculos) &&
    versiculos.length > 0 &&
    versiculos.every((v) => v && typeof v === 'object' && tieneVersiculos(Object.keys(v)))
  if (!validos) throw sinFormato(SIN_VERSICULOS)

  const meta = datos.metadata ?? {}
  return {
    nombre: texto(meta.name),
    version: texto(meta.shortname),
    idioma: idiomaLegible(meta.lang ?? meta.lang_short)
  }
}

function leerSqlite(ruta: string): Partial<Datos> {
  const citar = (nombre: string): string => `"${nombre.replaceAll('"', '""')}"`
  let base: DatabaseSync | undefined
  try {
    base = new DatabaseSync(ruta, { readOnly: true })
    const tablas = base
      .prepare("SELECT name FROM sqlite_master WHERE type IN ('table', 'view')")
      .all()
      .map((fila) => String(fila.name))
    const columnas = (tabla: string): string[] =>
      base!
        .prepare(`PRAGMA table_info(${citar(tabla)})`)
        .all()
        .map((fila) => String(fila.name))

    const conVersiculos = tablas.some(
      (tabla) =>
        tieneVersiculos(columnas(tabla)) &&
        base!.prepare(`SELECT 1 FROM ${citar(tabla)} LIMIT 1`).get() !== undefined
    )
    if (!conVersiculos) throw sinFormato(SIN_VERSICULOS)

    // Algunas Biblias traen una tabla «info» con pares nombre-valor.
    const info = tablas.find((t) => t.toLowerCase() === 'info')
    if (!info || !['name', 'value'].every((c) => columnas(info).includes(c))) return {}
    const pares = new Map(
      base
        .prepare(`SELECT name, value FROM ${citar(info)}`)
        .all()
        .map((fila) => [String(fila.name), fila.value])
    )
    return {
      nombre: texto(pares.get('description')),
      idioma: idiomaLegible(pares.get('language'))
    }
  } catch (error) {
    if (error instanceof Error && error.message === SIN_VERSICULOS) throw error
    throw sinFormato('No se pudo leer como base de datos SQLite.')
  } finally {
    base?.close()
  }
}

const nombreTabla = String.raw`(?:[\x60"]?\w+[\x60"]?\.)?[\x60"]?(\w+)[\x60"]?`
const limpiarColumna = (columna: string): string =>
  columna.trim().split(/\s+/)[0].replace(/[`"]/g, '')

function columnasCreadas(contenido: string): Map<string, string[]> {
  const definidas = new Map<string, string[]>()
  const crear = new RegExp(
    String.raw`CREATE TABLE(?:\s+IF NOT EXISTS)?\s+${nombreTabla}\s*\(([\s\S]*?)\)[^();]*;`,
    'gi'
  )
  for (const [, tabla, cuerpo] of contenido.matchAll(crear)) {
    definidas.set(tabla.toLowerCase(), cuerpo.split(/,(?![^(]*\))/).map(limpiarColumna))
  }
  return definidas
}

/** Instrucciones INSERT cuyas columnas corresponden a versículos. */
function* inserciones(contenido: string, definidas: Map<string, string[]>) {
  const insertar = new RegExp(
    String.raw`INSERT(?:\s+IGNORE)?\s+INTO\s+${nombreTabla}\s*(?:\(([^)]*)\))?\s*VALUES`,
    'gi'
  )
  for (const coincidencia of contenido.matchAll(insertar)) {
    const [instruccion, tabla, lista] = coincidencia
    const columnas = lista
      ? lista.split(',').map(limpiarColumna)
      : definidas.get(tabla.toLowerCase())
    if (columnas && tieneVersiculos(columnas)) {
      yield { tabla: tabla.toLowerCase(), columnas, fin: coincidencia.index + instruccion.length }
    }
  }
}

/** Revisa una exportación de MySQL como texto. Nunca ejecuta sus instrucciones. */
function leerSql(ruta: string): Partial<Datos> {
  const contenido = readFileSync(ruta, 'utf8')
  if (!inserciones(contenido, columnasCreadas(contenido)).next().done) return {}
  throw sinFormato(SIN_VERSICULOS)
}

function leerPdf(ruta: string): Partial<Datos> {
  const cabecera = Buffer.alloc(5)
  const archivo = openSync(ruta, 'r')
  try {
    readSync(archivo, cabecera, 0, 5, 0)
  } finally {
    closeSync(archivo)
  }
  if (cabecera.toString('latin1') !== '%PDF-') throw sinFormato('El archivo no es un PDF válido.')
  return {}
}

/** USX, USFM o un ZIP que los contenga. */
function leerUsxOUsfm(ruta: string): Partial<Datos> {
  const { filas, nombre, version, idioma } = leerEscritura(ruta)
  if (filas.length === 0) throw sinFormato(SIN_VERSICULOS)
  return { nombre, version, idioma: idiomaLegible(idioma) }
}

const lectores = {
  '.zip': { formato: 'escritura', leer: leerUsxOUsfm },
  '.usx': { formato: 'escritura', leer: leerUsxOUsfm },
  '.usfm': { formato: 'escritura', leer: leerUsxOUsfm },
  '.sfm': { formato: 'escritura', leer: leerUsxOUsfm },
  '.json': { formato: 'json', leer: leerJson },
  '.sqlite': { formato: 'sqlite', leer: leerSqlite },
  '.sqlite3': { formato: 'sqlite', leer: leerSqlite },
  '.db': { formato: 'sqlite', leer: leerSqlite },
  '.sql': { formato: 'sql', leer: leerSql },
  '.pdf': { formato: 'pdf', leer: leerPdf }
} as const

export const extensionesDeBiblia = Object.keys(lectores).map((e) => e.slice(1))

export interface VersiculoLeido {
  libro: number
  libroNombre: string
  capitulo: number
  versiculo: number
  texto: string
}

const librosEstandar = (
  'Génesis,Éxodo,Levítico,Números,Deuteronomio,Josué,Jueces,Rut,1 Samuel,2 Samuel,1 Reyes,' +
  '2 Reyes,1 Crónicas,2 Crónicas,Esdras,Nehemías,Ester,Job,Salmos,Proverbios,Eclesiastés,' +
  'Cantares,Isaías,Jeremías,Lamentaciones,Ezequiel,Daniel,Oseas,Joel,Amós,Abdías,Jonás,' +
  'Miqueas,Nahúm,Habacuc,Sofonías,Hageo,Zacarías,Malaquías,Mateo,Marcos,Lucas,Juan,Hechos,' +
  'Romanos,1 Corintios,2 Corintios,Gálatas,Efesios,Filipenses,Colosenses,1 Tesalonicenses,' +
  '2 Tesalonicenses,1 Timoteo,2 Timoteo,Tito,Filemón,Hebreos,Santiago,1 Pedro,2 Pedro,' +
  '1 Juan,2 Juan,3 Juan,Judas,Apocalipsis'
).split(',')

/** Quita marcas de formato. Las notas y números de referencia se descartan. */
const limpiarTexto = (valor: unknown): string =>
  String(valor ?? '')
    .replace(/<(S|f|n|h|m)\b[^>]*>[\s\S]*?<\/\1>/g, '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/¶/g, '')
    .replace(/\s+/g, ' ')
    .replace(/ ([,.;:!?])/g, '$1')
    .trim()

type Fila = Record<string, unknown>

/** Convierte filas con distintos nombres de columna en versículos ordenados. */
function normalizar(filas: Fila[], nombres = new Map<number, string>()): VersiculoLeido[] {
  const columnas = Object.keys(filas[0] ?? {})
  const [colLibro, colCapitulo, colVersiculo, colTexto] = campos.map(
    (opciones) => columnas.find((c) => opciones.includes(c.toLowerCase()))!
  )
  const colNombre = columnas.find((c) => c.toLowerCase() === 'book_name')
  const porNombre = new Map<string, number>()
  const unicos = new Map<string, VersiculoLeido>()

  for (const fila of filas) {
    let libro = Number(fila[colLibro])
    let libroNombre = colNombre ? texto(fila[colNombre]) : ''
    if (!Number.isFinite(libro)) {
      // El libro viene como texto: se numera según el orden en que aparece.
      libroNombre ||= texto(fila[colLibro])
      if (!porNombre.has(libroNombre)) porNombre.set(libroNombre, porNombre.size + 1)
      libro = porNombre.get(libroNombre)!
    }
    const capitulo = Number(fila[colCapitulo])
    const versiculo = Number(fila[colVersiculo])
    if (!Number.isInteger(capitulo) || !Number.isInteger(versiculo)) continue

    const clave = `${libro}:${capitulo}:${versiculo}`
    if (unicos.has(clave)) continue
    unicos.set(clave, {
      libro,
      libroNombre: libroNombre || nombres.get(libro) || librosEstandar[libro - 1] || `Libro ${libro}`,
      capitulo,
      versiculo,
      texto: limpiarTexto(fila[colTexto])
    })
  }

  return [...unicos.values()].sort(
    (a, b) => a.libro - b.libro || a.capitulo - b.capitulo || a.versiculo - b.versiculo
  )
}

function filasDeSqlite(ruta: string): VersiculoLeido[] {
  const citar = (nombre: string): string => `"${nombre.replaceAll('"', '""')}"`
  const base = new DatabaseSync(ruta, { readOnly: true })
  try {
    const tablas = base
      .prepare("SELECT name FROM sqlite_master WHERE type IN ('table', 'view')")
      .all()
      .map((fila) => {
        const nombre = String(fila.name)
        const columnas = base
          .prepare(`PRAGMA table_info(${citar(nombre)})`)
          .all()
          .map((c) => String(c.name))
        return { nombre, columnas }
      })

    // Si hay varias tablas con versículos, se usa la que tenga más.
    const candidatas = tablas
      .filter((t) => tieneVersiculos(t.columnas))
      .map((t) => base.prepare(`SELECT * FROM ${citar(t.nombre)}`).all() as Fila[])
      .sort((a, b) => b.length - a.length)

    const nombres = new Map<number, string>()
    const libros = tablas.find((t) => /^books?$/i.test(t.nombre))
    if (libros) {
      const numero = ['book_number', 'id', 'b', 'book'].find((c) => libros.columnas.includes(c))
      const nombre = ['long_name', 'name', 'n'].find((c) => libros.columnas.includes(c))
      if (numero && nombre) {
        for (const fila of base.prepare(`SELECT * FROM ${citar(libros.nombre)}`).all()) {
          nombres.set(Number(fila[numero]), String(fila[nombre]))
        }
      }
    }
    return normalizar(candidatas[0] ?? [], nombres)
  } finally {
    base.close()
  }
}

/** Lee las filas «(…),(…)» que siguen a VALUES en una exportación de MySQL. */
function leerTuplas(contenido: string, desde: number): (string | null)[][] {
  const escapes: Record<string, string> = { n: '\n', r: '\r', t: '\t', '0': '' }
  const tuplas: (string | null)[][] = []
  let i = desde
  const saltarEspacios = (): void => {
    while (/\s/.test(contenido[i] ?? '')) i++
  }

  for (;;) {
    saltarEspacios()
    if (contenido[i] !== '(') return tuplas
    i++
    const tupla: (string | null)[] = []
    for (;;) {
      saltarEspacios()
      const comilla = contenido[i]
      if (comilla === "'" || comilla === '"') {
        let valor = ''
        for (i++; i < contenido.length; i++) {
          if (contenido[i] === '\\') {
            const siguiente = contenido[++i]
            valor += escapes[siguiente] ?? siguiente
          } else if (contenido[i] === comilla) {
            if (contenido[i + 1] !== comilla) break
            valor += comilla
            i++
          } else valor += contenido[i]
        }
        i++
        tupla.push(valor)
      } else {
        const inicio = i
        while (i < contenido.length && contenido[i] !== ',' && contenido[i] !== ')') i++
        const valor = contenido.slice(inicio, i).trim()
        tupla.push(valor.toUpperCase() === 'NULL' ? null : valor)
      }
      saltarEspacios()
      if (contenido[i] === ',') i++
      else if (contenido[i] === ')') break
      else return tuplas // Archivo incompleto o con una forma no admitida.
    }
    i++
    tuplas.push(tupla)
    saltarEspacios()
    if (contenido[i] !== ',') return tuplas
    i++
  }
}

function filasDeSql(ruta: string): VersiculoLeido[] {
  const contenido = readFileSync(ruta, 'utf8')
  const definidas = columnasCreadas(contenido)
  const porTabla = new Map<string, Fila[]>()
  for (const insercion of inserciones(contenido, definidas)) {
    const filas = porTabla.get(insercion.tabla) ?? []
    for (const tupla of leerTuplas(contenido, insercion.fin)) {
      filas.push(Object.fromEntries(insercion.columnas.map((c, n) => [c, tupla[n]])))
    }
    porTabla.set(insercion.tabla, filas)
  }
  const mayor = [...porTabla.values()].sort((a, b) => b.length - a.length)[0]
  return normalizar(mayor ?? [])
}

/** Todos los versículos de una Biblia. Un PDF no permite extraerlos. */
export function leerVersiculos(ruta: string): VersiculoLeido[] {
  const extension = extname(ruta).toLowerCase() as keyof typeof lectores
  const formato = lectores[extension]?.formato
  let versiculos: VersiculoLeido[] = []

  if (formato === 'json') {
    const datos = JSON.parse(readFileSync(ruta, 'utf8').replace(/^﻿/, ''))
    versiculos = normalizar(Array.isArray(datos) ? datos : (datos.verses ?? datos.versiculos))
  } else if (formato === 'sqlite') versiculos = filasDeSqlite(ruta)
  else if (formato === 'sql') versiculos = filasDeSql(ruta)
  else if (formato === 'escritura') versiculos = normalizar(leerEscritura(ruta).filas)

  if (versiculos.length === 0) throw sinFormato(SIN_VERSICULOS)
  return versiculos
}

export function analizarBiblia(ruta: string): InfoBiblia {
  const extension = extname(ruta).toLowerCase() as keyof typeof lectores
  const lector = lectores[extension]
  if (!lector) throw sinFormato('Ese formato no se admite.')

  const datos = lector.leer(ruta)
  return {
    nombre: datos.nombre || basename(ruta, extname(ruta)),
    version: datos.version ?? '',
    idioma: datos.idioma ?? '',
    formato: lector.formato
  }
}
