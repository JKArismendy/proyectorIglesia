// Entrega un video por partes. El reproductor pide fragmentos del archivo, así
// que no hace falta cargarlo entero en memoria. No depende de Electron.
import { createReadStream } from 'node:fs'
import { stat } from 'node:fs/promises'
import { Readable } from 'node:stream'

export async function servirVideo(
  ruta: string,
  rango: string | null,
  tipo = 'video/mp4'
): Promise<Response> {
  const { size } = await stat(ruta)
  const pedido = /^bytes=(\d*)-(\d*)$/.exec(rango ?? '')
  let inicio = 0
  let fin = size - 1

  if (pedido && (pedido[1] || pedido[2])) {
    if (pedido[1]) {
      inicio = Number(pedido[1])
      if (pedido[2]) fin = Math.min(Number(pedido[2]), size - 1)
    } else {
      // «bytes=-500» pide los últimos 500 bytes.
      inicio = Math.max(size - Number(pedido[2]), 0)
    }
    if (inicio > fin) {
      return new Response(null, { status: 416, headers: { 'content-range': `bytes */${size}` } })
    }
  }

  const cabeceras: Record<string, string> = {
    'content-type': tipo,
    'accept-ranges': 'bytes',
    // Permite que la interfaz saque la miniatura de un video nuevo.
    'access-control-allow-origin': '*',
    'content-length': String(fin - inicio + 1)
  }
  if (pedido) cabeceras['content-range'] = `bytes ${inicio}-${fin}/${size}`

  const cuerpo = Readable.toWeb(createReadStream(ruta, { start: inicio, end: fin }))
  return new Response(cuerpo as unknown as ReadableStream, {
    status: pedido ? 206 : 200,
    headers: cabeceras
  })
}
