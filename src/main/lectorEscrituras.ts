// Lee Biblias en USX y USFM (Paratext), sueltas o dentro del ZIP en que se
// descargan. No depende de Electron.
import { readFileSync } from 'node:fs'
import { extname } from 'node:path'
import { inflateRawSync } from 'node:zlib'

export type FilaDeEscritura = {
  book: number
  book_name: string
  chapter: number
  verse: number
  text: string
}

export interface Escritura {
  filas: FilaDeEscritura[]
  nombre: string
  version: string
  idioma: string
}

/** Códigos de los 66 libros, en orden. */
const codigos = (
  'GEN EXO LEV NUM DEU JOS JDG RUT 1SA 2SA 1KI 2KI 1CH 2CH EZR NEH EST JOB PSA PRO ECC SNG ' +
  'ISA JER LAM EZK DAN HOS JOL AMO OBA JON MIC NAM HAB ZEP HAG ZEC MAL MAT MRK LUK JHN ACT ' +
  'ROM 1CO 2CO GAL EPH PHP COL 1TH 2TH 1TI 2TI TIT PHM HEB JAS 1PE 2PE 1JN 2JN 3JN JUD REV'
).split(' ')

/** Los libros fuera de la lista (por ejemplo, deuterocanónicos) van al final. */
const numeroDeLibro = (codigo: string, otros: string[]): number => {
  const posicion = codigos.indexOf(codigo)
  if (posicion >= 0) return posicion + 1
  if (!otros.includes(codigo)) otros.push(codigo)
  return codigos.length + 1 + otros.indexOf(codigo)
}

/** Párrafos que no son parte de un versículo: encabezados, títulos e introducciones. */
const esTitulo = (estilo: string): boolean =>
  /^(id|ide|h\d?|toca?\d?|rem|sts|usfm|mte?\d?|imt\w*|i[a-z]*\d?|ms\d?|mr|s\d?|sr|r|d|sp|cl|cd|cp|qa|periph|restore)$/.test(
    estilo
  )

const entidades: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" }

const sinEntidades = (texto: string): string =>
  texto.replace(/&(#x?[0-9a-f]+|\w+);/gi, (original, clave: string) => {
    if (clave[0] !== '#') return entidades[clave] ?? original
    const hexadecimal = clave[1].toLowerCase() === 'x'
    const numero = parseInt(clave.slice(hexadecimal ? 2 : 1), hexadecimal ? 16 : 10)
    return numero <= 0x10ffff ? String.fromCodePoint(numero) : original
  })

const atributo = (etiqueta: string, nombre: string): string =>
  sinEntidades(etiqueta.match(new RegExp(`\\s${nombre}\\s*=\\s*(["'])(.*?)\\1`))?.[2] ?? '')

/** Va juntando el texto de cada versículo de un libro. */
function recolector(filas: FilaDeEscritura[]) {
  const delLibro: FilaDeEscritura[] = []
  let capitulo = 0
  let actual: FilaDeEscritura | null = null
  return {
    capitulo(numero: string): void {
      capitulo = parseInt(numero, 10) || 0
      actual = null
    },
    /** Un número como «1-2» o «1a» se registra con su primer número. */
    versiculo(numero: string): void {
      const verse = parseInt(numero, 10)
      actual = capitulo && verse ? { book: 0, book_name: '', chapter: capitulo, verse, text: '' } : null
      if (actual) delLibro.push(actual)
    },
    fin(): void {
      actual = null
    },
    texto(fragmento: string): void {
      if (actual) actual.text += fragmento
    },
    cerrar(book: number, nombre: string): void {
      for (const fila of delLibro) {
        if (fila.text.trim()) filas.push({ ...fila, book, book_name: nombre })
      }
    }
  }
}

function leerUsx(contenido: string, filas: FilaDeEscritura[], otros: string[]): void {
  const libro = recolector(filas)
  const nombres: Record<string, string> = {}
  let codigo = ''
  let estilo = ''
  // Por cada elemento abierto, si su contenido se descarta.
  const abiertos: boolean[] = []
  const descartando = (): boolean => abiertos.includes(true)

  for (const [parte] of contenido.matchAll(/<!--[\s\S]*?-->|<[^>]*>|[^<]+/g)) {
    if (parte[0] !== '<') {
      if (descartando()) continue
      if (/^(h|toc2)$/.test(estilo)) nombres[estilo] = (nombres[estilo] ?? '') + sinEntidades(parte)
      else if (!esTitulo(estilo)) libro.texto(sinEntidades(parte))
      continue
    }
    if (parte[1] === '!' || parte[1] === '?') continue
    const elemento = parte.match(/^<\/?\s*([\w:-]+)/)?.[1] ?? ''
    if (parte[1] === '/') {
      abiertos.pop()
      if (elemento === 'para') {
        estilo = ''
        libro.texto(' ')
      } else if (elemento === 'cell') libro.texto(' ')
      continue
    }

    const vacio = parte.endsWith('/>')
    const suEstilo = atributo(parte, 'style')
    if (elemento === 'book') codigo = atributo(parte, 'code').toUpperCase()
    else if (elemento === 'chapter') {
      if (atributo(parte, 'number')) libro.capitulo(atributo(parte, 'number'))
      else libro.fin()
    } else if (elemento === 'verse') {
      if (atributo(parte, 'number')) libro.versiculo(atributo(parte, 'number'))
      else libro.fin()
    } else if (elemento === 'optbreak') libro.texto(' ')
    else if (elemento === 'para' && !vacio) estilo = suEstilo

    if (!vacio) {
      abiertos.push(
        ['book', 'note', 'figure', 'sidebar'].includes(elemento) ||
          (elemento === 'char' && /^(va|vp|rq|fig)$/.test(suEstilo))
      )
    }
  }

  if (codigo) libro.cerrar(numeroDeLibro(codigo, otros), (nombres.h || nombres.toc2 || '').trim())
}

function leerUsfm(contenido: string, filas: FilaDeEscritura[], otros: string[]): void {
  const codigo = contenido.match(/\\id\s+([A-Za-z0-9]{3})/)?.[1].toUpperCase()
  if (!codigo) return
  const nombre =
    contenido.match(/^\s*\\h1?[ \t]+(.+)$/m)?.[1] ??
    contenido.match(/^\s*\\toc2[ \t]+(.+)$/m)?.[1] ??
    ''

  const cuerpo = contenido
    // Notas, referencias cruzadas, figuras y números alternativos.
    .replace(/\\(f|fe|x|ef|ex|fig|va|vp|rq)\s[\s\S]*?\\\1\*/g, '')
    .replace(/\\esb\b[\s\S]*?\\esbe\b/g, '')
    // Marcas sin texto, como las de alineación o citas.
    .replace(/\\[a-z0-9]+-[se]\b[^\\]*\\\*/g, '')
    .split(/\r?\n/)
    .filter((linea) => !esTitulo(linea.match(/^\s*\\([a-z]+\d?)/)?.[1] ?? ''))
    .join(' ')
    // Datos añadidos a una palabra: «\w amor|lemma="..."\w*».
    .replace(/\|[^\\|]*(?=\\\+?[a-z0-9]+\*)/g, '')

  const libro = recolector(filas)
  const partes = cuerpo.split(/\\([cv])\s+(\d+\S*)\s?/)
  for (let i = 1; i < partes.length; i += 3) {
    if (partes[i] === 'c') libro.capitulo(partes[i + 1])
    else libro.versiculo(partes[i + 1])
    libro.texto(
      partes[i + 2]
        .replace(/\\\+?[a-z]+\d*(\*|[ \t]?)/g, '')
        .replace(/~/g, ' ')
        .replace(/\/\//g, ' ')
    )
  }
  libro.cerrar(numeroDeLibro(codigo, otros), nombre.trim())
}

const ZIP_DANADO = 'El ZIP está dañado o usa un formato no admitido.'
const LIMITE_POR_ARCHIVO = 64 * 1024 * 1024

/** Archivos de un ZIP. Se leen en memoria: no se escribe nada en el disco. */
function archivosDelZip(zip: Buffer): { nombre: string; leer: () => string }[] {
  // El índice está al final del archivo, antes de un comentario opcional.
  const fin = zip.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]))
  if (fin < 0) throw new Error(ZIP_DANADO)
  const cantidad = zip.readUInt16LE(fin + 10)
  let posicion = zip.readUInt32LE(fin + 16)
  const lista: { nombre: string; leer: () => string }[] = []

  for (let n = 0; n < cantidad; n++) {
    if (zip.readUInt32LE(posicion) !== 0x02014b50) throw new Error(ZIP_DANADO)
    const metodo = zip.readUInt16LE(posicion + 10)
    const comprimido = zip.readUInt32LE(posicion + 20)
    const largoNombre = zip.readUInt16LE(posicion + 28)
    const local = zip.readUInt32LE(posicion + 42)
    const nombre = zip.toString('utf8', posicion + 46, posicion + 46 + largoNombre)
    posicion += 46 + largoNombre + zip.readUInt16LE(posicion + 30) + zip.readUInt16LE(posicion + 32)

    lista.push({
      nombre,
      leer: () => {
        const inicio = local + 30 + zip.readUInt16LE(local + 26) + zip.readUInt16LE(local + 28)
        const datos = zip.subarray(inicio, inicio + comprimido)
        if (metodo === 0) return datos.toString('utf8')
        if (metodo !== 8) throw new Error(ZIP_DANADO)
        return inflateRawSync(datos, { maxOutputLength: LIMITE_POR_ARCHIVO }).toString('utf8')
      }
    })
  }
  return lista
}

/** Datos de la Biblia que trae el archivo metadata.xml de algunas descargas. */
function leerMetadatos(xml: string): Omit<Escritura, 'filas'> {
  const bloque = (nombre: string): string =>
    xml.match(new RegExp(`<${nombre}[\\s>][\\s\\S]*?</${nombre}>`))?.[0] ?? ''
  const valor = (origen: string, nombre: string): string =>
    sinEntidades(origen.match(new RegExp(`<${nombre}>([^<]*)</${nombre}>`))?.[1] ?? '').trim()
  const datos = bloque('identification')
  const idioma = bloque('language')
  const iso = valor(idioma, 'iso')
  return {
    nombre: valor(datos, 'nameLocal') || valor(datos, 'name'),
    version: valor(datos, 'abbreviationLocal') || valor(datos, 'abbreviation'),
    idioma: ['spa', 'eng', 'por'].includes(iso) ? iso : valor(idioma, 'nameLocal') || valor(idioma, 'name')
  }
}

export function leerEscritura(ruta: string): Escritura {
  const filas: FilaDeEscritura[] = []
  const otros: string[] = []
  let metadatos = { nombre: '', version: '', idioma: '' }

  const leer = (nombre: string, contenido: () => string): void => {
    const extension = extname(nombre).toLowerCase()
    const lector =
      extension === '.usx' ? leerUsx : ['.usfm', '.sfm'].includes(extension) ? leerUsfm : null
    if (lector) lector(contenido().replace(/^﻿/, ''), filas, otros)
  }

  if (extname(ruta).toLowerCase() === '.zip') {
    for (const archivo of archivosDelZip(readFileSync(ruta))) {
      if (/(^|\/)metadata\.xml$/i.test(archivo.nombre)) metadatos = leerMetadatos(archivo.leer())
      else leer(archivo.nombre, archivo.leer)
    }
  } else leer(ruta, () => readFileSync(ruta, 'utf8'))

  // En español se usan los nombres de la app, iguales en todas las Biblias.
  if (metadatos.idioma === 'spa') {
    for (const fila of filas) if (fila.book <= codigos.length) fila.book_name = ''
  }

  return { filas, ...metadatos }
}
