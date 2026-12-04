// Prepara las copias del video del logo que usa la app. Solo se usa durante el
// desarrollo y requiere ffmpeg. El video original no se modifica.
import { execFileSync } from 'node:child_process'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const carpeta = join(fileURLToPath(new URL('..', import.meta.url)), 'resources', 'logo')
const original = join(carpeta, 'logo-tabernaculo.mp4')
const bucle = join(carpeta, 'logo-tabernaculo-bucle.mp4')
const previa = join(carpeta, 'logo-tabernaculo-previa.mp4')

// Entre el final y el comienzo del original, el punto de luz queda quieto y se
// apaga: al repetir parece una pausa. Con este recorte el punto llega y la línea
// empieza a dibujarse de inmediato.
const primerCuadro = 20
const finDelCorte = 695 // este cuadro ya no se incluye

// Los textos y las columnas están centrados en x=1090 del original, no en el
// centro del cuadro (960), porque el techo se alarga hacia la izquierda. A la
// mitad de tamaño ese eje queda en 545: se desplaza para que caiga en 960.
const izquierda = 960 - 545
const arriba = 270

const filtro = [
  `trim=start_frame=${primerCuadro}:end_frame=${finDelCorte}`,
  'setpts=PTS-STARTPTS',
  'scale=960:540:flags=lanczos:in_range=full',
  'format=gbrp',
  // Lleva a negro puro el casi negro de los bordes, para que no se vea un recuadro.
  'colorlevels=rimin=0.035:gimin=0.035:bimin=0.035',
  `pad=1920:1080:${izquierda}:${arriba}:black`,
  'scale=out_range=limited:out_color_matrix=bt709',
  'format=yuv420p'
].join(',')

// Sin cuadros B el reproductor vuelve al inicio sin demora.
const codificar = (entrada, filtros, calidad, salida) =>
  execFileSync(
    'ffmpeg',
    [
      '-v', 'error', '-y', '-i', entrada, '-vf', filtros, '-an',
      '-c:v', 'libx264', '-preset', 'slow', '-crf', calidad, '-bf', '0',
      '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
      '-color_range', 'tv', '-movflags', '+faststart', salida
    ],
    { stdio: 'inherit' }
  )

codificar(original, filtro, '18', bucle)
codificar(bucle, 'scale=640:360,fps=30', '24', previa)
console.log('Video del logo preparado.')
