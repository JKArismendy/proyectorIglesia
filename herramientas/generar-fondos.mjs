// Genera las versiones optimizadas de los fondos incluidos. Se ejecuta en el PC
// de desarrollo (npm run fondos); la app en la iglesia ya las recibe hechas.
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..', 'resources', 'fondos')
const originales = join(raiz, 'fijos')
const salida = join(raiz, 'optimizados')

const versiones = [
  { carpeta: 'mini', ancho: 320, alto: 180, calidad: 80 },
  { carpeta: '720', ancho: 1280, alto: 720, calidad: 95 },
  { carpeta: '1080', ancho: 1920, alto: 1080, calidad: 95 },
  { carpeta: '2160', ancho: 3840, alto: 2160, calidad: 95 }
]

const catalogo = JSON.parse(readFileSync(join(originales, 'catalogo.json'), 'utf8'))
versiones.forEach((v) => mkdirSync(join(salida, v.carpeta), { recursive: true }))

let creadas = 0
for (const [indice, fondo] of catalogo.entries()) {
  const origen = join(originales, fondo.archivo)
  const pendientes = versiones.filter(
    (v) => !existsSync(join(salida, v.carpeta, `${fondo.id}.webp`))
  )
  if (pendientes.length === 0) continue

  // Los originales mayores que 4K traen un borde transparente: se recorta el centro.
  const { width, height } = await sharp(origen).metadata()
  let base = sharp(origen)
  if (width > 3840 && height > 2160) {
    base = base.extract({
      left: Math.floor((width - 3840) / 2),
      top: Math.floor((height - 2160) / 2),
      width: 3840,
      height: 2160
    })
  }
  const { data, info } = await base.removeAlpha().raw().toBuffer({ resolveWithObject: true })

  for (const v of pendientes) {
    await sharp(data, { raw: info })
      .resize(v.ancho, v.alto, { fit: 'cover' })
      .webp({ quality: v.calidad, smartSubsample: true })
      .toFile(join(salida, v.carpeta, `${fondo.id}.webp`))
    creadas++
  }
  if ((indice + 1) % 25 === 0) console.log(`${indice + 1} de ${catalogo.length}`)
}

console.log(`Versiones creadas: ${creadas}`)
for (const v of versiones) {
  const carpeta = join(salida, v.carpeta)
  const archivos = readdirSync(carpeta)
  const bytes = archivos.reduce((suma, a) => suma + statSync(join(carpeta, a)).size, 0)
  console.log(`${v.carpeta}: ${archivos.length} archivos, ${(bytes / 1e6).toFixed(1)} MB`)
}
