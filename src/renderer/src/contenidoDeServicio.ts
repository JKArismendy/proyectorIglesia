import { contenidoVacio } from '../../shared/contenido'
import type { ContenidoEnVivo, Servicio } from '../../shared/tipos'

/** Portada de un servicio: su nombre sobre su primer fondo elegido. */
export async function portadaDeServicio(servicio: Servicio): Promise<ContenidoEnVivo> {
  const disponibles = new Set((await window.api.obtenerFondos()).map((f) => f.id))
  return {
    ...contenidoVacio,
    // Las mayúsculas las pone el estilo de la portada.
    texto: servicio.nombre,
    clase: 'portada',
    fondoId: servicio.fondos.find((id) => disponibles.has(id)) ?? null
  }
}

/** El fondo asignado solo vale mientras siga entre los fondos del servicio. */
export function fondoAsignado(servicio: Servicio, destino: string): string | null {
  const id = servicio.asignados[destino]
  return id && servicio.fondos.includes(id) ? id : null
}
