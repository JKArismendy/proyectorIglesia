import type { Anuncio, BloqueAnuncio } from '../../shared/tipos'

/** Fecha de hoy en este equipo, como AAAA-MM-DD. */
function hoy(): string {
  const d = new Date()
  const dos = (n: number): string => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`
}

/** Vence al terminar el día de su fecha. */
export const estaVencido = (a: Anuncio): boolean => a.fecha !== null && a.fecha < hoy()

/** Solo estos salen en ENVIVO. */
export const estaActivo = (a: Anuncio): boolean => a.activo && !estaVencido(a)

export const diasParaElegir = [
  'Lunes',
  'Martes',
  'Miércoles',
  'Jueves',
  'Viernes',
  'Sábado',
  'Domingo'
]

/** Día, fecha y hora, con los datos que haya; vacío si no hay ninguno. */
export function cuandoEs({ dia, fecha, hora }: Anuncio): string {
  const textoFecha = fecha
    ? new Date(`${fecha}T00:00:00`).toLocaleDateString('es', { day: 'numeric', month: 'long' })
    : ''
  const textoHora = hora
    ? new Date(`2000-01-01T${hora}:00`).toLocaleTimeString('es', {
        hour: 'numeric',
        minute: '2-digit',
        hour12: true
      })
    : ''
  return [dia, textoFecha, textoHora].filter(Boolean).join(', ')
}

export const bloqueDeAnuncio = (a: Anuncio): BloqueAnuncio => ({
  titulo: a.titulo,
  cuando: cuandoEs(a),
  detalle: a.detalle
})

export const textoDeAnuncio = (a: Anuncio): string =>
  [a.titulo, cuandoEs(a), a.detalle].filter(Boolean).join('\n')

export const textoDeVarios = (anuncios: Anuncio[]): string =>
  anuncios.map(textoDeAnuncio).join('\n\n')

/** Lo que cabe en una pantalla sin que la letra quede demasiado pequeña. */
const maximoPorPantalla = 360

/** Cada línea corta ocupa casi lo mismo que una línea completa. */
const peso = (texto: string): number =>
  Math.max(texto.length, texto.split('\n').length * 38)

/** La lista completa, repartida en las pantallas que haga falta sin cortar anuncios. */
export function pantallasDeLista(anuncios: Anuncio[]): Anuncio[][] {
  const pantallas: Anuncio[][] = []
  for (const anuncio of anuncios) {
    const ultima = pantallas.at(-1)
    if (ultima && peso(textoDeVarios([...ultima, anuncio])) <= maximoPorPantalla) {
      ultima.push(anuncio)
    } else pantallas.push([anuncio])
  }
  return pantallas
}
