export const pestanasDeServicio = [
  { id: 'fondos', titulo: 'Fondos' },
  { id: 'versiculos', titulo: 'Versículos' },
  { id: 'canciones', titulo: 'Canciones' }
] as const

export type PestanaDeServicio = (typeof pestanasDeServicio)[number]['id']

/** En ENVIVO se suman los anuncios, comunes a todos los servicios. */
export const pestanasEnVivo = [
  ...pestanasDeServicio,
  { id: 'anuncios', titulo: 'Anuncios' }
] as const

export type PestanaEnVivo = (typeof pestanasEnVivo)[number]['id']
