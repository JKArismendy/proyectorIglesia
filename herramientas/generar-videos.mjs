// Genera las versiones optimizadas de los fondos animados. Se ejecuta en el PC
// de desarrollo (npm run videos) y necesita ffmpeg; la app ya las recibe hechas.
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readdirSync, renameSync, rmSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..', 'resources', 'fondos')
const originales = join(raiz, 'motion')
const salida = join(raiz, 'optimizados')

const temas = ['mar', 'neon', 'onda']

// Cada versión parte del original más cercano a su tamaño. El tope limita los
// picos de datos, que es lo que hace sufrir a un PC modesto.
const versiones = [
  { carpeta: 'previa', origen: '1080p', ancho: 640, alto: 360, crf: 28, tope: 1 },
  { carpeta: '720', origen: '1080p', ancho: 1280, alto: 720, crf: 21, tope: 6 },
  { carpeta: '1080', origen: '1080p', ancho: 1920, alto: 1080, crf: 21, tope: 12 },
  { carpeta: '1440', origen: '2k', ancho: 2560, alto: 1440, crf: 21, tope: 20 },
  { carpeta: '2160', origen: '4k', ancho: 3840, alto: 2160, crf: 21, tope: 36 }
]

const ffmpeg = (...argumentos) =>
  execFileSync('ffmpeg', ['-v', 'error', '-y', ...argumentos], { stdio: ['ignore', 'inherit', 'inherit'] })

for (const tema of temas) {
  const id = `video-${tema}`
  const original = (resolucion) => join(originales, `fondo-${tema}-16x9-${resolucion}.mp4`)

  for (const v of versiones) {
    const carpeta = join(salida, 'video', v.carpeta)
    const destino = join(carpeta, `${id}.mp4`)
    if (existsSync(destino)) continue
    mkdirSync(carpeta, { recursive: true })

    // Se escribe en un archivo aparte para no dejar un video a medias.
    const parcial = join(carpeta, `${id}.parcial.mp4`)
    ffmpeg(
      '-i', original(v.origen), '-an',
      '-vf', `scale=${v.ancho}:${v.alto}:flags=lanczos`,
      '-c:v', 'libx264', '-preset', 'slow', '-profile:v', 'high', '-pix_fmt', 'yuv420p',
      '-crf', String(v.crf), '-maxrate', `${v.tope}M`, '-bufsize', `${v.tope * 2}M`,
      '-movflags', '+faststart', parcial
    )
    renameSync(parcial, destino)
    console.log(`${id} ${v.carpeta}: ${(statSync(destino).size / 1e6).toFixed(1)} MB`)
  }

  // Imagen fija para las miniaturas: así no hay que reproducir videos en las listas.
  const mini = join(salida, 'mini', `${id}.webp`)
  if (!existsSync(mini)) {
    const cuadro = join(tmpdir(), `${id}.png`)
    ffmpeg('-ss', '4', '-i', original('1080p'), '-frames:v', '1', cuadro)
    await sharp(cuadro).resize(320, 180).webp({ quality: 80 }).toFile(mini)
    rmSync(cuadro)
  }
}

for (const v of versiones) {
  const carpeta = join(salida, 'video', v.carpeta)
  const archivos = readdirSync(carpeta).filter((a) => a.endsWith('.mp4'))
  const bytes = archivos.reduce((suma, a) => suma + statSync(join(carpeta, a)).size, 0)
  console.log(`${v.carpeta}: ${archivos.length} videos, ${(bytes / 1e6).toFixed(1)} MB`)
}
