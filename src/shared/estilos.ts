// Estilos generales de todo el texto que se proyecta.

/** Fuentes que se ven igual en todos los equipos: Windows o incluidas en la app. */
export const fuentes = [
  { id: 'segoe', nombre: 'Segoe UI (original)', familia: "'Segoe UI', system-ui, sans-serif" },
  { id: 'montserrat', nombre: 'Montserrat', familia: "'Montserrat', sans-serif" },
  { id: 'poppins', nombre: 'Poppins', familia: "'Poppins', sans-serif" },
  { id: 'open-sans', nombre: 'Open Sans', familia: "'Open Sans', sans-serif" },
  { id: 'lato', nombre: 'Lato', familia: "'Lato', sans-serif" },
  { id: 'oswald', nombre: 'Oswald', familia: "'Oswald', sans-serif" },
  { id: 'bebas-neue', nombre: 'Bebas Neue', familia: "'Bebas Neue', sans-serif" },
  { id: 'playfair-display', nombre: 'Playfair Display', familia: "'Playfair Display', serif" },
  { id: 'merriweather', nombre: 'Merriweather', familia: "'Merriweather', serif" },
  { id: 'lora', nombre: 'Lora', familia: "'Lora', serif" },
  { id: 'dancing-script', nombre: 'Dancing Script', familia: "'Dancing Script', cursive" }
] as const

export type Alineacion = 'left' | 'center' | 'right'

export interface EstiloDeTexto {
  fuente: (typeof fuentes)[number]['id']
  /** En puntos de una diapositiva 16:9. Es el máximo: se reduce si no cabe. */
  tamano: number
  negrita: boolean
  cursiva: boolean
  subrayado: boolean
  mayusculas: boolean
  /** #rrggbb */
  color: string
  alineacion: Alineacion
  sombra: boolean
}

export const tamanoMinimo = 10
export const tamanoMaximo = 150

const base: EstiloDeTexto = {
  fuente: 'segoe',
  tamano: 48,
  negrita: true,
  cursiva: false,
  subrayado: false,
  mayusculas: false,
  color: '#ffffff',
  alineacion: 'center',
  sombra: true
}

/** La apariencia original de la app. */
export const estilosOriginales = {
  portadaTitulo: { ...base, mayusculas: true },
  cancionLetra: base,
  versiculoTexto: base,
  versiculoCita: { ...base, tamano: 21, negrita: false },
  anuncioTitulo: base,
  anuncioCuando: { ...base, tamano: 46 },
  anuncioDetalle: base,
  libreTexto: base
}

export type ParteDeEstilo = keyof typeof estilosOriginales
export type Estilos = Record<ParteDeEstilo, EstiloDeTexto>

/** Las pestañas de la sección Estilos y las partes de cada una. */
export const gruposDeEstilo = [
  { id: 'portada', titulo: 'Portada', partes: [['portadaTitulo', 'Nombre del servicio']] },
  { id: 'canciones', titulo: 'Canciones', partes: [['cancionLetra', 'Letra']] },
  {
    id: 'versiculos',
    titulo: 'Versículos',
    partes: [
      ['versiculoTexto', 'Texto del versículo'],
      ['versiculoCita', 'Cita']
    ]
  },
  {
    id: 'anuncios',
    titulo: 'Anuncios',
    partes: [
      ['anuncioTitulo', 'Título'],
      ['anuncioCuando', 'Día, fecha y hora'],
      ['anuncioDetalle', 'Detalle']
    ]
  },
  { id: 'libre', titulo: 'Texto en pantalla', partes: [['libreTexto', 'Texto escrito']] }
] as const

export type GrupoDeEstilo = (typeof gruposDeEstilo)[number]['id']

const si = (valor: unknown, original: boolean): boolean =>
  typeof valor === 'boolean' ? valor : original

function normalizarEstilo(dato: unknown, original: EstiloDeTexto): EstiloDeTexto {
  const d = (dato ?? {}) as Partial<EstiloDeTexto>
  return {
    fuente: fuentes.some((f) => f.id === d.fuente) ? d.fuente! : original.fuente,
    tamano: Number.isFinite(d.tamano)
      ? Math.min(Math.max(Math.round(d.tamano!), tamanoMinimo), tamanoMaximo)
      : original.tamano,
    negrita: si(d.negrita, original.negrita),
    cursiva: si(d.cursiva, original.cursiva),
    subrayado: si(d.subrayado, original.subrayado),
    mayusculas: si(d.mayusculas, original.mayusculas),
    color: /^#[0-9a-f]{6}$/i.test(String(d.color)) ? d.color! : original.color,
    alineacion: ['left', 'center', 'right'].includes(d.alineacion!)
      ? d.alineacion!
      : original.alineacion,
    sombra: si(d.sombra, original.sombra)
  }
}

/** Completa lo que falte y descarta valores que no sirvan. */
export function normalizarEstilos(datos: unknown): Estilos {
  const guardados = (datos ?? {}) as Partial<Record<ParteDeEstilo, unknown>>
  return Object.fromEntries(
    Object.entries(estilosOriginales).map(([parte, original]) => [
      parte,
      normalizarEstilo(guardados[parte as ParteDeEstilo], original)
    ])
  ) as Estilos
}
