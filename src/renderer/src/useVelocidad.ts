import { useEffect, useState } from 'react'
import type { Velocidad } from '../../shared/tipos'

/** Duración de la aparición gradual según la velocidad elegida. */
export const duraciones: Record<Velocidad, string> = {
  baja: '1.4s',
  media: '0.7s',
  alta: '0.3s'
}

/** La velocidad guardada, actualizada en cuanto se cambia en Configuración. */
export function useVelocidad(): Velocidad {
  const [velocidad, setVelocidad] = useState<Velocidad>('media')

  useEffect(() => {
    const cancelar = window.api.alCambiarVelocidad(setVelocidad)
    window.api.obtenerVelocidad().then(setVelocidad)
    return cancelar
  }, [])

  return velocidad
}
